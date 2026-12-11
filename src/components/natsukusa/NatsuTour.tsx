// Part 1 · 初夏胶片导览（5 站）：熄灯的放映室里只亮着一块银幕。
// 左侧是本站被投到银幕上的胶片帧，右侧是导览旁白、一键放映、本站切片与伏笔传送门。
// 背后的「胶片放映」同步对准本站这一帧，结束导览后即可接着翻看。
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Clapperboard, Pause, Play, X } from 'lucide-react'
import { useEffect } from 'react'
import { natsuIntertextById, natsuSceneById, natsuSongById, NATSU_ROLL_LABEL } from '../../data'
import { natsuTourStops } from '../../data/arcs/natsukusa/tourStops'
import { playNatsuSong, useNatsuPlaying, useNatsuStore } from '../../store/useNatsuStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import { FutureEchoPortal } from './FutureEchoPortal'
import { DATE_STAMP, FilmImage } from './FilmImage'
import { FILM_GRAIN } from './meta'

/** 导览层固定为夏夜放映室配色，与站点主题无关 */
const SKY = '#58c4e8'
const DUSK = '#f09458'
const rollTint = (roll: string) => (roll === 'roll-01' ? SKY : DUSK)

export function NatsuTourButton() {
  const startTour = useNatsuStore((s) => s.startTour)
  return (
    <button
      onClick={startTour}
      title={`初夏胶片导览（${natsuTourStops.length} 站）`}
      aria-label="开启初夏胶片导览"
      className="flex h-10 items-center gap-1.5 rounded-xl border border-veil/10 bg-veil/[0.04] px-3 text-sm text-foam/85 transition hover:border-veil/20 hover:text-foam max-md:w-10 max-md:justify-center max-md:px-0 md:h-[52px]"
    >
      <Clapperboard className="size-4 text-accent" />
      <span className="hidden whitespace-nowrap font-serif xl:inline">胶片导览</span>
    </button>
  )
}

