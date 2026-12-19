import { useEffect, useState, type ReactNode } from 'react'

/** Clean product photo on a light tile; a neutral bearing outline stands in when there is none. */
export function ProductPhoto({ src, className = '' }: { src: string; className?: string }): ReactNode {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])
  return <span className={`photo ${className}`} aria-hidden="true">
    {src && !failed
      ? <img src={src} alt="" loading="lazy" decoding="async" draggable={false} onError={() => setFailed(true)} />
      : <span className="photo-none" />}
  </span>
}
