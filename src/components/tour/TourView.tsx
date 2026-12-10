// 故事导览模式：隐藏三栏工作台，以全屏 2.5D 地图为舞台，只悬浮一张导览解说卡片。
// 三种布局：桌面（≥ lg）卡片在左下；平板（md ~ lg）卡片为浮在地图上的底部卡；
// 手机（< md）上下分屏——上 45% 地图、下 55% 大圆角卡片抽屉（内部独立滚动，底部大按钮翻站）。
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, ChevronDown, Compass, MapPin, Music2, Play, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { intertextById, letterById, locationById, songById } from '../../data'
import { useIsDesktop, useIsMobile } from '../../hooks/useMediaQuery'
import { tourStops } from '../../data/tourStops'
import { playStopSong, useTourStore } from '../../store/useTourStore'
import { alpha } from '../../theme'
import { ThemeToggle } from '../layout/TopNav'
import { IntertextBody } from '../letters/IntertextEcho'
import { NarrativeMap } from '../map/NarrativeMap'
import { PERSPECTIVE_COLOR } from '../map/geo'
import { LocationPostcardBanner } from '../photo/LocationPostcard'
import { photoOf, useLightboxStore } from '../photo/photo'

const pad2 = (n: number) => String(n).padStart(2, '0')

export function TourView() {
  const index = useTourStore((s) => s.index)
  const next = useTourStore((s) => s.next)
  const prev = useTourStore((s) => s.prev)
  const exit = useTourStore((s) => s.exit)
  const isDesktop = useIsDesktop()
  const isMobile = useIsMobile()

  // 导览期间锁住页面滚动；键盘 ← → 切站，Esc 退出
  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
      // 灯箱打开时按键归灯箱（Esc 只关大图，不退出导览、不翻站）
      if (useLightboxStore.getState().locationId) return
      if (e.key === 'ArrowRight') next()
      else if (e.key === 'ArrowLeft') prev()
      else if (e.key === 'Escape' && !document.querySelector('[role=dialog][aria-label="播放器"]')) exit()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [next, prev, exit])

  // 镜头留白：避开卡片（桌面左侧 / 平板底部浮卡）；手机分屏时地图独占上半屏，只留出左上角标识
  const padding = isDesktop
    ? { top: 90, bottom: 70, left: 500, right: 80 }
    : isMobile
      ? { top: 64, bottom: 36, left: 24, right: 24 }
      : { top: 80, bottom: Math.round(window.innerHeight * 0.52), left: 30, right: 30 }

  return (
    <motion.div
      className="fixed inset-0 z-40 bg-abyss"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* 手机：地图只占上半屏（略伸到抽屉圆角之下）；md 起铺满全屏 */}
      <div className="absolute inset-x-0 top-0 h-[47dvh] md:bottom-0 md:h-auto">
        <NarrativeMap withTimeline={false} padding={padding} />
      </div>

      {/* 左上：导览标识 + 主题切换 */}
      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 max-md:top-[calc(env(safe-area-inset-top)+12px)] lg:left-6 lg:top-5">
        <span className="pointer-events-auto flex h-10 items-center gap-2 rounded-xl border border-veil/10 bg-deep/85 px-3.5 font-serif text-sm text-foam shadow-sm backdrop-blur-md">
          <Compass className="size-4 text-accent" />
          故事导览
          <span className="hidden text-xs text-mist sm:inline">Story Tour</span>
        </span>
        <ThemeToggle className="pointer-events-auto !h-10 !bg-deep/85 shadow-sm backdrop-blur-md" />
      </div>

      <div
        className="absolute inset-x-0 bottom-0 h-[55dvh] md:inset-x-2 md:bottom-2 md:h-auto md:max-h-[56dvh] lg:inset-x-auto lg:bottom-6 lg:left-6 lg:top-[76px] lg:max-h-none lg:w-[440px]"
      >
        <div className="flex h-full max-h-[inherit] flex-col justify-end">
          <TourCard key={index} index={index} />
        </div>
      </div>
    </motion.div>
  )
}

