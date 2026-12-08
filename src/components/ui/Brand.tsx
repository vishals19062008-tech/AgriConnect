import { Sprout } from 'lucide-react'

type BrandProps = {
  tone?: 'light' | 'dark'
  compact?: boolean
}

export function Brand({ tone = 'light', compact = false }: BrandProps) {
  const isLight = tone === 'light'

  return (
    <span className="inline-flex items-center gap-3">
      <span
        className={`flex size-9 items-center justify-center rounded-[2px] border ${
          isLight
            ? 'border-[#D9C9B2]/45 bg-[#2E3A2F] text-[#C96F4F]'
            : 'border-[#BFA98D] bg-[#D9C9B2] text-[#2E3A2F]'
        }`}
      >
        <Sprout className="size-5" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <span
        className={`font-display tracking-[-0.02em] ${
          compact ? 'text-[1.25rem]' : 'text-[1.45rem]'
        } ${isLight ? 'text-[#F8F6EE]' : 'text-[#2E3A2F]'}`}
      >
        Agri<span className="italic">Connect</span>
      </span>
    </span>
  )
}
