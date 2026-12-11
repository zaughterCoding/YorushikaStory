// <SummerFilmstrip />：Part 1 的 35mm 夏日反转片胶片轨。
//   · 上下两排齿孔 + 边码（帧号 01A…16A、片名边码）
//   · 每帧是 35mm 实景缩略（缺图时回退 filmTone 渐变），叠一层 SVG 颗粒
//   · 左右步进按钮 / 键盘 ← → / 移动端原生横滑（snap-x）；当前帧带透光高亮框
import { ChevronLeft, ChevronRight, Disc3 } from 'lucide-react'
import { Fragment, useEffect, useRef } from 'react'
import { NATSU_ROLL_LABEL } from '../../data'
import { framesFor, useNatsuActiveSongId, useNatsuPlaying, useNatsuStore } from '../../store/useNatsuStore'
import type { NatsuSong } from '../../types'
import { FilmImage } from './FilmImage'
import { FILM_GRAIN, ROLL_COLOR } from './meta'

/** 每帧上下各 6 个齿孔（35mm 胶片每帧 8 孔，缩略比例下取 6 更清爽） */
const HOLES = 6

export function SummerFilmstrip() {
  const rollFilter = useNatsuStore((s) => s.rollFilter)
  const stepFrame = useNatsuStore((s) => s.stepFrame)
  const focusSong = useNatsuStore((s) => s.focusSong)
  const tourOn = useNatsuStore((s) => s.tourIndex !== null)
  const activeId = useNatsuActiveSongId()
  const frames = framesFor(rollFilter)
  const trackRef = useRef<HTMLDivElement>(null)
  const index = frames.findIndex((s) => s.id === activeId)

  // 当前帧滚到轨道中央（只滚胶片轨本身，不带动页面）
  useEffect(() => {
    const track = trackRef.current
    const el = track?.querySelector<HTMLElement>(`[data-frame="${activeId}"]`)
    if (!track || !el) return
    const left = el.offsetLeft - (track.clientWidth - el.offsetWidth) / 2
    track.scrollTo({ left, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [activeId, rollFilter])

  // 键盘 ← →：输入框内 / 带修饰键 / 导览中不响应
  useEffect(() => {
    if (tourOn) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      e.preventDefault()
      stepFrame(e.key === 'ArrowLeft' ? -1 : 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [stepFrame, tourOn])

  return (
    <section aria-label="35mm 夏日胶片轨" className="relative">
      <div className="relative overflow-hidden rounded-xl bg-[var(--film-base)] shadow-[0_18px_40px_-24px_rgb(10_30_50/0.6)] ring-1 ring-black/10">
        {/* 片头边码 */}
        <div className="flex items-center justify-between px-4 pt-1.5 font-mono text-[9px] tracking-[0.35em] text-[var(--film-code)]/80 max-md:px-3">
          <span>YORUSHIKA SUMMER 400 · SAFETY FILM</span>
          <span className="max-sm:hidden">{index >= 0 ? `▶ ${frames[index].frameCode}` : ''} · {frames.length} FRAMES</span>
        </div>
        <div
          ref={trackRef}
          role="listbox"
          aria-label="胶片帧"
          aria-orientation="horizontal"
          className="flex snap-x snap-mandatory overflow-x-auto scroll-px-6 px-6 pb-1.5 pt-1 [scrollbar-width:none] max-md:scroll-px-4 max-md:px-4 [&::-webkit-scrollbar]:hidden"
        >
          {frames.map((s, i) => (
            <Fragment key={s.id}>
              {i > 0 && s.roll !== frames[i - 1].roll && <RollSplice roll={s.roll} />}
              <Frame song={s} active={s.id === activeId} onPick={() => focusSong(s.id)} />
            </Fragment>
          ))}
        </div>
        {/* 两端渐隐：像看片台光源外的暗边 */}
        <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-[var(--film-base)] to-transparent" />
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[var(--film-base)] to-transparent" />
      </div>
      <StepButton dir={-1} disabled={index <= 0} onClick={() => stepFrame(-1)} />
      <StepButton dir={1} disabled={index >= frames.length - 1} onClick={() => stepFrame(1)} />
    </section>
  )
}

function StepButton({ dir, disabled, onClick }: { dir: -1 | 1; disabled: boolean; onClick: () => void }) {
  const Icon = dir < 0 ? ChevronLeft : ChevronRight
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={dir < 0 ? '上一帧（←）' : '下一帧（→）'}
      className={`absolute top-1/2 z-10 grid size-9 -translate-y-1/2 place-items-center rounded-full border border-veil/10 bg-deep/90 text-foam shadow-lg backdrop-blur transition hover:scale-105 disabled:pointer-events-none disabled:opacity-0 max-md:hidden ${dir < 0 ? '-left-4' : '-right-4'}`}
    >
      <Icon className="size-5" />
    </button>
  )
}

/** 两卷胶片之间的接片：一段透明片头 + 卷号 */
function RollSplice({ roll }: { roll: NatsuSong['roll'] }) {
  const label = NATSU_ROLL_LABEL[roll]
  return (
    <div aria-hidden className="flex w-12 shrink-0 flex-col items-center justify-center gap-1 border-x border-dashed border-white/15">
      <span className="font-mono text-[9px] tracking-widest text-[var(--film-code)] [writing-mode:vertical-rl]">ROLL 0{label.no}</span>
    </div>
  )
}

function Sprockets() {
  return (
    <div aria-hidden className="flex justify-around px-1">
      {Array.from({ length: HOLES }, (_, i) => (
        <span key={i} className="h-2 w-2.5 rounded-[2px] bg-[var(--film-edge)] max-md:h-1.5 max-md:w-2" />
      ))}
    </div>
  )
}

function Frame({ song, active, onPick }: { song: NatsuSong; active: boolean; onPick: () => void }) {
  const playing = useNatsuPlaying(song.id)
  const color = ROLL_COLOR[song.roll]
  return (
    <div data-frame={song.id} className="w-[176px] shrink-0 snap-center px-[3px] max-md:w-[136px]">
      <Sprockets />
      <button
        role="option"
        aria-selected={active}
        onClick={onPick}
        title={`${song.frameCode} · ${song.titleJa}`}
        className="group relative my-1.5 block aspect-[3/2] w-full overflow-hidden rounded-[3px] text-left outline-none transition duration-300 focus-visible:ring-2 focus-visible:ring-white/70"
        style={{
          // 灯箱审片：选中帧套一圈柔和的透光高亮框
          boxShadow: active
            ? `0 0 0 2px ${color}, 0 0 0 4px color-mix(in oklab, white 35%, transparent), 0 0 26px 4px color-mix(in oklab, ${color} 55%, transparent)`
            : undefined,
        }}
      >
        {/* 实景缩略：未选中压暗降饱和（暗轨底片），选中瞬间提亮通透 */}
        <FilmImage
          song={song}
          size="sm"
          decorative
          imgClassName={active ? 'brightness-105 saturate-105' : 'brightness-[0.72] saturate-[0.85] group-hover:brightness-90'}
        />
        {!active && <span aria-hidden className="absolute inset-0 bg-[var(--film-base)]/15" />}
        {/* 颗粒 + 背光：选中帧像被看片台的光从背后照亮 */}
        <span aria-hidden className="absolute inset-0 opacity-30 mix-blend-overlay" style={{ backgroundImage: FILM_GRAIN }} />
        <span
          aria-hidden
          className={`absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(255,255,255,0.22),transparent_65%)] transition-opacity duration-500 ${active ? 'opacity-100' : 'opacity-0 group-hover:opacity-50'}`}
        />
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent px-2 pb-1.5 pt-6">
          <span lang="ja" className="line-clamp-2 font-serif text-[12.5px] font-semibold leading-snug text-white [text-shadow:0_1px_3px_rgb(0_0_0/0.6)] max-md:text-[11.5px]">
            {song.titleJa}
          </span>
        </span>
        {song.isInstrumental && (
          <span className="absolute right-1.5 top-1.5 rounded-sm bg-black/35 px-1 font-mono text-[9px] tracking-wider text-white/90 backdrop-blur-sm">INST.</span>
        )}
        {playing && (
          <span className="absolute left-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-black/35 text-white backdrop-blur-sm" aria-label="正在播放">
            <Disc3 className="size-3.5 animate-spin [animation-duration:3s]" />
          </span>
        )}
      </button>
      {/* 底部边码：帧号 + 胶卷色标 */}
      <div className="flex items-center justify-between px-1 font-mono text-[9.5px] tracking-widest">
        <span className={active ? 'text-[var(--film-code)]' : 'text-[var(--film-code)]/60'}>▶{song.frameCode}</span>
        <span className="h-[3px] w-5 rounded-full" style={{ background: color, opacity: active ? 1 : 0.5 }} />
      </div>
      <div className="mt-1">
        <Sprockets />
      </div>
    </div>
  )
}
