import { useState } from 'react'
import { ImageOff } from 'lucide-react'
import { getProduceImageUrl } from '../../lib/supabase'

export function ListingMedia({
  imagePath,
  alt,
  aspectClass = 'aspect-[16/10]',
}: {
  imagePath: string | null | undefined
  alt: string
  aspectClass?: string
}) {
  const [failed, setFailed] = useState(false)
  const url = getProduceImageUrl(imagePath)

  if (!url || failed) {
    return (
      <div
        className={`flex ${aspectClass} w-full flex-col items-center justify-center rounded-[2px] border border-[#BFA98D] bg-[#D9C9B2]/55 px-4 text-center`}
      >
        <ImageOff className="size-6 text-[#6B7F5B]" strokeWidth={1.6} aria-hidden="true" />
        <span className="mt-2 text-xs font-medium text-[#2E3A2F]">
          No uploaded harvest photo
        </span>
      </div>
    )
  }

  return (
    <div
      className={`relative ${aspectClass} w-full overflow-hidden rounded-[2px] border border-[#BFA98D] bg-[#D9C9B2]`}
    >
      <img
        src={url}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="size-full object-cover"
      />
    </div>
  )
}
