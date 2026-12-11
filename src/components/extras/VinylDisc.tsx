// 7 寸黑胶唱片：哑光黑胶 + 同心细纹 + 彩色圆标（圆标色取自封套）。
// 光泽高光不随唱片旋转：由 <VinylSheen /> 作为静止叠层单独绘制。
// detailed 唱片有官方封面时，圆标换成微缩封面圆图 + 一圈极细的标色环；缺图时保持纯色刻字圆标。
import type { ExtraSong } from '../../types'
import { inkOn, labelColor } from './meta'
import { useCoverSrc } from './useCover'

interface Props {
  song: ExtraSong
  /** 唱机上的大唱片：圆标印曲名 / 年份 / YORUSHIKA EXTRAS 刻字 */
  detailed?: boolean
  className?: string
}

const GROOVES = Array.from({ length: 22 }, (_, i) => 47 - i * 1.25)

export function VinylDisc({ song, detailed = false, className = '' }: Props) {
  const label = labelColor(song)
  const ink = inkOn(label)
  const title = song.titleJa.length > 10 ? `${song.titleJa.slice(0, 9)}…` : song.titleJa
  const cover = useCoverSrc(song.id)
  const showCover = detailed && !!cover
  const clip = `disc-label-${song.id}`
  return (
    <svg viewBox="0 0 100 100" className={`block size-full ${className}`} aria-hidden>
      <circle cx="50" cy="50" r="49.5" fill="var(--vinyl)" />
      <circle cx="50" cy="50" r="49" fill="none" stroke="var(--vinyl-groove)" strokeWidth="0.8" />
      {GROOVES.map((r, i) => (
        <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="var(--vinyl-groove)" strokeWidth={i % 5 === 0 ? 0.35 : 0.18} />
      ))}
      {/* 曲间无纹带 */}
      <circle cx="50" cy="50" r="31" fill="none" stroke="var(--vinyl)" strokeWidth="1.2" />
      <circle cx="50" cy="50" r="18" fill={label} />
      <circle cx="50" cy="50" r="18" fill="none" stroke="#000" strokeOpacity="0.18" strokeWidth="0.4" />
      {showCover ? (
        <>
          <defs>
            <clipPath id={clip}>
              <circle cx="50" cy="50" r="16.9" />
            </clipPath>
          </defs>
          <image href={cover} x="33.1" y="33.1" width="33.8" height="33.8" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clip})`} />
          {/* 印刷圆标的压纹：内圈暗线 + 中心轴环 */}
          <circle cx="50" cy="50" r="16.9" fill="none" stroke="#000" strokeOpacity="0.22" strokeWidth="0.3" />
          <circle cx="50" cy="50" r="3.4" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="0.35" />
        </>
      ) : detailed ? (
        <g fill={ink}>
          <text x="50" y="40.5" fontSize="2.3" textAnchor="middle" fontFamily="ui-monospace, monospace" letterSpacing="0.5" opacity="0.8">
            YORUSHIKA EXTRAS
          </text>
          <text x="50" y="60" fontSize={title.length > 7 ? 3 : 3.6} textAnchor="middle" fontFamily="'Noto Serif JP', 'Songti SC', serif" fontWeight="600" lang="ja">
            {title}
          </text>
          <text x="50" y="64.2" fontSize="2.2" textAnchor="middle" fontFamily="ui-monospace, monospace" letterSpacing="0.4" opacity="0.75">
            {song.year} · 45 RPM
          </text>
        </g>
      ) : (
        <circle cx="50" cy="50" r="11" fill="none" stroke={ink} strokeOpacity="0.25" strokeWidth="0.4" />
      )}
      {/* 中心孔（7 寸大孔适配器） */}
      <circle cx="50" cy="50" r={detailed ? 1.6 : 3.2} fill="var(--color-abyss)" />
    </svg>
  )
}

/** 黑胶表面的静止光泽：两道相对的扇形高光 */
export function VinylSheen({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={`pointer-events-none block size-full ${className}`} aria-hidden>
      <defs>
        <radialGradient id="vinyl-sheen-mask" cx="50" cy="50" r="50" gradientUnits="userSpaceOnUse">
          <stop offset="0.36" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.4" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.98" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="vinyl-sheen-ring">
          <circle cx="50" cy="50" r="50" fill="url(#vinyl-sheen-mask)" />
        </mask>
      </defs>
      <g mask="url(#vinyl-sheen-ring)" fill="var(--vinyl-sheen)">
        <path d="M50 50 L24 7.5 A50 50 0 0 1 36 2 Z" />
        <path d="M50 50 L76 92.5 A50 50 0 0 1 64 98 Z" />
      </g>
    </svg>
  )
}
