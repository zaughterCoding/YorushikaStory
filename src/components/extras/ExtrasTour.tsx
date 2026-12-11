// Part 6 · 拾遗导览（5 站）：打烊后的唱片行，只留一盏琥珀台灯。
// 左侧是本站从封套里抽出的 7 寸黑胶，右侧是导览旁白、一键试听、本站考据与跨展厅传送门。
// 背后的「黑胶试听」同步把本站单曲放上唱机，结束导览后即可接着试听。
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, ListMusic, Pause, Play, X } from 'lucide-react'
import { useEffect } from 'react'
import { allSongById, extraIntertextById, extraSongById } from '../../data'
import { extrasTourStops } from '../../data/arcs/extras/tourStops'
import { toggleExtraSong, useExtraPlaying, useExtrasStore } from '../../store/useExtrasStore'
import type { ExtraSong } from '../../types'
import { FutureEchoPortal } from '../natsukusa/FutureEchoPortal'
import { SleeveCover } from './SleeveCover'
import { VinylDisc } from './VinylDisc'
import { labelColor } from './meta'

/** 导览层固定为深夜试听室配色，与站点主题无关 */
const LAMP = '#e5a952'

export function ExtrasTourButton() {
  const startTour = useExtrasStore((s) => s.startTour)
  return (
    <button
      onClick={startTour}
      title={`拾遗导览（${extrasTourStops.length} 站）`}
      aria-label="开启拾遗导览"
      className="flex h-10 items-center gap-1.5 rounded-xl border border-veil/10 bg-veil/[0.04] px-3 text-sm text-foam/85 transition hover:border-veil/20 hover:text-foam max-md:w-10 max-md:justify-center max-md:px-0 md:h-[52px]"
    >
      <ListMusic className="size-4 text-accent" />
      <span className="hidden whitespace-nowrap font-serif xl:inline">拾遗导览</span>
    </button>
  )
}

