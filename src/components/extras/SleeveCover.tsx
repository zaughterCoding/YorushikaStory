// 7 寸封套：有官方封面时铺满真实封面（object-cover）并叠一层纸质封套质感；
// 封面缺失或加载失败时无感回退到 <SleeveArt /> 几何封套。
import type { ExtraSong } from '../../types'
import { SleeveArt } from './SleeveArt'
import { markCoverBroken, useCoverSrc } from './useCover'

interface Props {
  song: ExtraSong
  /** 缩略图：省略折痕与圆形磨痕，只留光泽与边线 */
  mini?: boolean
  className?: string
}

export function SleeveCover({ song, mini = false, className = '' }: Props) {
  const src = useCoverSrc(song.id)
  if (!src) return <SleeveArt song={song} mini={mini} className={className} />
  return (
    <div className={`relative block size-full overflow-hidden ${className}`} role="img" aria-label={`《${song.titleJa}》单曲封面`}>
      <img
        src={src}
        alt=""
        draggable={false}
        decoding="async"
        className="cover-fade absolute inset-0 size-full object-cover"
        onError={() => markCoverBroken(song.id)}
      />
      <PaperFinish id={song.id} mini={mini} />
    </div>
  )
}

/** 纸质封套质感：左上微光 + 纤维噪点 +（大图）一道极淡折痕与唱片圆形磨痕 + 细边线 */
function PaperFinish({ id, mini }: { id: string; mini: boolean }) {
  const key = `${id}${mini ? '-m' : ''}`
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
      <defs>
        <filter id={`paper-grain-${key}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="7" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.09 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <linearGradient id={`paper-light-${key}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.18" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#paper-light-${key})`} />
      <rect width="100" height="100" filter={`url(#paper-grain-${key})`} />
      {!mini && (
        <>
          {/* 封套开口一侧的折痕：一明一暗两道细线 */}
          <line x1="96.6" y1="0" x2="96.6" y2="100" stroke="#000" strokeOpacity="0.14" strokeWidth="0.35" />
          <line x1="97.1" y1="0" x2="97.1" y2="100" stroke="#fff" strokeOpacity="0.16" strokeWidth="0.35" />
          {/* 内装唱片在封套上压出的圆形磨痕 */}
          <circle cx="49" cy="50" r="45" fill="none" stroke="#fff" strokeOpacity="0.07" strokeWidth="1.6" />
        </>
      )}
      <rect x="0.25" y="0.25" width="99.5" height="99.5" fill="none" stroke="#000" strokeOpacity="0.14" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
