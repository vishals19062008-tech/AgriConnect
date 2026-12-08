-- AgriConnect Postgres Schema, Triggers, RLS Policies, Storage & Realtime
-- Applied to Supabase project uthlcgurammsngwojuff

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  business_name text not null default '',
  phone text not null default '',
  district text not null default '',
  state text not null default '',
  role text not null check (role in ('farmer', 'buyer', 'transporter', 'admin')) default 'buyer',
  verification_status text not null check (verification_status in ('pending', 'verified', 'rejected')) default 'pending',
  verification_notes text not null default '',
  vehicle_type text not null default '',
  capacity_kg numeric(12,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.profiles(id) on delete cascade,
  supplier_name text not null default '',
  supplier_verified boolean not null default false,
  title text not null,
  variety text not null default '',
  category text not null check (category in ('Vegetables', 'Fruits', 'Grains', 'Pulses', 'Spices', 'Dairy', 'Oilseeds')),
  grade text not null check (grade in ('Grade A', 'Grade B', 'Export', 'Organic', 'Standard')) default 'Grade A',
  price_per_unit numeric(12,2) not null check (price_per_unit > 0),
  unit text not null check (unit in ('kg', 'quintal', 'tonne', 'dozen', 'crate', 'litre')),
  available_quantity numeric(12,2) not null check (available_quantity >= 0),
  min_order_quantity numeric(12,2) not null check (min_order_quantity > 0) default 1,
  harvest_date date,
  district text not null,
  state text not null,
  description text not null default '',
  image_path text,
  status text not null check (status in ('active', 'paused', 'sold_out', 'archived')) default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.saved_listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, listing_id)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  listing_id uuid not null references public.listings(id) on delete restrict,
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  farmer_id uuid not null references public.profiles(id) on delete restrict,
  listing_title text not null,
  unit text not null,
  quantity numeric(12,2) not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price > 0),
  total_amount numeric(14,2) generated always as (round(quantity * unit_price, 2)) stored,
  delivery_address text not null,
  delivery_district text not null,
  delivery_state text not null,
  buyer_notes text not null default '',
  status text not null check (status in ('pending', 'confirmed', 'ready_for_pickup', 'in_transit', 'delivered', 'cancelled')) default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.transport_jobs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  farmer_id uuid not null references public.profiles(id) on delete restrict,
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  transporter_id uuid references public.profiles(id) on delete set null,
  pickup_location text not null,
  dropoff_location text not null,
  cargo_summary text not null,
  estimated_weight_kg numeric(12,2),
  freight_quote numeric(12,2),
  vehicle_info text not null default '',
  status text not null check (status in ('open', 'assigned', 'picked_up', 'in_transit', 'delivered', 'cancelled')) default 'open',
  tracking_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.market_prices (
  id uuid primary key default gen_random_uuid(),
  commodity text not null,
  variety text not null default '',
  category text not null,
  mandi text not null,
  state text not null,
  min_price numeric(12,2) not null,
  modal_price numeric(12,2) not null,
  max_price numeric(12,2) not null,
  unit text not null default 'quintal',
  change_pct numeric(6,2) not null default 0,
  recorded_at date not null default current_date,
  source_note text not null default 'AgriConnect Market Desk',
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  kind text not null check (kind in ('order', 'transport', 'verification', 'support', 'system')) default 'system',
  link_path text not null default '/notifications',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  category text not null check (category in ('Order dispute', 'Transport delay', 'Verification', 'Payment & pricing', 'Technical issue', 'Other')),
  subject text not null,
  message text not null,
  status text not null check (status in ('open', 'in_review', 'resolved', 'closed')) default 'open',
  admin_reply text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
