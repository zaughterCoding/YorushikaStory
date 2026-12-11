// 官方封面加载：public/images/extras/<songId>.webp（由 scripts/fetch-extras-covers.mjs 生成）。
// 先用 new Image() 预载并记住结果，只有确认加载成功才把封面交给视图渲染；
// 文件缺失 / 解码失败 → 返回 null，调用方回退到 sleevePalette 几何封套，页面上永远不会出现破图图标。
import { useEffect, useReducer } from 'react'

type Status = 'ok' | 'error'
const status = new Map<string, Status>()
const inflight = new Map<string, Promise<void>>()

export const coverUrl = (songId: string) => `${import.meta.env.BASE_URL}images/extras/${songId}.webp`

function preload(src: string): Promise<void> {
  let p = inflight.get(src)
  if (!p) {
    p = new Promise<void>((done) => {
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => {
        status.set(src, img.naturalWidth > 0 ? 'ok' : 'error')
        done()
      }
      img.onerror = () => {
        status.set(src, 'error')
        done()
      }
      img.src = src
    })
    inflight.set(src, p)
  }
  return p
}

/** 渲染期 <img> 的 onError 兜底（例如缓存被清后再次失败）：标记失败并让订阅者回退 */
const listeners = new Set<() => void>()
export function markCoverBroken(songId: string) {
  status.set(coverUrl(songId), 'error')
  listeners.forEach((l) => l())
}

/** 返回可用的封面地址；尚未加载完成或加载失败时返回 null */
export function useCoverSrc(songId: string): string | null {
  const src = coverUrl(songId)
  const [, rerender] = useReducer((x: number) => x + 1, 0)
  useEffect(() => {
    listeners.add(rerender)
    let alive = true
    if (!status.has(src)) preload(src).then(() => alive && rerender())
    return () => {
      alive = false
      listeners.delete(rerender)
    }
  }, [src])
  return status.get(src) === 'ok' ? src : null
}
