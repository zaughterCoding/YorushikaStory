// 透光放映窗 / 金句明信片：当前帧被投影到看片台上的大画面。
//   背景 = filmTone 柔和渐变 + 微光晕；播放中投影机微光缓慢呼吸。
//   前景 = 帧号 / 曲名 / 日中金句切片 / 曲目摘要 / 一键播放与前后帧。
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { NATSU_ROLL_LABEL, natsuMotifById, natsuSongById } from '../../data'
import { framesFor, playNatsuSong, useNatsuActiveSongId, useNatsuPlaying, useNatsuStore } from '../../store/useNatsuStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import { FILM_GRAIN, filmFace, ROLL_COLOR } from './meta'

export function ProjectionWindow() {
  const id = useNatsuActiveSongId()
  const song = natsuSongById.get(id)!
  const playing = useNatsuPlaying(id)
  const rollFilter = useNatsuStore((s) => s.rollFilter)
  const stepFrame = useNatsuStore((s) => s.stepFrame)
  const selectMotif = useNatsuStore((s) => s.selectMotif)
  const selectedMotifId = useNatsuStore((s) => s.selectedMotifId)
  const toggle = usePlayerStore((s) => s.toggle)
  const frames = framesFor(rollFilter)
  const i = frames.findIndex((s) => s.id === id)
  const roll = NATSU_ROLL_LABEL[song.roll]
  const color = ROLL_COLOR[song.roll]
  const hasQuote = !!(song.quoteJa || song.quoteZh)

  return (
    <article aria-label="透光放映窗" className="glass-panel overflow-hidden p-0">
      {/* —— 投影画面 —— */}
      {/* 画面至少保持接近 16:10 的投影比例；金句较长时向下撑开，不与片框边码重叠 */}
      <div className={`relative isolate flex min-h-[clamp(240px,34vw,400px)] flex-col justify-end overflow-hidden ${playing ? 'film-projecting' : ''}`}>
        <AnimatePresence initial={false}>
          <motion.div
            key={song.id}
            className="absolute inset-0"
            style={{ background: filmFace(song.filmTone) }}
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          />
        </AnimatePresence>
        <div aria-hidden className="absolute inset-0 opacity-40 mix-blend-overlay" style={{ backgroundImage: FILM_GRAIN }} />
        {/* 投影机光斑：播放时缓慢呼吸 */}
        <div aria-hidden className="film-glow absolute -left-[10%] -top-[30%] h-[110%] w-[80%] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.55),transparent_62%)]" />
        {/* 片框暗角 */}
        <div aria-hidden className="absolute inset-0 shadow-[inset_0_0_80px_rgba(0,0,0,0.28)]" />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-3 font-mono text-[10px] tracking-[0.3em] text-white/85 drop-shadow">
          <span>
            ROLL 0{roll.no} · ▶{song.frameCode}
          </span>
          <span>{song.isInstrumental ? 'INSTRUMENTAL' : `TRACK ${String(song.trackNumber).padStart(2, '0')}`}</span>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={song.id}
            className="relative flex flex-col justify-end px-5 pb-5 pt-12 text-white max-sm:px-4 max-sm:pb-4 lg:px-7 lg:pb-7"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.35, delay: 0.1 }}
          >
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-black/60 via-black/25 to-transparent" />
            <div className="relative">
              {hasQuote && (
                <blockquote className="mb-3 max-w-[34em]">
                  {song.quoteJa && (
                    <p lang="ja" className="font-serif text-[17px] leading-relaxed tracking-wide drop-shadow max-sm:text-[15px] lg:text-xl">
                      「{song.quoteJa}」
                    </p>
                  )}
                  {song.quoteZh && (
                    <p className={`mt-1 text-[13px] leading-relaxed text-white/80 ${song.quoteJa ? '' : 'font-serif italic'}`}>{song.quoteZh}</p>
                  )}
                </blockquote>
              )}
              <h2 lang="ja" className="font-serif text-[26px] font-semibold leading-tight drop-shadow-md max-sm:text-[22px] lg:text-[32px]">
                {song.titleJa}
              </h2>
              <p className="mt-0.5 text-sm text-white/80">{song.titleZh}</p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* —— 放映控制 + 摘要 —— */}
      <div className="space-y-3 p-4 lg:p-5">
        <div className="flex items-center gap-2">
          <button
            onClick={() => stepFrame(-1)}
            disabled={i <= 0}
            aria-label="上一帧"
            className="grid size-9 place-items-center rounded-full border border-veil/10 text-foam/80 transition hover:bg-veil/5 disabled:opacity-30"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            onClick={() => (playing ? void toggle() : playNatsuSong(song.id))}
            className="flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-5 text-sm font-medium text-white shadow-md transition hover:brightness-110"
            style={{ background: color, boxShadow: `0 8px 22px -10px ${color}` }}
          >
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
            {playing ? '暂停放映' : '放映这一帧'}
          </button>
          <button
            onClick={() => stepFrame(1)}
            disabled={i >= frames.length - 1}
            aria-label="下一帧"
            className="grid size-9 place-items-center rounded-full border border-veil/10 text-foam/80 transition hover:bg-veil/5 disabled:opacity-30"
          >
            <ChevronRight className="size-4" />
          </button>
          <span className="ml-auto text-right text-[11px] leading-tight text-mist">
            <span className="block font-mono tracking-wider" style={{ color }}>
              ROLL 0{roll.no}
            </span>
            <span lang="ja" className="max-sm:hidden">
              {roll.ja} · {roll.year}
            </span>
            <span className="sm:hidden">{roll.year}</span>
          </span>
        </div>
        <p className="text-[14px] leading-[1.9] text-foam/85">{song.storySummaryZh}</p>
        <div className="flex flex-wrap gap-1.5">
          {song.motifIds.map((mid) => {
            const m = natsuMotifById.get(mid)
            if (!m) return null
            const on = selectedMotifId === mid
            return (
              <button
                key={mid}
                onClick={() => selectMotif(mid)}
                aria-pressed={on}
                className="rounded-full border px-2.5 py-0.5 text-[11.5px] transition"
                style={{
                  borderColor: `color-mix(in oklab, ${color} ${on ? 80 : 35}%, transparent)`,
                  background: on ? `color-mix(in oklab, ${color} 16%, transparent)` : undefined,
                  color: on ? color : undefined,
                }}
              >
                <span lang="ja">{m.labelJa}</span>
                <span className="ml-1 text-mist">{m.labelZh}</span>
              </button>
            )
          })}
        </div>
      </div>
    </article>
  )
}
