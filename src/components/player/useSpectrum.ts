import { useEffect } from 'react'
import { audioEngine } from '../../audio/audioEngine'

/** 以 rAF 驱动的频谱回调（直接操作 DOM/Canvas，避免 React 每帧重渲染） */
export function useSpectrum(draw: (bins: Uint8Array | null, t: number) => void) {
  useEffect(() => {
    let raf = 0
    const loop = (t: number) => {
      draw(audioEngine.frequencies(), t)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [draw])
}
