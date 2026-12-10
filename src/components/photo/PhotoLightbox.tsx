// 全屏高清灯箱：去除胶片滤镜展示清晰原图；点击遮罩或 Esc 关闭；底部信息条含署名、协议与地图入口。
// 在 App 根部只挂载一次，由 useLightboxStore.open(locationId) 唤起。
import { AnimatePresence, motion } from 'framer-motion'
import { ExternalLink, ImageOff, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { locationById } from '../../data'
import { coordLabel, googleMapsUrl, photoOf, photoSrc, useLightboxStore } from './photo'

export function PhotoLightbox() {
  const locationId = useLightboxStore((s) => s.locationId)
  const close = useLightboxStore((s) => s.close)
  const loc = locationId ? locationById.get(locationId) : null
  const photo = photoOf(loc)
  const open = !!(loc && photo)
  const closeRef = useRef<HTMLButtonElement>(null)

  // Esc 关闭 + 锁定背景滚动 + 焦点移入
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const prevFocus = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      prevFocus?.focus?.()
    }
  }, [open, close])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`实景大图：${loc.nameZh}`}
          className="fixed inset-0 z-[80] flex flex-col bg-black/85 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={close}
        >
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label="关闭大图（Esc）"
            className="absolute right-3 top-3 z-10 grid size-10 place-items-center rounded-full bg-white/10 text-white/85 transition hover:bg-white/20 hover:text-white focus-visible:outline-2 focus-visible:outline-white/70"
          >
            <X className="size-5" />
          </button>

          <div className="flex min-h-0 flex-1 items-center justify-center p-3 pt-16 sm:p-8 sm:pt-16">
            <LightboxImage key={photo.url} src={photoSrc(photo)} alt={photo.captionZh ?? loc.photoHintZh} />
          </div>

          <motion.footer
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 16, opacity: 0 }}
            transition={{ duration: 0.3, delay: 0.05 }}
            onClick={(e) => e.stopPropagation()}
            className="mx-auto mb-3 w-[min(56rem,calc(100%-1.5rem))] rounded-2xl border border-white/10 bg-black/45 px-4 py-3 text-white/85 backdrop-blur-md pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:mb-5"
          >
            <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
              <div className="min-w-0 flex-1">
                <p className="font-serif text-base font-semibold leading-snug text-white">
                  {loc.nameZh}
                  {photo.captionZh && <span className="ml-2 text-sm font-normal text-white/60">· {photo.captionZh}</span>}
                </p>
                <p className="truncate text-xs text-white/60">{loc.nameEn}</p>
              </div>
              <span className="font-mono text-[11px] text-white/60">{coordLabel(loc)}</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 pt-2 text-[11.5px]">
              {photo.sourceUrl ? (
                <a
                  href={photo.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-w-0 flex-1 text-white/70 underline-offset-2 hover:text-white hover:underline"
                  title="查看原图与完整授权信息"
                >
                  {photo.credit} · <span className="font-mono">{photo.license}</span>
                </a>
              ) : (
                <span className="min-w-0 flex-1 text-white/70">
                  {photo.credit} · <span className="font-mono">{photo.license}</span>
                </span>
              )}
              <a
                href={googleMapsUrl(loc)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-white/85 transition hover:border-white/40 hover:bg-white/10 hover:text-white"
              >
                <ExternalLink className="size-3.5" /> 在 Google Maps 中查看
              </a>
            </div>
          </motion.footer>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** 清晰原图（无胶片滤镜），加载中显示细线圈，失败显示占位而非破图 */
function LightboxImage({ src, alt }: { src: string; alt: string }) {
  const [state, setState] = useState<'loading' | 'loaded' | 'error'>('loading')
  if (state === 'error')
    return (
      <div className="flex flex-col items-center gap-2 text-sm text-white/60" onClick={(e) => e.stopPropagation()}>
        <ImageOff className="size-8" />
        图片暂时无法加载
      </div>
    )
  return (
    <>
      {state === 'loading' && <span className="absolute size-8 animate-spin rounded-full border-2 border-white/20 border-t-white/70" aria-hidden />}
      <motion.img
        src={src}
        alt={alt}
        draggable={false}
        onLoad={() => setState('loaded')}
        onError={() => setState('error')}
        onClick={(e) => e.stopPropagation()}
        initial={{ scale: 0.92, opacity: 0 }}
        animate={state === 'loaded' ? { scale: 1, opacity: 1 } : { scale: 0.92, opacity: 0 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 28 }}
        className="max-h-full max-w-full rounded-md object-contain shadow-[0_30px_80px_-20px_rgb(0_0_0/0.8)]"
      />
    </>
  )
}
