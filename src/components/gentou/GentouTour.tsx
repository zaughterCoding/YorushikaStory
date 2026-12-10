// Part 4 · 策展人导览（6 站）：熄灯的暗室里只留一幅被投映的画框，旁边是策展人的解说卡、
// 一键播歌与可折叠的文学彩蛋。背后的「画廊漫游」同步聚焦到本站画作，结束导览后即可接着漫步。
import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, ChevronDown, ChevronLeft, ChevronRight, Compass, Pause, Play, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { gentouLiteraryWorkById, gentouSongById } from '../../data'
import { gentouTourStops } from '../../data/arcs/gentou/tourStops'
import { playGentouSong, useGentouPlaying, useGentouStore } from '../../store/useGentouStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import type { GentouSong } from '../../types'
import { LiteraryCard } from '../../views/gentou/GalleryView'
import { LanternPlate } from './LanternPlate'
import { pad2, ReleaseBadge } from './PlateLabel'

export function GentouTourButton() {
  const startTour = useGentouStore((s) => s.startTour)
  return (
    <button
      onClick={startTour}
      title={`策展人导览（${gentouTourStops.length} 站）`}
      aria-label="开启策展人导览"
      className="flex h-10 items-center gap-1.5 rounded-xl border border-veil/10 bg-veil/[0.04] px-3 text-sm text-foam/85 transition hover:border-veil/20 hover:text-foam max-md:w-10 max-md:justify-center max-md:px-0 md:h-[52px]"
    >
      <Compass className="size-4 text-accent" />
      <span className="hidden whitespace-nowrap font-serif xl:inline">策展人导览</span>
    </button>
  )
}

export function GentouTour() {
  const index = useGentouStore((s) => s.tourIndex)
  const go = useGentouStore((s) => s.goTourStop)
  const end = useGentouStore((s) => s.endTour)

  useEffect(() => {
    if (index === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') end()
      else if (e.key === 'ArrowRight' && index < gentouTourStops.length - 1) go(index + 1)
      else if (e.key === 'ArrowLeft' && index > 0) go(index - 1)
    }
    window.addEventListener('keydown', onKey)
    // 导览期间锁住背后页面的滚动
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [index, go, end])

  const stop = index === null ? null : gentouTourStops[index]
  const song = stop ? gentouSongById.get(stop.songId) : undefined

  return (
    <AnimatePresence>
      {stop && song && (
        <motion.div
          key="gentou-tour"
          role="dialog"
          aria-modal="true"
          aria-label={`策展人导览 第 ${index! + 1} 站：${stop.titleZh}`}
          className="fixed inset-0 z-[45] flex flex-col overflow-y-auto bg-[#07090d]/[0.94] text-[#ece4d4] backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          {/* 幻灯机光束 */}
          <div
            aria-hidden
            className="pointer-events-none fixed left-1/2 top-0 h-[90vh] w-[90vw] -translate-x-1/2 bg-[conic-gradient(from_160deg_at_50%_0%,transparent_0deg,rgba(226,172,107,0.08)_20deg,transparent_40deg)] [mask-image:linear-gradient(to_bottom,black,transparent)]"
          />
          <header className="relative mx-auto flex w-full max-w-6xl items-center gap-4 px-4 pt-[calc(env(safe-area-inset-top)+1rem)] md:px-8 md:pt-6">
            <div className="flex flex-1 gap-1">
              {gentouTourStops.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => go(i)}
                  className={`h-1 flex-1 rounded-full transition ${i <= index! ? 'bg-[#e2ac6b]' : 'bg-white/15 hover:bg-white/30'}`}
                  aria-label={`第 ${i + 1} 站：${s.titleZh}`}
                  aria-current={i === index ? 'step' : undefined}
                />
              ))}
            </div>
            <button
              onClick={end}
              className="grid size-9 place-items-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
              aria-label="结束导览"
            >
              <X className="size-5" />
            </button>
          </header>

          <AnimatePresence mode="wait">
            <motion.main
              key={stop.id}
              className="relative mx-auto grid w-full max-w-6xl flex-1 items-center gap-8 px-4 py-6 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] md:gap-12 md:px-8 md:py-10"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35 }}
            >
              <StopArtwork song={song} also={(stop.alsoSongIds ?? []).map((id) => gentouSongById.get(id)).filter((s) => !!s)} />
              <CuratorCard stopIndex={index!} song={song} />
            </motion.main>
          </AnimatePresence>

          <footer className="relative mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] md:px-8 md:pb-6">
            <button
              onClick={() => go(index! - 1)}
              disabled={index === 0}
              className="inline-flex h-10 items-center gap-1 rounded-full px-3 text-sm text-white/65 transition hover:text-white disabled:opacity-30"
            >
              <ChevronLeft className="size-4" /> 上一站
            </button>
            <span className="text-[11px] tracking-[0.25em] text-white/40 max-sm:hidden">ESC 退出 · ← → 切换</span>
            <button
              onClick={() => (index === gentouTourStops.length - 1 ? end() : go(index! + 1))}
              className="inline-flex h-10 items-center gap-1 rounded-full bg-[#e2ac6b] px-5 font-serif text-sm text-[#0d1016] transition hover:brightness-110"
            >
              {index === gentouTourStops.length - 1 ? '亮灯，回到画廊' : '下一站'}
              {index! < gentouTourStops.length - 1 && <ChevronRight className="size-4" />}
            </button>
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function StopArtwork({ song, also }: { song: GentouSong; also: GentouSong[] }) {
  const playing = useGentouPlaying(song.id)
  return (
    <div className="mx-auto w-full max-w-[640px]">
      <LanternPlate song={song} size="lg" active isPlaying={playing} />
      <p className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="font-mono text-[11px] tracking-[0.2em] text-white/45">No.{pad2(song.trackNumber)}</span>
        <span lang="ja" className="font-serif text-xl text-white">
          {song.titleJa}
        </span>
        <span className="text-sm text-white/55">{song.titleZh}</span>
      </p>
      {also.length > 0 && (
        <div className="mt-5 flex items-center gap-3">
          <span className="shrink-0 text-[10px] tracking-[0.25em] text-white/40">同站并置</span>
          {also.map((s) => (
            <AlsoPlate key={s.id} song={s} />
          ))}
        </div>
      )}
    </div>
  )
}

