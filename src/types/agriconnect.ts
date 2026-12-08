export type UserRole = 'farmer' | 'buyer' | 'transporter' | 'admin'

export type VerificationStatus = 'pending' | 'verified' | 'rejected'

export type ProduceCategory =
  | 'Vegetables'
  | 'Fruits'
  | 'Grains'
  | 'Pulses'
  | 'Spices'
  | 'Dairy'
  | 'Oilseeds'

export type ProduceGrade =
  | 'Grade A'
  | 'Grade B'
  | 'Export'
  | 'Organic'
  | 'Standard'

export type ProduceUnit =
  | 'kg'
  | 'quintal'
  | 'tonne'
  | 'dozen'
  | 'crate'
  | 'litre'

export type ListingStatus = 'active' | 'paused' | 'sold_out' | 'archived'

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'ready_for_pickup'
  | 'in_transit'
  | 'delivered'
  | 'cancelled'

export type TransportStatus =
  | 'open'
  | 'assigned'
  | 'picked_up'
  | 'in_transit'
  | 'delivered'
  | 'cancelled'

export type NotificationKind =
  | 'order'
  | 'transport'
  | 'verification'
  | 'support'
  | 'system'

export type TicketCategory =
  | 'Order dispute'
  | 'Transport delay'
  | 'Verification'
  | 'Payment & pricing'
  | 'Technical issue'
  | 'Other'

export type TicketStatus = 'open' | 'in_review' | 'resolved' | 'closed'

export interface Profile {
  id: string
  email: string
  full_name: string
  business_name: string
  phone: string
  district: string
  state: string
  role: UserRole
  verification_status: VerificationStatus
  verification_notes: string
  vehicle_type: string
  capacity_kg: number | null
  created_at: string
  updated_at: string
}

export interface Listing {
  id: string
  farmer_id: string
  supplier_name: string
  supplier_verified: boolean
  title: string
  variety: string
  category: ProduceCategory
  grade: ProduceGrade
  price_per_unit: number
  unit: ProduceUnit
  available_quantity: number
  min_order_quantity: number
  harvest_date: string | null
  district: string
  state: string
  description: string
  image_path: string | null
  status: ListingStatus
  created_at: string
  updated_at: string
}

export interface Order {
  id: string
  order_number: string
  listing_id: string
  buyer_id: string
  farmer_id: string
  listing_title: string
  unit: ProduceUnit
  quantity: number
  unit_price: number
  total_amount: number
  delivery_address: string
  delivery_district: string
  delivery_state: string
  buyer_notes: string
  status: OrderStatus
  created_at: string
  updated_at: string
}

export interface TransportJob {
  id: string
  order_id: string
  farmer_id: string
  buyer_id: string
  transporter_id: string | null
  pickup_location: string
  dropoff_location: string
  cargo_summary: string
  estimated_weight_kg: number | null
  freight_quote: number | null
  vehicle_info: string
  status: TransportStatus
  tracking_notes: string
  created_at: string
  updated_at: string
}

export interface MarketPrice {
  id: string
  commodity: string
  variety: string
  category: string
  mandi: string
  state: string
  min_price: number
  modal_price: number
  max_price: number
  unit: string
  change_pct: number
  recorded_at: string
  source_note: string
  created_at: string
}

export interface NotificationItem {
  id: string
  user_id: string
  title: string
  body: string
  kind: NotificationKind
  link_path: string
  is_read: boolean
  created_at: string
}

export interface SupportTicket {
  id: string
  user_id: string
  order_id: string | null
  category: TicketCategory
  subject: string
  message: string
  status: TicketStatus
  admin_reply: string
  created_at: string
  updated_at: string
}