export function NatsuTour() {
  const index = useNatsuStore((s) => s.tourIndex)
  const go = useNatsuStore((s) => s.goTourStop)
  const end = useNatsuStore((s) => s.endTour)

  useEffect(() => {
    if (index === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') end()
      else if (e.key === 'ArrowRight' && index < natsuTourStops.length - 1) go(index + 1)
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

  const stop = index === null ? null : natsuTourStops[index]
  const song = stop ? natsuSongById.get(stop.songId) : undefined
  const last = index === natsuTourStops.length - 1
  const tint = song ? rollTint(song.roll) : SKY

  return (
    <AnimatePresence>
      {stop && song && (
        <motion.div
          key="natsu-tour"
          role="dialog"
          aria-modal="true"
          aria-label={`初夏胶片导览 第 ${index! + 1} 站：${stop.titleZh}`}
          className="fixed inset-0 z-[45] flex flex-col overflow-y-auto bg-[#070b12]/[0.96] text-[#e3ecf4] backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          {/* 放映光束：随胶卷在晴空青与夕阳橘之间过渡 */}
          <motion.div
            aria-hidden
            className="pointer-events-none fixed -left-[10%] top-[-20%] h-[90vh] w-[75vw] rounded-full blur-[120px]"
            animate={{ background: `radial-gradient(circle, ${tint}26, transparent 65%)` }}
            transition={{ duration: 1.2 }}
          />
          <header className="relative mx-auto flex w-full max-w-6xl items-center gap-4 px-4 pt-[calc(env(safe-area-inset-top)+1rem)] md:px-8 md:pt-6">
            <span className="font-mono text-[10px] tracking-[0.3em] text-white/50 max-sm:hidden">YORUSHIKA SUMMER 400</span>
            <div className="flex flex-1 gap-1">
              {natsuTourStops.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => go(i)}
                  className="h-1 flex-1 rounded-full transition hover:opacity-80"
                  style={{ background: i <= index! ? rollTint(natsuSongById.get(s.songId)!.roll) : 'rgb(255 255 255 / 0.15)' }}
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
              <ScreenFrame songId={song.id} />
              <GuideCard stopIndex={index!} />
            </motion.main>
          </AnimatePresence>

          <footer className="relative mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] md:px-8 md:pb-6">
            <button
              onClick={() => go(index! - 1)}
              disabled={index === 0}
              className="inline-flex h-10 items-center gap-1 rounded-full px-3 text-sm text-white/65 transition hover:text-white disabled:opacity-30"
            >
              <ChevronLeft className="size-4" /> 上一帧
            </button>
            <span className="text-[11px] tracking-[0.25em] text-white/40 max-sm:hidden">ESC 退出 · ← → 换帧</span>
            <button
              onClick={() => (last ? end() : go(index! + 1))}
              className="inline-flex h-10 items-center gap-1 rounded-full px-5 font-serif text-sm text-[#0b121c] transition hover:brightness-110"
              style={{ background: tint }}
            >
              {last ? '亮灯，回到看片台' : '放映下一帧'}
              {!last && <ChevronRight className="size-4" />}
            </button>
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** 银幕上的这一帧：齿孔片框 + filmTone 画面 + 金句 */
function ScreenFrame({ songId }: { songId: string }) {
  const song = natsuSongById.get(songId)!
  const playing = useNatsuPlaying(songId)
  const roll = NATSU_ROLL_LABEL[song.roll]
  return (
    <figure className="mx-auto w-full max-w-[640px]">
      <div className="rounded-lg bg-[#05080d] p-2 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.95)] ring-1 ring-white/5">
        <Holes />
        <div className={`relative isolate my-2 aspect-[3/2] overflow-hidden rounded-[3px] ${playing ? 'film-projecting' : ''}`}>
          <FilmImage song={song} />
          <div aria-hidden className="absolute inset-0 opacity-20 mix-blend-overlay" style={{ backgroundImage: FILM_GRAIN }} />
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.4)_100%)]" />
          <div aria-hidden className="film-edge-glow pointer-events-none absolute inset-0" />
          {(song.quoteJa || song.quoteZh) && (
            <>
              <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex flex-col items-center px-5 pb-8 text-center text-white">
                {song.quoteJa && (
                  <p lang="ja" className="cine-subtitle font-serif text-[15px] font-light leading-relaxed tracking-[0.06em] md:text-[17px]">
                    {song.quoteJa}
                  </p>
                )}
                {song.quoteZh && <p className="cine-subtitle mt-0.5 text-[12px] text-white/85 md:text-[13px]">{song.quoteZh}</p>}
              </div>
            </>
          )}
          <span aria-hidden className="date-stamp pointer-events-none absolute bottom-2.5 right-3 font-mono text-[13px] tracking-[0.12em] md:text-[15px]">
            {DATE_STAMP[song.roll]}
          </span>
        </div>
        <Holes />
      </div>
      <p lang="ja" className="mt-3 px-1 font-serif text-2xl font-semibold leading-tight text-white md:text-[28px]">
        {song.titleJa}
        <span lang="zh" className="ml-2 align-middle font-sans text-sm font-normal text-white/60">
          {song.titleZh}
        </span>
      </p>
      <figcaption className="mt-1.5 flex justify-between px-1 font-mono text-[10px] tracking-[0.25em] text-white/45">
        <span>
          ROLL 0{roll.no} · ▶{song.frameCode}
        </span>
        <span lang="ja">{roll.ja}</span>
      </figcaption>
    </figure>
  )
}

function Holes() {
  return (
    <div aria-hidden className="flex justify-around px-2">
      {Array.from({ length: 12 }, (_, i) => (
        <span key={i} className="h-2 w-3 rounded-[2px] bg-[#0b121c] ring-1 ring-white/[0.06]" />
      ))}
    </div>
  )
}

function GuideCard({ stopIndex }: { stopIndex: number }) {
  const stop = natsuTourStops[stopIndex]
  const song = natsuSongById.get(stop.songId)!
  const scene = natsuSceneById.get(stop.sceneId)
  const inter = stop.intertextId ? natsuIntertextById.get(stop.intertextId) : undefined
  const playing = useNatsuPlaying(song.id)
  const toggle = usePlayerStore((s) => s.toggle)
  const end = useNatsuStore((s) => s.endTour)
  const tint = rollTint(song.roll)
  return (
    <section className="rounded-sm border border-white/10 bg-white/[0.04] p-5 md:p-7">
      <p className="text-[10px] uppercase tracking-[0.3em]" style={{ color: tint }}>
        Frame {stopIndex + 1} / {natsuTourStops.length} · {stop.kickerZh}
      </p>
      <h2 className="mt-2 font-serif text-2xl leading-snug text-white">{stop.titleZh}</h2>
      <p className="mt-4 text-[15px] leading-[1.9] text-white/80">{stop.narrationZh}</p>
      <button
        type="button"
        onClick={() => (playing ? void toggle() : playNatsuSong(song.id))}
        className="mt-5 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition hover:bg-white/5"
        style={{ borderColor: `${tint}99`, color: tint }}
      >
        {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
        {playing ? '暂停放映' : '放映'}
        <span lang="ja" className="font-serif">
          《{song.titleJa}》
        </span>
      </button>
      {scene && (
        <div className="mt-6 border-t border-white/10 pt-4">
          <p className="font-mono text-[10px] tracking-[0.25em] text-white/45">
            SCENE {String(scene.order).padStart(2, '0')} · {scene.timeStampLabel}
          </p>
          <p lang="ja" className="mt-1 font-serif text-[14px] leading-snug text-white/90">
            {scene.titleJa}
          </p>
          {inter && <p className="mt-1 text-[12.5px] leading-relaxed text-white/55">{inter.titleZh}</p>}
        </div>
      )}
      {scene?.futureEcho && (
        // 跨篇章跳转前先熄灭导览层，避免遮住目标展厅
        <div className="dark-portal mt-4" onClickCapture={end}>
          <FutureEchoPortal targetSongId={scene.futureEcho.targetSongId} compact />
        </div>
      )}
    </section>
  )
}
