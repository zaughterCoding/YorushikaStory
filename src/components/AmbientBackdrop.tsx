// 氛围背景层：位于所有毛玻璃面板之下（fixed inset-0 -z-10 pointer-events-none）。
//
// v1.0：根据视角 / 曲目 / 意象，用数团高斯模糊光斑呈现平滑的暗色氛围渐变。
// v2.0 扩展插槽：保持 props 契约不变，把 renderer 切到 'canvas' | 'webgl'，
//   在 <SceneSlot /> 中挂载生成式夏日风景（海面、云、蝉鸣粒子等）即可，
//   上层面板与 Store 无需任何改动。
import { motion } from 'framer-motion'
import { useMemo } from 'react'
import { songById } from '../data'
import type { Perspective } from '../types'

export interface AmbientBackdropProps {
  activeSongId: string | null
  activeMotifIds: string[]
  perspective: Perspective
  /** v2.0 预留：渲染后端。v1.0 仅实现 'gradient' */
  renderer?: 'gradient' | 'canvas' | 'webgl'
}

const PERSPECTIVE_TINT: Record<Perspective, string> = {
  amy: '#E5B869',
  elma: '#6BC5D2',
}

/** 意象 → 氛围色（低饱和、偏暗，只做光晕不抢内容） */
const MOTIF_TINT: Record<string, string> = {
  'motif-summer': '#c98f4a',
  'motif-blue': '#2f6fa8',
  'motif-rain': '#55708f',
  'motif-sea': '#1f7a95',
  'motif-moonlight': '#a9b8d6',
  'motif-coffee': '#8a6142',
  'motif-letter': '#c7a978',
  'motif-music': '#7a6bc2',
  'motif-art': '#a3608a',
  'motif-voice': '#6aa7b8',
  'motif-imitation': '#5f8f84',
  'motif-journey': '#4f8a6a',
  'motif-memory': '#8076a8',
  'motif-loss': '#3a4a6e',
}

const FALLBACK = ['#1f3b63', '#22405e', '#2a3558']
const EASE = { duration: 2.4, ease: [0.22, 1, 0.36, 1] as const }

export function AmbientBackdrop({ activeSongId, activeMotifIds, perspective, renderer = 'gradient' }: AmbientBackdropProps) {
  const palette = useMemo(() => {
    const tints = activeMotifIds.map((id) => MOTIF_TINT[id]).filter(Boolean)
    const [a, b, c] = [...tints, ...FALLBACK]
    return { main: PERSPECTIVE_TINT[perspective], a, b, c }
  }, [activeMotifIds, perspective])

  // 器乐曲氛围更静：整体光晕更弱
  const intensity = activeSongId && songById.get(activeSongId)?.isInstrumental ? 0.75 : 1

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-abyss">
      {renderer === 'gradient' && (
        <>
          <Blob color={palette.main} opacity={0.16 * intensity} className="-left-[15%] -top-[25%] h-[70vh] w-[60vw]" />
          <Blob color={palette.a} opacity={0.2 * intensity} className="right-[-10%] top-[10%] h-[65vh] w-[45vw]" />
          <Blob color={palette.b} opacity={0.16 * intensity} className="bottom-[-25%] left-[20%] h-[60vh] w-[55vw]" />
          <Blob color={palette.c} opacity={0.12 * intensity} className="bottom-[5%] right-[25%] h-[40vh] w-[30vw]" />
        </>
      )}
      {/* v2.0：Canvas / WebGL 生成式风景挂载点 */}
      {renderer !== 'gradient' && <SceneSlot />}
      {/* 暗角 + 细颗粒，统一压暗，保证面板可读性 */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(5,9,16,0.85)_100%)]" />
      <div
        className="absolute inset-0 opacity-[0.05] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
    </div>
  )
}

function Blob({ color, opacity, className }: { color: string; opacity: number; className: string }) {
  return (
    <motion.div
      className={`absolute rounded-full blur-[110px] ${className}`}
      initial={false}
      animate={{ backgroundColor: color, opacity }}
      transition={EASE}
    />
  )
}

/** v2.0 占位：未来在此挂载 <canvas>（Three.js / OGL / 2D 生成式绘制） */
function SceneSlot() {
  return null
}
