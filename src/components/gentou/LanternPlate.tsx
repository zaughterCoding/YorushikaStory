// 幻灯画框：细画框 → 宽卡纸内衬（matting）→ 4:3 画布。
// 画布优先显示画集封面插画（public/images/arcs/gentou/covers/，本地 WebP，不使用任何官方原画）；
// 封面缺失或加载失败时，退回以 palette + visualMotif 程序化生成的 SVG 色域构图（按曲目 id 播种，刷新后不变）。
// 投映中（isPlaying）：光影层缓慢呼吸，右下角亮起暖色指示灯。
import { memo, useId, useMemo, useState, type ReactNode } from 'react'
import { gentouCoverSrc } from '../../data'
import type { GentouSong, GentouVisualMotif } from '../../types'

export type LanternSize = 'sm' | 'md' | 'lg'

export interface LanternPlateProps {
  song: GentouSong
  isPlaying?: boolean
  size?: LanternSize
  /** 当前聚焦的展品：画框外投出幻灯微光 */
  active?: boolean
  className?: string
}

const W = 400
const H = 300

/** 卡纸留白与画框粗细随尺寸变化 */
const MAT: Record<LanternSize, string> = {
  sm: 'p-[7%]',
  md: 'p-[8%]',
  lg: 'p-[7.5%]',
}

/** 浏览器按渲染宽度在两档封面间挑选 */
const COVER_SIZES: Record<LanternSize, string> = {
  sm: '(max-width: 767px) 45vw, 240px',
  md: '(max-width: 767px) 68vw, 260px',
  lg: '(max-width: 767px) 92vw, 680px',
}

export const LanternPlate = memo(function LanternPlate({ song, isPlaying = false, size = 'md', active = false, className = '' }: LanternPlateProps) {
  const [coverFailed, setCoverFailed] = useState(false)

  return (
    <figure
      className={`relative m-0 ${isPlaying ? 'lantern-playing' : ''} ${className}`}
      aria-label={`《${song.titleJa}》的光影画幅${isPlaying ? '（投映中）' : ''}`}
    >
      <div
        className={`relative border bg-[var(--plate-mat)] transition-shadow duration-700 ${MAT[size]} ${size === 'sm' ? 'border-[var(--plate-frame)]/70' : 'border-[var(--plate-frame)]'}`}
        style={{
          boxShadow: active
            ? `var(--plate-shadow), 0 0 0 1px color-mix(in oklab, var(--lantern-glow) 45%, transparent), 0 0 ${size === 'sm' ? 22 : 56}px -6px color-mix(in oklab, var(--lantern-glow) 55%, transparent)`
            : 'var(--plate-shadow)',
        }}
      >
        {/* 卡纸内缘的斜切线（bevel） */}
        <div className="relative overflow-hidden shadow-[0_0_0_1px_rgb(0_0_0/0.06),inset_0_0_0_1px_rgb(255_255_255/0.08)]">
          {coverFailed ? (
            <ProceduralCanvas song={song} />
          ) : (
            <>
              <img
                src={gentouCoverSrc(song.id, size === 'sm' ? 'sm' : 'lg')}
                srcSet={`${gentouCoverSrc(song.id, 'sm')} 640w, ${gentouCoverSrc(song.id, 'lg')} 1600w`}
                sizes={COVER_SIZES[size]}
                width={1600}
                height={1200}
                alt=""
                loading={size === 'lg' ? 'eager' : 'lazy'}
                decoding="async"
                draggable={false}
                onError={() => setCoverFailed(true)}
                className="block aspect-[4/3] w-full select-none object-cover"
              />
              {/* 投映光：只在播放时呼吸，画面本身不位移 */}
              {isPlaying && (
                <span
                  aria-hidden
                  className="lantern-light pointer-events-none absolute inset-0 mix-blend-soft-light"
                  style={{ background: 'radial-gradient(ellipse at 50% 35%, color-mix(in oklab, var(--lantern-lamp) 70%, white) 0%, transparent 70%)' }}
                />
              )}
            </>
          )}
        </div>
        {isPlaying && (
          <span className="absolute bottom-[3%] right-[3%] flex items-center gap-1" title="投映中">
            <span className="lantern-lamp size-1.5 rounded-full bg-[var(--lantern-lamp)] shadow-[0_0_8px_2px_var(--lantern-lamp)]" />
            {size === 'lg' && <span className="text-[10px] tracking-[0.2em] text-[var(--lantern-lamp)]">投映中</span>}
          </span>
        )}
      </div>
    </figure>
  )
})

