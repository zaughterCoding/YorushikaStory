// 7 寸单曲封套：只用 sleevePalette + 极简几何线条 + 发行年份 / 曲名 / 分类微标生成，不使用任何官方美术。
// 四种版式按曲序轮换（横带 / 圆日 / 斜切 / 同心弧），同一首歌在所有视图里的封套完全一致。
import { EXTRA_CATEGORY_LABEL } from '../../data'
import type { ExtraSong } from '../../types'
import { catalogNo, inkOn } from './meta'

interface Props {
  song: ExtraSong
  /** 缩略图（年表 / 芯片）：省略曲名与微标，只保留几何与年份 */
  mini?: boolean
  className?: string
}

export function SleeveArt({ song, mini = false, className = '' }: Props) {
  const [base, main, dot] = song.sleevePalette
  const ink = inkOn(base)
  const layout = (song.trackNumber - 1) % 4
  const id = song.id
  return (
    <svg viewBox="0 0 100 100" className={`block size-full ${className}`} role="img" aria-label={`《${song.titleJa}》7 寸封套`}>
      <defs>
        {/* 纸质封套：极淡的纤维噪点 + 左上微光 */}
        <filter id={`grain-${id}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed={song.trackNumber} />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.07 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <linearGradient id={`light-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.08" />
        </linearGradient>
        <clipPath id={`clip-${id}`}>
          <rect width="100" height="100" />
        </clipPath>
      </defs>
      <g clipPath={`url(#clip-${id})`}>
        <rect width="100" height="100" fill={base} />
        {layout === 0 && (
          <>
            <rect x="0" y="44" width="100" height="9" fill={main} />
            <rect x="0" y="56" width="100" height="1.2" fill={main} opacity="0.6" />
            <circle cx="78" cy="30" r="5" fill={dot} />
          </>
        )}
        {layout === 1 && (
          <>
            <circle cx="62" cy="44" r="26" fill={main} />
            <circle cx="62" cy="44" r="31" fill="none" stroke={main} strokeWidth="0.6" opacity="0.5" />
            <rect x="10" y="74" width="34" height="1.4" fill={dot} />
          </>
        )}
        {layout === 2 && (
          <>
            <path d="M0 100 L0 62 L100 22 L100 100 Z" fill={main} />
            <path d="M0 58 L100 18" stroke={dot} strokeWidth="1.4" />
            <circle cx="20" cy="26" r="3.4" fill={dot} />
          </>
        )}
        {layout === 3 && (
          <>
            {[36, 28, 20].map((r, i) => (
              <circle key={r} cx="100" cy="100" r={r + 26} fill="none" stroke={i === 1 ? dot : main} strokeWidth={i === 0 ? 7 : 2.2} />
            ))}
            <rect x="12" y="14" width="2" height="22" fill={main} />
          </>
        )}
        <rect width="100" height="100" fill={`url(#light-${id})`} />
        <rect width="100" height="100" filter={`url(#grain-${id})`} />
      </g>
      {/* 印刷文字 */}
      <text x="8" y={mini ? 92 : 14} fill={ink} fontSize={mini ? 13 : 7} fontFamily="ui-monospace, monospace" fontWeight="600" letterSpacing="0.5">
        {song.year}
      </text>
      {!mini && (
        <>
          <text x="92" y="14" fill={ink} fontSize="4" fontFamily="ui-monospace, monospace" textAnchor="end" letterSpacing="0.6" opacity="0.75">
            {catalogNo(song)}
          </text>
          <text x="8" y="86" fill={ink} fontSize={song.titleJa.length > 9 ? 5.2 : 7} fontFamily="'Noto Serif JP', 'Songti SC', serif" fontWeight="600" lang="ja">
            {song.titleJa}
          </text>
          <text x="8" y="93" fill={ink} fontSize="3.4" fontFamily="ui-monospace, monospace" letterSpacing="0.8" opacity="0.7">
            YORUSHIKA · {EXTRA_CATEGORY_LABEL[song.category].en}
          </text>
        </>
      )}
      <rect x="0.25" y="0.25" width="99.5" height="99.5" fill="none" stroke="#000" strokeOpacity="0.12" strokeWidth="0.5" />
    </svg>
  )
}
