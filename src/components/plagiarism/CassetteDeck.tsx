// 3D 双面卡带机：SVG 卡带 + framer-motion Y 轴翻面。
// 正在播放 Part 3 曲目时双卷轴转动，磁带卷径随播放进度在两轴间转移；计数器显示播放秒数。
import { motion } from 'framer-motion'
import { ArrowLeftRight, Pause, Play } from 'lucide-react'
import { useId } from 'react'
import { plagSongById, plagSongsBySide } from '../../data'
import { playPlagSong, usePlagActiveSongId, usePlagiarismStore, usePlagTapeRolling } from '../../store/usePlagiarismStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import type { PlagiarismSong, TapeSide } from '../../types'
import { SIDE_COLOR } from '../map/geo'
import { SIDE_META } from './meta'
import { TypeBNote } from './TypeBNote'

export function CassetteDeck({ compact = false }: { compact?: boolean }) {
  const side = usePlagiarismStore((s) => s.side)
  const flipSide = usePlagiarismStore((s) => s.flipSide)
  const songId = usePlagActiveSongId()
  const rolling = usePlagTapeRolling()
  const { loadedSongId, time, duration, playing, toggle } = usePlayerStore()
  const current = songId ? plagSongById.get(songId) : undefined
  const onThisSong = loadedSongId === songId
  const progress = onThisSong && duration ? time / duration : 0.32

  const faceSong = (s: TapeSide) => (current?.side === s ? current : plagSongsBySide(s)[0])
  const isPlaying = playing && onThisSong

  return (
    <div className={compact ? '' : 'space-y-3'}>
      <div className="relative mx-auto w-full max-w-[420px] [perspective:1400px]">
        <motion.div
          className="relative aspect-[16/10] w-full [transform-style:preserve-3d]"
          initial={false}
          animate={{ rotateY: side === 'A' ? 0 : 180 }}
          transition={{ type: 'spring', stiffness: 70, damping: 14, mass: 0.9 }}
        >
          {(['A', 'B'] as const).map((s) => (
            <div
              key={s}
              className="absolute inset-0 [backface-visibility:hidden]"
              style={{ transform: s === 'B' ? 'rotateY(180deg)' : undefined }}
              aria-hidden={s !== side}
            >
              <CassetteFace side={s} song={faceSong(s)} rolling={rolling && s === side} progress={s === side ? progress : 0.32} counter={onThisSong ? time : 0} />
            </div>
          ))}
        </motion.div>
      </div>

      {!compact && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => (current ? (onThisSong ? void toggle() : playPlagSong(current.id)) : undefined)}
            className="grid size-10 place-items-center rounded-full border border-veil/15 bg-veil/[0.04] text-foam transition hover:border-veil/30"
            aria-label={isPlaying ? '暂停' : `播放「${current?.titleJa ?? ''}」`}
            title={isPlaying ? '暂停' : '播放当前曲目'}
          >
            {isPlaying ? <Pause className="size-4 fill-current" /> : <Play className="size-4 translate-x-px fill-current" />}
          </button>
          <FlipButton side={side} onFlip={() => flipSide()} />
        </div>
      )}
      {!compact && <TypeBNote />}
    </div>
  )
}

export function FlipButton({ side, onFlip, small = false }: { side: TapeSide; onFlip: () => void; small?: boolean }) {
  const next: TapeSide = side === 'A' ? 'B' : 'A'
  return (
    <button
      onClick={onFlip}
      className={`group inline-flex shrink-0 items-center rounded-full border font-serif transition ${small ? 'h-9 gap-1 px-2.5 text-xs' : 'h-10 gap-2 px-4 text-sm'}`}
      style={{ borderColor: `color-mix(in oklab, ${SIDE_COLOR[next]} 55%, transparent)`, color: SIDE_COLOR[next], background: `color-mix(in oklab, ${SIDE_COLOR[next]} 9%, transparent)` }}
      aria-label={`翻面到 Side ${next}（${SIDE_META[next].ja}）`}
    >
      <ArrowLeftRight className="size-4 shrink-0 transition-transform duration-500 group-hover:rotate-180" />
      {small ? (
        <span className="whitespace-nowrap">
          翻 <span className="font-display font-semibold">{next}</span> 面
        </span>
      ) : (
        <span>
          翻面 <span className="font-display tracking-wider">Side {side} ⇄ Side {next}</span>
        </span>
      )}
    </button>
  )
}