/** 封面缺失时的程序化 SVG 色域构图 */
function ProceduralCanvas({ song }: { song: GentouSong }) {
  const uid = useId().replace(/:/g, '')
  const [c0, c1, c2] = song.palette
  const art = useMemo(() => COMPOSE[song.visualMotif]({ c0, c1, c2, rng: seeded(song.id), uid }), [song.visualMotif, song.id, c0, c1, c2, uid])
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block aspect-[4/3] w-full" role="img" aria-hidden>
      <defs>
        <filter id={`grain-${uid}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed={hash(song.id) % 97} />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.5" />
          </feComponentTransfer>
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <filter id={`soft-${uid}`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
        <filter id={`blur-${uid}`} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <radialGradient id={`vignette-${uid}`} cx="50%" cy="50%" r="75%">
          <stop offset="65%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.16" />
        </radialGradient>
        {art.defs}
      </defs>
      <rect width={W} height={H} fill={c0} />
      {art.base}
      <g className="lantern-light">{art.light}</g>
      {/* 宣纸 / 画布颗粒 */}
      <rect width={W} height={H} filter={`url(#grain-${uid})`} opacity="0.22" style={{ mixBlendMode: 'multiply' }} />
      {/* 幻灯片边缘的轻微暗角 */}
      <rect width={W} height={H} fill={`url(#vignette-${uid})`} />
    </svg>
  )
}

// ———————— 构图 ————————

interface Ctx {
  c0: string
  c1: string
  c2: string
  rng: () => number
  uid: string
}
interface Art {
  defs?: ReactNode
  base: ReactNode
  light: ReactNode
}

const COMPOSE: Record<GentouVisualMotif, (c: Ctx) => Art> = {
  /** 日光：右上角暖阳 + 斜射光束 + 树影光斑 */
  sunlight: ({ c0, c1, c2, rng, uid }) => ({
    defs: (
      <radialGradient id={`sun-${uid}`} cx="78%" cy="18%" r="70%">
        <stop offset="0%" stopColor={c2} stopOpacity="0.95" />
        <stop offset="35%" stopColor={c2} stopOpacity="0.35" />
        <stop offset="100%" stopColor={c2} stopOpacity="0" />
      </radialGradient>
    ),
    base: (
      <>
        <rect width={W} height={H} fill={mix(c0, c1, 0.08)} />
        <rect y={H * 0.72} width={W} height={H * 0.28} fill={mix(c0, c1, 0.22)} />
        {range(14).map((i) => (
          <ellipse key={i} cx={rng() * W} cy={H * 0.62 + rng() * H * 0.35} rx={10 + rng() * 34} ry={4 + rng() * 9} fill={c1} opacity={0.12 + rng() * 0.18} />
        ))}
      </>
    ),
    light: (
      <>
        <rect width={W} height={H} fill={`url(#sun-${uid})`} />
        {range(5).map((i) => (
          <polygon key={i} points={`${330 - i * 26},0 ${352 - i * 26},0 ${180 - i * 70},${H} ${120 - i * 70},${H}`} fill={c2} opacity={0.07 + (i % 2) * 0.05} />
        ))}
        <circle cx={W * 0.78} cy={H * 0.18} r={26} fill={mix(c2, '#ffffff', 0.35)} opacity="0.9" />
      </>
    ),
  }),

  /** 地平线：天空渐层、低垂的落日、横向色带 */
  horizon: ({ c0, c1, c2, uid }) => ({
    defs: (
      <linearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={mix(c0, c1, 0.12)} />
        <stop offset="62%" stopColor={mix(c0, c2, 0.45)} />
      </linearGradient>
    ),
    base: (
      <>
        <rect width={W} height={H * 0.62} fill={`url(#sky-${uid})`} />
        <rect y={H * 0.62} width={W} height={H * 0.38} fill={c1} />
        <rect y={H * 0.62} width={W} height={H * 0.06} fill={mix(c1, c0, 0.35)} />
        <rect y={H * 0.8} width={W} height={H * 0.2} fill={mix(c1, '#000000', 0.18)} />
      </>
    ),
    light: (
      <>
        <circle cx={W * 0.36} cy={H * 0.62} r={38} fill={c2} opacity="0.9" />
        {[0.66, 0.7, 0.74, 0.79].map((y, i) => (
          <rect key={y} x={W * 0.36 - 44 + i * 6} y={H * y} width={88 - i * 14} height={2.4} fill={c2} opacity={0.6 - i * 0.12} />
        ))}
      </>
    ),
  }),

  /** 飞鸟：一团暖色光晕前掠过的雁阵 */
  birds: ({ c0, c1, c2, rng, uid }) => {
    const flock = range(9).map((i) => {
      const x = 70 + i * 30 + rng() * 14
      const y = 200 - i * 15 + rng() * 22
      const s = 8 + rng() * 7
      return { x, y, s }
    })
    return {
      base: (
        <>
          <rect width={W} height={H} fill={mix(c0, c2, 0.12)} />
          <rect y={H * 0.78} width={W} height={H * 0.22} fill={mix(c0, c1, 0.18)} />
        </>
      ),
      light: (
        <>
          <circle cx={W * 0.68} cy={H * 0.36} r={96} fill={c2} opacity="0.55" filter={`url(#soft-${uid})`} />
          <circle cx={W * 0.68} cy={H * 0.36} r={52} fill={c2} opacity="0.75" />
          {flock.map((b, i) => (
            <path
              key={i}
              d={`M${b.x - b.s},${b.y - b.s * 0.35} Q${b.x - b.s * 0.45},${b.y - b.s * 0.55} ${b.x},${b.y} Q${b.x + b.s * 0.45},${b.y - b.s * 0.55} ${b.x + b.s},${b.y - b.s * 0.35}`}
              fill="none"
              stroke={c1}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
          ))}
        </>
      ),
    }
  },

  /** 花：瓶花色域，五瓣花簇与纤细花茎 */
  flowers: ({ c0, c1, c2, rng }) => {
    const blooms = range(7).map(() => ({
      x: 90 + rng() * 220,
      y: 50 + rng() * 120,
      r: 10 + rng() * 14,
      rot: rng() * 72,
    }))
    return {
      base: (
        <>
          <rect width={W} height={H} fill={mix(c0, c1, 0.06)} />
          <rect x={W * 0.08} y={H * 0.08} width={W * 0.36} height={H * 0.84} fill={mix(c0, c2, 0.18)} />
          <path d={`M${W / 2 - 34},${H} L${W / 2 - 24},${H * 0.72} L${W / 2 + 24},${H * 0.72} L${W / 2 + 34},${H} Z`} fill={c1} opacity="0.85" />
          {blooms.map((b, i) => (
            <path
              key={i}
              d={`M${W / 2 + (i - 3) * 3},${H * 0.73} Q${(b.x + W / 2) / 2},${(b.y + H * 0.73) / 2 + 20} ${b.x},${b.y}`}
              stroke={c1}
              strokeWidth="1.6"
              fill="none"
              opacity="0.7"
            />
          ))}
        </>
      ),
      light: (
        <>
          {blooms.map((b, i) => (
            <g key={i} transform={`translate(${b.x} ${b.y}) rotate(${b.rot})`}>
              {range(5).map((p) => (
                <ellipse
                  key={p}
                  cx={0}
                  cy={-b.r * 0.6}
                  rx={b.r * 0.42}
                  ry={b.r * 0.7}
                  fill={i % 3 ? c2 : mix(c2, '#ffffff', 0.45)}
                  opacity="0.88"
                  transform={`rotate(${p * 72})`}
                />
              ))}
              <circle r={b.r * 0.22} fill={c1} />
            </g>
          ))}
        </>
      ),
    }
  },

  /** 雪：隧道口外的远山与无声落雪 */
  snow: ({ c0, c1, c2, rng, uid }) => ({
    defs: (
      <linearGradient id={`snowsky-${uid}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={mix(c1, c0, 0.55)} />
        <stop offset="100%" stopColor={c0} />
      </linearGradient>
    ),
    base: (
      <>
        <rect width={W} height={H} fill={`url(#snowsky-${uid})`} />
        <polygon points={`0,${H * 0.7} 90,${H * 0.42} 170,${H * 0.62} 260,${H * 0.36} 400,${H * 0.66} 400,${H} 0,${H}`} fill={c2} opacity="0.8" />
        <polygon points={`0,${H * 0.8} 120,${H * 0.6} 220,${H * 0.74} 330,${H * 0.58} 400,${H * 0.72} 400,${H} 0,${H}`} fill={mix(c2, '#ffffff', 0.6)} />
        {/* 隧道口暗影 */}
        <path
          d={`M0,0 H${W} V${H} H0 Z M30,${H} V${H * 0.28} Q${W / 2},${-H * 0.05} ${W - 30},${H * 0.28} V${H} Z`}
          fill={c1}
          opacity="0.55"
          fillRule="evenodd"
        />
      </>
    ),
    light: (
      <>
        {range(70).map((i) => (
          <circle key={i} cx={30 + rng() * (W - 60)} cy={rng() * H} r={0.8 + rng() * 2.4} fill="#ffffff" opacity={0.5 + rng() * 0.5} />
        ))}
      </>
    ),
  }),

  /** 月：月轮、光晕与水面倒影 */
  moon: ({ c0, c1, c2, rng, uid }) => {
    const mx = 0.25 + rng() * 0.5
    const my = 0.2 + rng() * 0.14
    return {
      defs: (
        <radialGradient id={`halo-${uid}`} cx={`${mx * 100}%`} cy={`${my * 100}%`} r="45%">
          <stop offset="0%" stopColor={c2} stopOpacity="0.55" />
          <stop offset="100%" stopColor={c2} stopOpacity="0" />
        </radialGradient>
      ),
      base: (
        <>
          <rect width={W} height={H} fill={mix(c0, c1, 0.15)} />
          <rect y={H * 0.68} width={W} height={H * 0.32} fill={mix(c0, '#000000', 0.25)} />
          <path
            d={`M0,${H * 0.68} L60,${H * 0.6} L120,${H * 0.65} L200,${H * 0.56} L280,${H * 0.66} L400,${H * 0.6} L400,${H * 0.68} Z`}
            fill={c1}
            opacity="0.7"
          />
          {range(24).map((i) => (
            <circle key={i} cx={rng() * W} cy={rng() * H * 0.5} r={0.6 + rng()} fill={c2} opacity={0.3 + rng() * 0.5} />
          ))}
        </>
      ),
      light: (
        <>
          <rect width={W} height={H} fill={`url(#halo-${uid})`} />
          <circle cx={W * mx} cy={H * my} r={30} fill={mix(c2, '#ffffff', 0.25)} />
          <circle cx={W * mx + 9} cy={H * my - 5} r={30} fill={mix(c0, c1, 0.15)} opacity="0.14" />
          {[0.72, 0.77, 0.82, 0.87, 0.92].map((y, i) => (
            <rect key={y} x={W * mx - 28 + i * 4 + (i % 2) * 6} y={H * y} width={56 - i * 9} height={2} rx={1} fill={c2} opacity={0.7 - i * 0.11} />
          ))}
        </>
      ),
    }
  },

  /** 火焰：层叠的焰舌与上升的火星 */
  flame: ({ c0, c1, c2, rng, uid }) => {
    const tongue = (cx: number, h: number, w: number) =>
      `M${cx},${H * 0.86} C${cx - w},${H * 0.86 - h * 0.35} ${cx - w * 0.2},${H * 0.86 - h * 0.7} ${cx},${H * 0.86 - h} C${cx + w * 0.25},${H * 0.86 - h * 0.65} ${cx + w},${H * 0.86 - h * 0.35} ${cx},${H * 0.86} Z`
    return {
      base: (
        <>
          <rect width={W} height={H} fill={mix(c0, c1, 0.1)} />
          <rect y={H * 0.86} width={W} height={H * 0.14} fill={mix(c0, '#000000', 0.2)} />
        </>
      ),
      light: (
        <>
          <ellipse cx={W / 2} cy={H * 0.62} rx={150} ry={110} fill={c1} opacity="0.45" filter={`url(#soft-${uid})`} />
          <path d={tongue(W / 2 - 46, 150, 40)} fill={c1} opacity="0.85" />
          <path d={tongue(W / 2 + 40, 170, 44)} fill={c1} opacity="0.9" />
          <path d={tongue(W / 2, 210, 56)} fill={c1} />
          <path d={tongue(W / 2 + 4, 150, 34)} fill={c2} />
          <path d={tongue(W / 2 + 2, 80, 18)} fill={mix(c2, '#ffffff', 0.5)} />
          {range(16).map((i) => (
            <circle key={i} cx={W / 2 + (rng() - 0.5) * 220} cy={H * 0.1 + rng() * H * 0.45} r={0.8 + rng() * 2} fill={c2} opacity={0.4 + rng() * 0.6} />
          ))}
        </>
      ),
    }
  },

  /** 棱镜：舞台追光穿过棱镜后分解为色域 */
  prism: ({ c0, c1, c2, rng }) => {
    const spread = 0.1 + rng() * 0.06
    const tilt = (rng() - 0.5) * 0.2
    const bands = [c2, mix(c2, c1, 0.33), mix(c2, c1, 0.66), c1, mix(c1, c0, 0.5)]
    return {
      base: (
        <>
          <rect width={W} height={H} fill={mix(c0, c1, 0.12)} />
          <rect x={W * 0.06} y={H * 0.1} width={W * 0.88} height={H * 0.8} fill={mix(c0, c1, 0.06)} />
        </>
      ),
      light: (
        <>
          <polygon points={`0,${H * 0.47} ${W * 0.4},${H * 0.5} ${W * 0.4},${H * 0.54} 0,${H * 0.53}`} fill={mix(c2, '#ffffff', 0.6)} opacity="0.75" />
          {bands.map((b, i) => (
            <polygon
              key={i}
              points={`${W * 0.5},${H * 0.5} ${W},${H * (0.18 + tilt + i * spread)} ${W},${H * (0.18 + tilt + (i + 1) * spread)}`}
              fill={b}
              opacity="0.8"
            />
          ))}
          <polygon
            points={`${W * 0.45},${H * 0.24} ${W * 0.33},${H * 0.76} ${W * 0.57},${H * 0.76}`}
            fill={mix(c0, '#ffffff', 0.4)}
            opacity="0.55"
            stroke={c1}
            strokeWidth="1.5"
          />
        </>
      ),
    }
  },

  /** 风：流动的长曲线与被卷起的叶片 */
  wind: ({ c0, c1, c2, rng }) => ({
    base: (
      <>
        <rect width={W} height={H} fill={mix(c0, c2, 0.2)} />
        <rect y={H * 0.74} width={W} height={H * 0.26} fill={mix(c0, c1, 0.25)} />
      </>
    ),
    light: (
      <>
        {range(9).map((i) => {
          const y = 40 + i * 24 + rng() * 10
          const a = 20 + rng() * 30
          return (
            <path
              key={i}
              d={`M-10,${y} C${W * 0.25},${y - a} ${W * 0.45},${y + a} ${W * 0.7},${y - a * 0.4} S${W + 20},${y + a * 0.5} ${W + 20},${y}`}
              fill="none"
              stroke={i % 3 === 0 ? c1 : c2}
              strokeWidth={i % 3 === 0 ? 3 : 1.4}
              strokeLinecap="round"
              opacity={i % 3 === 0 ? 0.85 : 0.6}
            />
          )
        })}
        {range(12).map((i) => (
          <ellipse
            key={i}
            cx={rng() * W}
            cy={rng() * H * 0.8}
            rx={4 + rng() * 3}
            ry={1.6}
            fill={c1}
            opacity="0.7"
            transform={`rotate(${rng() * 180 - 90})`}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          />
        ))}
      </>
    ),
  }),

  /** 波浪：层叠的海浪色带与一道天光 */
  waves: ({ c0, c1, c2, rng }) => {
    const wave = (y: number, amp: number, phase: number) => {
      let d = `M0,${y}`
      for (let x = 0; x <= W; x += 50) d += ` Q${x + 25},${y + (Math.sin(x / 40 + phase) > 0 ? -amp : amp)} ${x + 50},${y}`
      return `${d} L${W},${H} L0,${H} Z`
    }
    const top = 0.3 + rng() * 0.16
    const lx = 0.1 + rng() * 0.4
    const layers = [0, 1, 2, 3, 4].map((i) => top + i * ((0.92 - top) / 4))
    return {
      base: (
        <>
          <rect width={W} height={H} fill={mix(c0, c2, 0.15)} />
          <circle cx={W * (lx + 0.25)} cy={H * (top - 0.12)} r={18 + rng() * 22} fill={c2} opacity="0.35" />
        </>
      ),
      light: (
        <>
          <rect x={W * lx} y={H * (top - 0.18)} width={W * 0.5} height={3} fill={c2} opacity="0.7" />
          {layers.map((y, i) => (
            <path key={y} d={wave(H * y, 6 + i * 2, rng() * 6)} fill={mix(c1, i % 2 ? c2 : c0, 0.12 + i * 0.08)} opacity={0.55 + i * 0.1} />
          ))}
          {range(10).map((i) => (
            <rect key={i} x={rng() * W} y={H * (0.42 + rng() * 0.5)} width={6 + rng() * 18} height={1.4} fill={c2} opacity="0.7" />
          ))}
        </>
      ),
    }
  },

  /** 影：高窗投下的光块与斜长的影子 */
  shadow: ({ c0, c1, c2, rng }) => {
    const n = 2 + Math.floor(rng() * 3)
    const x0 = 0.08 + rng() * 0.12
    const gap = 0.36 / n
    const fx = 0.62 + rng() * 0.26
    return {
      base: (
        <>
          <rect width={W} height={H} fill={mix(c0, c1, 0.18)} />
          <rect y={H * 0.66} width={W} height={H * 0.34} fill={mix(c0, c1, 0.32)} />
        </>
      ),
      light: (
        <>
          {range(n).map((i) => {
            const x = x0 + i * (gap + 0.04)
            return (
              <g key={i}>
                <rect x={W * x} y={H * 0.12} width={W * gap * 0.62} height={H * 0.42} fill={c2} opacity="0.85" />
                <polygon
                  points={`${W * x},${H * 0.66} ${W * (x + gap * 0.62)},${H * 0.66} ${W * (x + gap * 0.62 + 0.4)},${H} ${W * (x + 0.22)},${H}`}
                  fill={c2}
                  opacity="0.4"
                />
              </g>
            )
          })}
          {/* 伫立的人影 */}
          <rect x={W * fx} y={H * 0.34} width={14} height={H * 0.32} rx={7} fill={c1} />
          <circle cx={W * fx + 7} cy={H * 0.3} r={9} fill={c1} />
          <polygon
            points={`${W * fx},${H * 0.66} ${W * fx + 14},${H * 0.66} ${W * (fx + 0.22)},${H * 0.92} ${W * (fx + 0.15)},${H * 0.94}`}
            fill={c1}
            opacity="0.45"
          />
        </>
      ),
    }
  },

  /** 迷宫：回字形迷宫，出口处的一朵花与穿行的小白鼠 */
  maze: ({ c0, c1, c2 }) => {
    const rings = [0, 1, 2, 3, 4]
    const cx = W / 2
    const cy = H / 2
    return {
      base: (
        <>
          <rect width={W} height={H} fill={mix(c0, c2, 0.1)} />
          {rings.map((i) => {
            const s = 34 + i * 26
            const gap = i % 2 ? 'top' : 'bottom'
            const x0 = cx - s
            const y0 = cy - s * 0.75
            const x1 = cx + s
            const y1 = cy + s * 0.75
            const g = 16
            const d = gap === 'top' ? `M${cx - g},${y0} H${x0} V${y1} H${x1} V${y0} H${cx + g}` : `M${cx + g},${y1} H${x1} V${y0} H${x0} V${y1} H${cx - g}`
            return <path key={i} d={d} fill="none" stroke={c1} strokeWidth="5" strokeLinecap="square" opacity={0.85 - i * 0.08} />
          })}
        </>
      ),
      light: (
        <>
          <circle cx={cx} cy={cy} r={58} fill={c2} opacity="0.3" />
          {range(5).map((p) => (
            <ellipse key={p} cx={cx} cy={cy - 7} rx={4.5} ry={8} fill={c2} transform={`rotate(${p * 72} ${cx} ${cy})`} />
          ))}
          <circle cx={cx} cy={cy} r={3.5} fill={c1} />
          {/* 小白鼠 */}
          <ellipse cx={cx + 112} cy={cy + 98} rx={9} ry={5.5} fill="#ffffff" stroke={c1} strokeWidth="1" />
          <circle cx={cx + 104} cy={cy + 95} r={2.4} fill="#ffffff" stroke={c1} strokeWidth="0.8" />
          <path d={`M${cx + 121},${cy + 98} q10,4 14,-4`} stroke={c1} strokeWidth="1" fill="none" />
        </>
      ),
    }
  },
}

// ———————— 工具 ————————

const range = (n: number) => Array.from({ length: n }, (_, i) => i)

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/** 以曲目 id 播种的 mulberry32：同一首歌每次构图一致 */
function seeded(id: string) {
  let a = hash(id)
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 两个 #RRGGBB 线性插值 */
export function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16)
  const pb = parseInt(b.slice(1), 16)
  const ch = (shift: number) => Math.round(((pa >> shift) & 255) * (1 - t) + ((pb >> shift) & 255) * t)
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`
}