function TourCard({ index }: { index: number }) {
  const stop = tourStops[index]
  const go = useTourStore((s) => s.go)
  const next = useTourStore((s) => s.next)
  const prev = useTourStore((s) => s.prev)
  const exit = useTourStore((s) => s.exit)
  const [drawer, setDrawer] = useState(false)

  const loc = locationById.get(stop.locationId)!
  const song = songById.get(stop.songId)!
  const letter = letterById.get(stop.letterId)!
  const inter = stop.intertextId ? intertextById.get(stop.intertextId) : undefined
  const c = PERSPECTIVE_COLOR[stop.perspective]
  const last = index === tourStops.length - 1

  return (
    <motion.article
      className="glass-panel flex max-h-full min-h-0 flex-col overflow-hidden max-md:h-full max-md:!rounded-b-none max-md:!rounded-t-[28px] max-md:border-x-0 max-md:border-b-0 max-md:shadow-[0_-12px_40px_-16px_rgba(15,23,42,0.35)]"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      aria-live="polite"
    >
      <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-veil/15 md:hidden" aria-hidden />
      {/* 进度条：可点击跳站（手机端右侧附退出按钮） */}
      <div className="flex items-center gap-1 px-5 pt-4 max-md:pt-2 sm:px-6">
        {tourStops.map((s, i) => (
          <button
            key={s.id}
            onClick={() => go(i)}
            title={`${pad2(i + 1)} · ${s.title}`}
            aria-label={`第 ${i + 1} 站：${s.title}`}
            aria-current={i === index ? 'step' : undefined}
            className="h-1.5 flex-1 rounded-full transition-colors"
            style={{ background: i <= index ? PERSPECTIVE_COLOR[s.perspective] : alpha('var(--color-veil)', 0.12) }}
          />
        ))}
        <button
          onClick={() => exit()}
          aria-label="退出导览"
          className="-mr-2 ml-2 grid size-10 shrink-0 place-items-center rounded-full text-mist active:bg-veil/10 md:hidden"
        >
          <X className="size-5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4 pt-4 sm:px-6">
        <p className="text-xs font-medium tracking-wider" style={{ color: c }}>
          {pad2(index + 1)} / {pad2(tourStops.length)} · {stop.perspective === 'amy' ? '艾米视角' : '艾尔玛视角'}
        </p>
        <h2 className="mt-1.5 font-serif text-[22px] font-semibold leading-snug text-foam">{stop.title}</h2>
        <p className="mt-1.5 flex items-start gap-1.5 text-sm text-mist">
          <MapPin className="mt-0.5 size-3.5 shrink-0" style={{ color: c }} />
          <span>
            {loc.nameZh}
            <span className="ml-1.5 text-xs opacity-80">{loc.nameEn}</span>
          </span>
        </p>

        {/* 实景横幅：仿佛从艾米的木箱里抽出的一张照片（无图则不占位） */}
        {photoOf(loc) && <LocationPostcardBanner loc={loc} className="mt-4" />}

        <p className="mt-4 font-serif text-[15px] leading-[1.95] text-foam/90">{stop.narration}</p>

        {letter.excerptJa && (
          <blockquote lang="ja" className="mt-4 border-l-2 pl-3 font-serif text-sm leading-relaxed text-foam/70" style={{ borderColor: alpha(c, 0.5) }}>
            「{letter.excerptJa}」
            <footer className="mt-1 text-xs text-mist">—— {letter.author === 'amy' ? '艾米的信' : '艾尔玛的日记'} · {letter.dateLabel}</footer>
          </blockquote>
        )}

        {/* 这一幕的曲目 */}
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border p-3" style={{ borderColor: alpha(c, 0.3), background: alpha(c, 0.06) }}>
          <span className="grid size-9 shrink-0 place-items-center rounded-lg" style={{ background: alpha(c, 0.14), color: c }}>
            <Music2 className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p lang="ja" className="truncate font-serif text-[15px] text-foam">{song.titleJa}</p>
            <p className="truncate text-xs text-mist">
              {song.titleZh} · {song.album === 'dakaboku' ? '『だから僕は音楽を辞めた』' : '『エルマ』'} #{song.trackNumber}
            </p>
          </div>
          <button
            onClick={() => playStopSong(stop)}
            className="inline-flex shrink-0 basis-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium text-on-accent min-[420px]:basis-auto shadow-sm transition hover:opacity-90"
            style={{ background: c }}
          >
            <Play className="size-3.5 fill-current" />
            播放这一幕的曲目
          </button>
        </div>

        {/* 文学与互文彩蛋：默认折叠 */}
        {inter && (
          <div className="mt-4">
            <button
              onClick={() => setDrawer((v) => !v)}
              aria-expanded={drawer}
              className="flex w-full items-center justify-between rounded-lg px-1 py-2 text-left text-sm text-mist transition hover:text-foam"
            >
              <span className="font-serif">查看背后的文学与互文彩蛋</span>
              <ChevronDown className={`size-4 transition-transform ${drawer ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence initial={false}>
              {drawer && (
                <motion.div
                  className="@container overflow-hidden"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="pb-1 pt-2">
                    <IntertextBody item={inter} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* 底部固定操作栏 */}
      <footer className="hidden flex-wrap items-center gap-2 border-t md:flex border-veil/[0.07] px-4 py-3 sm:px-5">
        <button
          onClick={prev}
          disabled={index === 0}
          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm text-foam/80 transition hover:bg-veil/[0.06] hover:text-foam disabled:pointer-events-none disabled:opacity-35"
        >
          <ArrowLeft className="size-4" /> 上一站
        </button>
        <button
          onClick={() => exit()}
          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm text-mist transition hover:bg-veil/[0.06] hover:text-foam"
        >
          <X className="size-4" /> 退出导览
        </button>
        <span className="flex-1" />
        {last ? (
          <button
            onClick={() => exit(true)}
            className="order-first inline-flex basis-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-foam px-3.5 py-2.5 text-sm font-medium text-abyss shadow-sm transition hover:opacity-90 sm:order-none sm:basis-auto sm:py-2"
          >
            故事读完了，进入完整考据馆 <ArrowRight className="size-4" />
          </button>
        ) : (
          <button
            onClick={next}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-foam px-3.5 py-2 text-sm font-medium text-abyss shadow-sm transition hover:opacity-90"
          >
            下一站 <ArrowRight className="size-4" />
          </button>
        )}
      </footer>

      {/* 手机：底部固定的大尺寸翻站按钮 */}
      <footer className="flex gap-2 border-t border-veil/[0.07] px-3 pt-3 md:hidden" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}>
        <button
          onClick={prev}
          disabled={index === 0}
          className="inline-flex h-12 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-veil/10 text-[15px] text-foam/85 active:bg-veil/[0.06] disabled:opacity-35"
        >
          <ArrowLeft className="size-4" /> 上一站
        </button>
        {last ? (
          <button
            onClick={() => exit(true)}
            className="inline-flex h-12 flex-[2] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-foam px-3 text-sm font-medium text-abyss shadow-sm active:opacity-90"
          >
            故事读完了，进入考据馆 <ArrowRight className="size-4" />
          </button>
        ) : (
          <button
            onClick={next}
            className="inline-flex h-12 flex-[1.4] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-foam text-[15px] font-medium text-abyss shadow-sm active:opacity-90"
          >
            下一站 <ArrowRight className="size-4" />
          </button>
        )}
      </footer>
    </motion.article>
  )
}