/** 卡带单面（320 × 200 SVG） */
function CassetteFace({ side, song, rolling, progress, counter }: { side: TapeSide; song?: PlagiarismSong; rolling: boolean; progress: number; counter: number }) {
  const uid = useId().replace(/:/g, '')
  const c = SIDE_COLOR[side]
  const meta = SIDE_META[side]
  const tracks = plagSongsBySide(side).length
  // 卷径：左轴（供带）随进度变细，右轴（收带）变粗
  const rl = 15 + 13 * (1 - progress)
  const rr = 15 + 13 * progress
  const count = String(Math.floor(counter) % 1000).padStart(3, '0')
  return (
    <svg viewBox="0 0 320 200" className="size-full drop-shadow-[0_18px_22px_rgba(30,15,10,0.35)]" role="img" aria-label={`卡带 Side ${side}：${meta.ja}，当前曲目 ${song?.titleJa ?? ''}`}>
      <defs>
        <linearGradient id={`shell-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--tape-shell-edge)" />
          <stop offset="0.12" stopColor="var(--tape-shell)" />
          <stop offset="1" stopColor="var(--tape-shell)" />
        </linearGradient>
        <linearGradient id={`gloss-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.14" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`win-${uid}`}>
          <rect x="84" y="78" width="152" height="40" rx="20" />
        </clipPath>
      </defs>

      {/* 外壳 */}
      <rect x="4" y="4" width="312" height="192" rx="14" fill={`url(#shell-${uid})`} stroke="var(--tape-shell-edge)" strokeWidth="1.5" />
      {[
        [16, 16],
        [304, 16],
        [16, 184],
        [304, 184],
        [160, 186],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x},${y})`}>
          <circle r="4" fill="var(--tape-shell-edge)" />
          <path d="M-2.4 0h4.8" stroke="var(--tape-window)" strokeWidth="1.1" />
        </g>
      ))}

      {/* 标签纸 */}
      <rect x="22" y="18" width="276" height="118" rx="6" fill="var(--tape-label)" />
      <rect x="22" y="40" width="276" height="14" fill={c} opacity="0.9" />
      <rect x="22" y="122" width="276" height="3" fill={c} opacity="0.55" />
      {/* 面号徽章 */}
      <g transform="translate(40,29)">
        <circle r="13" fill={c} />
        <text textAnchor="middle" dy="0.36em" fontSize="15" fontWeight="700" fill="var(--tape-label)" className="font-display">
          {side}
        </text>
      </g>
      <text x="60" y="33" fontSize="9" letterSpacing="2.2" fill="#3a302a" opacity="0.75" className="font-sans">
        SIDE {side} · {meta.en.toUpperCase()} · {meta.year}
      </text>
      <text x="290" y="33" textAnchor="end" fontSize="9" fill="#3a302a" opacity="0.6" className="font-sans">
        {tracks} TRACKS
      </text>
      <text x="60" y="50.5" fontSize="10" fill="var(--tape-label)" letterSpacing="1.5" lang="ja" className="font-serif">
        ヨルシカ『{meta.ja}』
      </text>
      {/* 手写曲名 */}
      <text x="160" y="72" textAnchor="middle" fontSize="15" fill="#23201e" lang="ja" className="font-serif" fontWeight="600">
        {song ? `${String(song.trackNumber).padStart(2, '0')}. ${song.titleJa}` : '—'}
      </text>

      {/* 磁带窗 */}
      <rect x="80" y="74" width="160" height="48" rx="24" fill="var(--tape-shell-edge)" />
      <rect x="84" y="78" width="152" height="40" rx="20" fill="var(--tape-window)" />
      <g clipPath={`url(#win-${uid})`}>
        <circle cx="122" cy="98" r={rl} fill="#3b2a22" />
        <circle cx="198" cy="98" r={rr} fill="#3b2a22" />
        <path d={`M122 ${98 + rl} L198 ${98 + rr}`} stroke="#2a1d17" strokeWidth="1.2" />
      </g>
      <Reel cx={122} rolling={rolling} />
      <Reel cx={198} rolling={rolling} right />
      <rect x="84" y="78" width="152" height="40" rx="20" fill={`url(#gloss-${uid})`} />
      {/* 计数器 */}
      <g transform="translate(160,98)">
        <rect x="-15" y="-7.5" width="30" height="15" rx="2.5" fill="#0d0a09" stroke="var(--tape-shell-edge)" />
        <text textAnchor="middle" dy="0.36em" fontSize="9.5" fill={c} className="font-mono">
          {count}
        </text>
      </g>

      {/* 底部梯形与磁头孔 */}
      <path d="M70 196 L84 150 H236 L250 196" fill="var(--tape-shell-edge)" opacity="0.65" />
      {[110, 136, 184, 210].map((x) => (
        <circle key={x} cx={x} cy="174" r="4.2" fill="var(--tape-window)" />
      ))}
      <rect x="150" y="166" width="20" height="10" rx="2" fill="var(--tape-window)" />
      <rect x="4" y="4" width="312" height="192" rx="14" fill={`url(#gloss-${uid})`} pointerEvents="none" />
    </svg>
  )
}

/** 卷轴：白色轮毂 + 6 齿，转动用 CSS 动画（暂停时保持角度） */
function Reel({ cx, rolling, right = false }: { cx: number; rolling: boolean; right?: boolean }) {
  return (
    <g className={`tape-reel ${right ? 'tape-reel--right' : ''} ${rolling ? 'is-rolling' : ''}`}>
      <circle cx={cx} cy={98} r="11" fill="#ece4d6" />
      <circle cx={cx} cy={98} r="5" fill="var(--tape-window)" />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <rect key={a} x={cx - 1.3} y={98 - 5.6} width="2.6" height="3" fill="#ece4d6" transform={`rotate(${a} ${cx} 98)`} />
      ))}
      {[30, 150, 270].map((a) => (
        <circle key={a} cx={cx + Math.cos((a * Math.PI) / 180) * 8} cy={98 + Math.sin((a * Math.PI) / 180) * 8} r="1.6" fill="#b9ad9a" />
      ))}
    </g>
  )
}