export function ExtrasTour() {
  const index = useExtrasStore((s) => s.tourIndex)
  const go = useExtrasStore((s) => s.goTourStop)
  const end = useExtrasStore((s) => s.endTour)

  useEffect(() => {
    if (index === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') end()
      else if (e.key === 'ArrowRight' && index < extrasTourStops.length - 1) go(index + 1)
      else if (e.key === 'ArrowLeft' && index > 0) go(index - 1)
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [index, go, end])

  const stop = index === null ? null : extrasTourStops[index]
  const song = stop ? extraSongById.get(stop.songId) : undefined
  const last = index === extrasTourStops.length - 1

  return (
    <AnimatePresence>
      {stop && song && (
        <motion.div
          key="extras-tour"
          role="dialog"
          aria-modal="true"
          aria-label={`拾遗导览 第 ${index! + 1} 站：${stop.titleZh}`}
          className="extras-night fixed inset-0 z-[45] flex flex-col overflow-y-auto overflow-x-hidden bg-[#0b0c0f]/[0.97] text-[#e8e9ec] backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          {/* 台灯暖光 + 当前封套色的一团漫反射 */}
          <motion.div
            aria-hidden
            className="pointer-events-none fixed -left-[10%] top-[-15%] h-[85vh] w-[70vw] rounded-full blur-[120px]"
            animate={{ background: `radial-gradient(circle, ${labelColor(song)}30, transparent 65%)` }}
            transition={{ duration: 1.2 }}
          />
          <div aria-hidden className="pointer-events-none fixed bottom-[-25%] right-[-10%] h-[70vh] w-[55vw] rounded-full bg-[radial-gradient(circle,rgba(229,169,82,0.12),transparent_65%)]" />
          <header className="relative mx-auto flex w-full max-w-6xl items-center gap-4 px-4 pt-[calc(env(safe-area-inset-top)+1rem)] md:px-8 md:pt-6">
            <span className="font-mono text-[10px] tracking-[0.3em] text-white/50 max-sm:hidden">YORUSHIKA EXTRAS · AFTER HOURS</span>
            <div className="flex flex-1 gap-1">
              {extrasTourStops.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => go(i)}
                  className="h-1 flex-1 rounded-full transition hover:opacity-80"
                  style={{ background: i <= index! ? LAMP : 'rgb(255 255 255 / 0.15)' }}
                  aria-label={`第 ${i + 1} 站：${s.titleZh}`}
                  aria-current={i === index ? 'step' : undefined}
                />
              ))}
            </div>
            <button onClick={end} className="grid size-9 place-items-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white" aria-label="结束导览">
              <X className="size-5" />
            </button>
          </header>

          <AnimatePresence mode="wait">
            <motion.main
              key={stop.id}
              className="relative mx-auto grid w-full max-w-6xl flex-1 items-center gap-6 px-4 py-6 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] md:gap-10 md:px-8 md:py-10"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35 }}
            >
              <RecordPull song={song} />
              <GuideCard stopIndex={index!} />
            </motion.main>
          </AnimatePresence>

          <footer className="relative mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] md:px-8 md:pb-6">
            <button
              onClick={() => go(index! - 1)}
              disabled={index === 0}
              className="inline-flex h-10 items-center gap-1 rounded-full px-3 text-sm text-white/65 transition hover:text-white disabled:opacity-30"
            >
              <ChevronLeft className="size-4" /> 上一张
            </button>
            <span className="text-[11px] tracking-[0.25em] text-white/40 max-sm:hidden">ESC 退出 · ← → 换片</span>
            <button
              onClick={() => (last ? end() : go(index! + 1))}
              className="inline-flex h-10 items-center gap-1 rounded-full px-5 font-serif text-sm text-[#0e1013] transition hover:brightness-110"
              style={{ background: LAMP }}
            >
              {last ? '开灯，回到唱机前' : '抽出下一张'}
              {!last && <ChevronRight className="size-4" />}
            </button>
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** 从封套里抽出一半的 7 寸黑胶；播放时唱片转动 */
function RecordPull({ song }: { song: ExtraSong }) {
  const playing = useExtraPlaying(song.id)
  return (
    <figure className="mx-auto w-full max-w-[600px]">
      <div className="relative aspect-[1.5/1]">
        <motion.div
          className="absolute left-[3%] top-[3%] aspect-square w-[62%]"
          initial={{ x: '0%', rotate: 0 }}
          animate={{ x: '48%', rotate: 30 }}
          transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className={`size-full vinyl-spin ${playing ? 'is-spinning' : ''}`}>
            <VinylDisc song={song} detailed className="drop-shadow-[0_18px_30px_rgba(0,0,0,0.8)]" />
          </div>
        </motion.div>
        <div className="absolute left-0 top-0 aspect-square w-[66%] overflow-hidden rounded-[4px] shadow-[0_30px_60px_-24px_rgba(0,0,0,0.95)] ring-1 ring-white/10">
          <SleeveCover song={song} />
        </div>
      </div>
      <p lang="ja" className="mt-4 px-1 font-serif text-2xl font-semibold leading-tight text-white md:text-[28px]">
        {song.titleJa}
        <span lang="zh" className="ml-2 align-middle font-sans text-sm font-normal text-white/60">
          {song.titleZh}
        </span>
      </p>
      {song.quoteJa && (
        <p lang="ja" className="mt-1.5 px-1 font-serif text-[14px] leading-relaxed text-white/75">
          「{song.quoteJa}」
        </p>
      )}
      <figcaption className="mt-1.5 flex justify-between px-1 font-mono text-[10px] tracking-[0.25em] text-white/45">
        <span>{song.releaseDate.replaceAll('-', '.')} · 45 RPM</span>
        <span>{song.tieIn?.workTitleJa ?? 'ORIGINAL'}</span>
      </figcaption>
    </figure>
  )
}

function GuideCard({ stopIndex }: { stopIndex: number }) {
  const stop = extrasTourStops[stopIndex]
  const song = extraSongById.get(stop.songId)!
  const inter = stop.intertextId ? extraIntertextById.get(stop.intertextId) : undefined
  const playing = useExtraPlaying(song.id)
  const end = useExtrasStore((s) => s.endTour)
  const portals = inter?.references.filter((r) => !extraSongById.has(r.songId) && allSongById.has(r.songId)) ?? []
  return (
    <section className="rounded-sm border border-white/10 bg-white/[0.04] p-5 md:p-7">
      <p className="text-[10px] uppercase tracking-[0.3em]" style={{ color: LAMP }}>
        Record {stopIndex + 1} / {extrasTourStops.length} · {stop.kickerZh}
      </p>
      <h2 className="mt-2 font-serif text-2xl leading-snug text-white">{stop.titleZh}</h2>
      <p className="mt-4 text-[15px] leading-[1.9] text-white/80">{stop.narrationZh}</p>
      <button
        type="button"
        onClick={() => toggleExtraSong(song.id)}
        className="mt-5 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition hover:bg-white/5"
        style={{ borderColor: `${LAMP}99`, color: LAMP }}
      >
        {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
        {playing ? '抬针暂停' : '落针试听'}
        <span lang="ja" className="font-serif">
          《{song.titleJa}》
        </span>
      </button>
      {inter && (
        <div className="mt-6 border-t border-white/10 pt-4">
          <p className="font-mono text-[10px] tracking-[0.25em] text-white/45">LINER NOTE · 本站考据</p>
          <p className="mt-1 font-serif text-[14px] leading-snug text-white/90">{inter.titleZh}</p>
        </div>
      )}
      {portals.length > 0 && (
        // 跨篇章跳转前先熄灭导览层，避免遮住目标展厅
        <div className="mt-4 flex flex-wrap gap-1.5" onClickCapture={end}>
          {portals.map((r) => (
            <FutureEchoPortal key={r.songId} targetSongId={r.songId} compact />
          ))}
        </div>
      )}
    </section>
  )
}
