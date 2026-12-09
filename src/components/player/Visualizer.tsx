// Web Audio 音波动画：镜像频谱柱，金 → 青渐变；未播放时为缓慢起伏的静息波。
import { useCallback, useRef } from 'react'
import { PALETTES, useTheme } from '../../theme'
import { useSpectrum } from './useSpectrum'

export function Visualizer({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const pal = PALETTES[useTheme()]

  const draw = useCallback((bins: Uint8Array | null, t: number) => {
    const c = ref.current
    if (!c) return
    const dpr = window.devicePixelRatio || 1
    const w = c.clientWidth
    const h = c.clientHeight
    if (c.width !== w * dpr || c.height !== h * dpr) {
      c.width = w * dpr
      c.height = h * dpr
    }
    const g = c.getContext('2d')!
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, w, h)
    const grad = g.createLinearGradient(0, 0, w, 0)
    grad.addColorStop(0, pal.amy)
    grad.addColorStop(1, pal.elma)
    g.fillStyle = grad

    const n = 40
    const gap = 2
    const bw = (w - gap * (n - 1)) / n
    for (let i = 0; i < n; i++) {
      // 指数映射：低频（音乐能量集中处）分到更多柱子
      const v = bins ? bins[Math.floor(Math.pow(i / n, 1.7) * bins.length * 0.8)] / 255 : 0.08 + 0.06 * Math.sin(t / 700 + i * 0.45)
      const bh = Math.max(2, v * h * 0.92)
      g.globalAlpha = bins ? 0.55 + v * 0.45 : 0.35
      g.beginPath()
      g.roundRect(i * (bw + gap), (h - bh) / 2, bw, bh, bw / 2)
      g.fill()
    }
  }, [pal])

  useSpectrum(draw)
  return <canvas ref={ref} className={`block w-full ${className}`} aria-hidden />
}

/** 胶囊里的 5 根迷你音柱 */
export function MiniBars({ active }: { active: boolean }) {
  const refs = useRef<(HTMLSpanElement | null)[]>([])
  const draw = useCallback(
    (bins: Uint8Array | null, t: number) => {
      refs.current.forEach((el, i) => {
        if (!el) return
        const v = bins ? bins[2 + i * 5] / 255 : active ? 0.3 + 0.2 * Math.sin(t / 300 + i) : 0.25 + (i % 2) * 0.2
        el.style.transform = `scaleY(${Math.max(0.15, v)})`
      })
    },
    [active],
  )
  useSpectrum(draw)
  return (
    <span className="flex h-5 items-center gap-[3px]" aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          ref={(el) => {
            refs.current[i] = el
          }}
          className="block h-full w-[3px] origin-center rounded-full bg-elma/80 transition-transform duration-75"
        />
      ))}
    </span>
  )
}
