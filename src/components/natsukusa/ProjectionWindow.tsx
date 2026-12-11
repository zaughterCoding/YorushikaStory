// 透光放映窗：当前帧被投影到看片台上的 35mm 实景大画面（缺图时回退 filmTone 渐变）。
//   画面内 = 片框边码 / 底部居中的日影字幕（quoteJa · quoteZh）/ 右下角橙红石英日期戳；点击放大赏片。
//   画面下 = 曲名 / 一键播放与前后帧 / 曲目摘要 / 意象胶囊。播放中画框边缘有放映机呼吸微光。
import { ChevronLeft, ChevronRight, Maximize2, Pause, Play } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { NATSU_ROLL_LABEL, natsuMotifById, natsuSongById } from '../../data'
import { framesFor, playNatsuSong, useNatsuActiveSongId, useNatsuPlaying, useNatsuStore } from '../../store/useNatsuStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import { DATE_STAMP, FilmImage } from './FilmImage'
import { FILM_GRAIN, ROLL_COLOR } from './meta'

export function ProjectionWindow() {
  const id = useNatsuActiveSongId()
  const song = natsuSongById.get(id)!
  const playing = useNatsuPlaying(id)
  const rollFilter = useNatsuStore((s) => s.rollFilter)
  const stepFrame = useNatsuStore((s) => s.stepFrame)
  const selectMotif = useNatsuStore((s) => s.selectMotif)
  const selectedMotifId = useNatsuStore((s) => s.selectedMotifId)
  const toggle = usePlayerStore((s) => s.toggle)
  const openLightbox = useNatsuStore((s) => s.openLightbox)
  const frames = framesFor(rollFilter)
  const i = frames.findIndex((s) => s.id === id)
  const roll = NATSU_ROLL_LABEL[song.roll]
  const color = ROLL_COLOR[song.roll]
  const hasQuote = !!(song.quoteJa || song.quoteZh)

  return (
    <article aria-label="透光放映窗" className="glass-panel overflow-hidden p-0">
      {/* —— 投影画面：3:2 的 35mm 实景，点击放大赏片 —— */}
      <button
        type="button"
        onClick={() => openLightbox(song.id)}
        aria-label={`放大欣赏《${song.titleJa}》的胶片画面`}
        className={`group relative isolate block aspect-[3/2] w-full cursor-zoom-in overflow-hidden bg-[var(--film-base)] text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 ${playing ? 'film-projecting' : ''}`}
      >
        <AnimatePresence initial={false}>
          <motion.span
            key={song.id}
            className="absolute inset-0 block"
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <FilmImage song={song} imgClassName="transition-transform duration-[1.2s] group-hover:scale-[1.015]" />
          </motion.span>
        </AnimatePresence>
        {/* 克制的颗粒 + 胶片暗角 */}
        <span aria-hidden className="absolute inset-0 opacity-20 mix-blend-overlay" style={{ backgroundImage: FILM_GRAIN }} />
        <span aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.38)_100%)]" />
        {/* 放映中：画框边缘一圈极柔和的放映机呼吸微光 */}
        <span aria-hidden className="film-edge-glow pointer-events-none absolute inset-0" />
        {/* 片框边码 */}
        <span className="absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-3 font-mono text-[10px] tracking-[0.3em] text-white/85 [text-shadow:0_1px_3px_rgb(0_0_0/0.55)]">
          <span>
            ROLL 0{roll.no} · ▶{song.frameCode}
          </span>
          <span className="flex items-center gap-2">
            {song.isInstrumental ? 'INSTRUMENTAL' : `TRACK ${String(song.trackNumber).padStart(2, '0')}`}
            <Maximize2 className="size-3.5 opacity-0 transition group-hover:opacity-90" />
          </span>
        </span>

        {/* 日影字幕：底部居中，垫一层柔和暗色渐变 */}
        {hasQuote && (
          <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
        )}
        <AnimatePresence mode="wait" initial={false}>
          {hasQuote && (
            <motion.span
              key={song.id}
              className="absolute inset-x-0 bottom-0 flex flex-col items-center px-6 pb-9 text-center text-white max-sm:px-4 max-sm:pb-8 lg:pb-11"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, delay: 0.15 }}
            >
              {song.quoteJa && (
                <span lang="ja" className="cine-subtitle block max-w-[30em] font-serif text-[17px] font-light leading-relaxed tracking-[0.06em] max-sm:text-[14px] lg:text-[20px]">
                  {song.quoteJa}
                </span>
              )}
              {song.quoteZh && (
                <span className={`cine-subtitle mt-1 block max-w-[34em] leading-relaxed text-white/85 ${song.quoteJa ? 'text-[13px] max-sm:text-[11.5px]' : 'font-serif text-[15px] font-light tracking-[0.08em] max-sm:text-[13px] lg:text-[17px]'}`}>
                  {song.quoteZh}
                </span>
              )}
            </motion.span>
          )}
        </AnimatePresence>

        {/* 90 年代傻瓜机的石英日期戳 */}
        <span aria-hidden className="date-stamp pointer-events-none absolute bottom-3 right-4 font-mono text-[15px] tracking-[0.12em] max-sm:bottom-2 max-sm:right-3 max-sm:text-[12px] lg:text-[17px]">
          {DATE_STAMP[song.roll]}
        </span>
      </button>

      {/* —— 曲名 —— */}
      <div className="px-4 pt-4 lg:px-5">
        <h2 lang="ja" className="font-serif text-[24px] font-semibold leading-tight text-foam max-sm:text-[20px] lg:text-[28px]">
          {song.titleJa}
        </h2>
        <p className="mt-0.5 text-sm text-mist">{song.titleZh}</p>
      </div>

      {/* —— 放映控制 + 摘要 + 意象 —— */}
      <div className="space-y-3 p-4 pt-3 lg:p-5 lg:pt-3">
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
