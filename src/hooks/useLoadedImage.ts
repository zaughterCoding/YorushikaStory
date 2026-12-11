// 零裂图加载：先用 new Image() 预载并记住结果，只有确认加载成功才把地址交给视图渲染；
// 文件缺失 / 解码失败 → 返回 null，调用方渲染自己的占位封套，页面上永远不会出现破图图标。
// 用于 Home 橱窗的专辑封面（images/covers/）与 Part 6 的单曲封面（images/extras/）。
import { useEffect, useReducer } from 'react'

type Status = 'ok' | 'error'
const status = new Map<string, Status>()
const inflight = new Map<string, Promise<void>>()
const listeners = new Set<() => void>()

/** public/ 下的资源路径 → 带部署前缀的地址，如 asset('images/covers/elma.webp') */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`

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
export function markImageBroken(src: string) {
  status.set(src, 'error')
  listeners.forEach((l) => l())
}

/** 返回可用的图片地址；尚未加载完成或加载失败时返回 null */
export function useLoadedImage(src: string): string | null {
  return useImageStatus(src) === 'ok' ? src : null
}

/** 区分「加载中」与「加载失败」：加载中渲染骨架底色，失败才回退为占位封套 */
export function useImageStatus(src: string): Status | 'loading' {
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
  return status.get(src) ?? 'loading'
}