function AlsoPlate({ song }: { song: GentouSong }) {
  const playing = useGentouPlaying(song.id)
  return (
    <button type="button" onClick={() => playGentouSong(song.id)} className="flex items-center gap-2.5 text-left" aria-label={`播放 ${song.titleJa}`}>
      <LanternPlate song={song} size="sm" isPlaying={playing} className="w-24" />
      <span>
        <span lang="ja" className="block font-serif text-sm text-white/85">
          {song.titleJa}
        </span>
        <span className="text-[11px] text-white/45">No.{pad2(song.trackNumber)} · 点按播放</span>
      </span>
    </button>
  )
}

function CuratorCard({ stopIndex, song }: { stopIndex: number; song: GentouSong }) {
  const stop = gentouTourStops[stopIndex]
  const work = stop.literaryWorkId ? gentouLiteraryWorkById.get(stop.literaryWorkId) : undefined
  const playing = useGentouPlaying(song.id)
  const toggle = usePlayerStore((s) => s.toggle)
  const [eggOpen, setEggOpen] = useState(false)
  return (
    <section className="rounded-sm border border-white/10 bg-white/[0.04] p-5 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)] md:p-7">
      <p className="text-[10px] uppercase tracking-[0.3em] text-[#e2ac6b]">
        Stop {stopIndex + 1} / {gentouTourStops.length} · {stop.kickerZh}
      </p>
      <h2 className="mt-2 font-serif text-2xl leading-snug text-white">{stop.titleZh}</h2>
      <p className="mt-4 text-[15px] leading-[1.9] text-white/80">{stop.narrationZh}</p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => (playing ? void toggle() : playGentouSong(song.id))}
          className="inline-flex items-center gap-2 rounded-full border border-[#e2ac6b]/60 px-4 py-2 text-sm text-[#e2ac6b] transition hover:bg-[#e2ac6b]/10"
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          {playing ? '暂停' : '播放'}
          <span lang="ja" className="font-serif">
            《{song.titleJa}》
          </span>
        </button>
        <ReleaseBadge song={song} className="!border-white/20 !text-white/60" />
      </div>
      {work && (
        <div className="mt-6 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => setEggOpen((o) => !o)}
            aria-expanded={eggOpen}
            className="flex w-full items-center gap-2 text-left text-sm text-white/75 transition hover:text-white"
          >
            <BookOpen className="size-4 text-[#e2ac6b]" />
            <span className="flex-1">
              文学彩蛋 · <span className="font-serif">{work.workTitleZh}</span>
            </span>
            <ChevronDown className={`size-4 transition ${eggOpen ? 'rotate-180' : ''}`} />
          </button>
          <AnimatePresence initial={false}>
            {eggOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="pt-3">
                  <LiteraryCard work={work} compact />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </section>
  )
}
