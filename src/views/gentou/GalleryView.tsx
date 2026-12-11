// Part 4 · 画廊漫游：顶部筛选条 → 横向展墙轨道 → 聚焦展品解析区（画作与播放 / 文学原著 × 歌词转译）。
// 意象星图默认收在右侧抽屉里，保证展墙留白；手机端改为横向意象胶囊条。
import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, ChevronLeft, ChevronRight, MoonStar, Orbit, Pause, Play, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { ArtworkCard } from '../../components/gentou/ArtworkCard'
import { LightsOutModal } from '../../components/gentou/LightsOutModal'
import { GentouMotifChips, GentouMotifGraph, GentouMotifInfo, SharedMotifBadge } from '../../components/gentou/GentouMotifPanel'
import { LanternPlate } from '../../components/gentou/LanternPlate'
import { InstrumentalMark, pad2, PlateLabel, ReleaseBadge } from '../../components/gentou/PlateLabel'
import { arcById } from '../../config/arcs'
import {
  allSongById,
  GENTOU_CHAPTER_LABEL,
  gentouIntertextsBySong,
  gentouLiteraryWorksBySong,
  gentouMotifById,
  gentouSharedMotifParts,
  gentouSongById,
  gentouSongs,
} from '../../data'
import { useFooterClearance } from '../../hooks/useFooterClearance'
import {
  playGentouSong,
  useGallerySongs,
  useGentouActiveSongId,
  useGentouMotifFocus,
  useGentouPlaying,
  useGentouStore,
  type GentouChapterFilter,
} from '../../store/useGentouStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import { jumpToSong } from '../../utils/navigateToItem'
import { ReferencePlay } from '../../components/player/ReferencePlay'
import type { GentouSong, Intertextuality, LiteraryWork } from '../../types'

export function GalleryView() {
  const drawerOpen = useGentouStore((s) => s.motifDrawerOpen)
  return (
    <div className={`transition-[padding] duration-500 ${drawerOpen ? 'md:pr-[400px] xl:pr-[440px]' : ''}`}>
      <FilterBar />
      <div className="mt-3 md:hidden">
        <GentouMotifChips />
      </div>
      <GalleryStrip />
      <FocusExhibit />
      <MotifDrawer />
    </div>
  )
}

// ———————— 筛选条 ————————

const DIGITAL_COUNT = gentouSongs.filter((s) => s.releaseType === 'digital').length

function FilterBar() {
  const chapterFilter = useGentouStore((s) => s.chapterFilter)
  const setChapterFilter = useGentouStore((s) => s.setChapterFilter)
  const digitalOnly = useGentouStore((s) => s.digitalOnly)
  const setDigitalOnly = useGentouStore((s) => s.setDigitalOnly)
  const drawerOpen = useGentouStore((s) => s.motifDrawerOpen)
  const setDrawerOpen = useGentouStore((s) => s.setMotifDrawerOpen)
  const options: { id: GentouChapterFilter; label: string; ja?: string }[] = [
    { id: 'all', label: `全部 ${gentouSongs.length}` },
    {
      id: 'summer-portrait',
      label: '第1章',
      ja: GENTOU_CHAPTER_LABEL['summer-portrait'].ja,
    },
    {
      id: 'dancing-animals',
      label: '第2章',
      ja: GENTOU_CHAPTER_LABEL['dancing-animals'].ja,
    },
  ]
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div role="radiogroup" aria-label="章节筛选" className="flex rounded-full border border-veil/12 p-0.5">
        {options.map((o) => {
          const on = chapterFilter === o.id
          return (
            <button
              key={o.id}
              role="radio"
              aria-checked={on}
              onClick={() => setChapterFilter(o.id)}
              className={`rounded-full px-3 py-1 text-xs transition max-sm:px-2.5 ${on ? 'bg-foam text-abyss' : 'text-foam/70 hover:text-foam'}`}
            >
              {o.label}
              {o.ja && (
                <span lang="ja" className="max-sm:hidden">
                  {' '}
                  · {o.ja}
                </span>
              )}
            </button>
          )
        })}
      </div>
      <label className="flex cursor-pointer select-none items-center gap-2 text-xs text-foam/80">
        <span
          role="switch"
          aria-checked={digitalOnly}
          tabIndex={0}
          onClick={() => setDigitalOnly(!digitalOnly)}
          onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && (e.preventDefault(), setDigitalOnly(!digitalOnly))}
          className={`relative inline-flex h-4 w-7 shrink-0 rounded-full transition ${digitalOnly ? 'bg-accent' : 'bg-veil/20'}`}
        >
          <span className={`absolute top-0.5 size-3 rounded-full bg-white shadow transition-all ${digitalOnly ? 'left-3.5' : 'left-0.5'}`} />
        </span>
        <span onClick={() => setDigitalOnly(!digitalOnly)}>仅看数字版 {DIGITAL_COUNT} 曲</span>
      </label>
      <button
        onClick={() => setDrawerOpen(!drawerOpen)}
        aria-pressed={drawerOpen}
        className={`ml-auto inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition max-md:hidden ${drawerOpen ? 'border-accent bg-accent/10 text-accent' : 'border-veil/15 text-foam/75 hover:text-foam'}`}
      >
        <Orbit className="size-3.5" /> 意象星图
      </button>
    </div>
  )
}

// ———————— 横向展墙 ————————

function GalleryStrip() {
  const list = useGallerySongs()
  const activeId = useGentouActiveSongId()
  const focusSong = useGentouStore((s) => s.focusSong)
  const motifFocus = useGentouMotifFocus()
  const playingId = usePlayerStore((s) => (s.playing ? s.loadedSongId : null))
  const trackRef = useRef<HTMLDivElement>(null)

  // 筛选把当前展品筛掉时，聚焦到筛选结果的第一幅
  useEffect(() => {
    if (list.length && !list.some((s) => s.id === activeId)) focusSong(list[0].id)
  }, [list, activeId, focusSong])

  const index = list.findIndex((s) => s.id === activeId)
  const step = (d: number) => {
    const next = list[Math.max(0, Math.min(list.length - 1, index + d))]
    if (next) focusSong(next.id)
  }
  const stepRef = useRef(step)
  stepRef.current = step

  // 键盘 ← / →：在输入框外切换展品
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (useGentouStore.getState().tourIndex !== null) return
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.getAttribute('role') === 'slider')) return
      if (e.key === 'ArrowLeft') stepRef.current(-1)
      else if (e.key === 'ArrowRight') stepRef.current(1)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // 当前展品滑到轨道中央
  useEffect(() => {
    const el = trackRef.current?.querySelector<HTMLElement>(`[data-song="${activeId}"]`)
    const track = trackRef.current
    if (!el || !track) return
    track.scrollTo({
      left: el.offsetLeft - track.clientWidth / 2 + el.clientWidth / 2,
      behavior: 'smooth',
    })
  }, [activeId, list])

  return (
    <section aria-label="展墙" className="relative mt-4 md:mt-6">
      <div
        ref={trackRef}
        className="relative flex snap-x snap-mandatory gap-5 overflow-x-auto px-[calc(50%-34vw)] pb-6 pt-5 [scrollbar-width:none] md:snap-none md:gap-8 md:px-[calc(50%-110px)] [&::-webkit-scrollbar]:hidden"
      >
        {list.map((s) => {
          const active = s.id === activeId
          const dim = !!motifFocus && !s.motifIds.includes(motifFocus)
          return (
            <button
              key={s.id}
              data-song={s.id}
              type="button"
              onClick={() => focusSong(s.id)}
              aria-current={active ? 'true' : undefined}
              aria-label={`No.${pad2(s.trackNumber)} ${s.titleJa}`}
              className={`group w-[68vw] shrink-0 snap-center text-left transition duration-500 md:w-[220px] ${active ? 'scale-[1.06]' : 'scale-95 hover:scale-[0.98]'} ${dim ? 'opacity-25' : active ? '' : 'opacity-80 hover:opacity-100'}`}
            >
              <LanternPlate song={s} size="sm" active={active} isPlaying={playingId === s.id} />
              <p className="mt-3 flex items-baseline gap-2 px-0.5">
                <span className="font-mono text-[10px] text-mist">{pad2(s.trackNumber)}</span>
                <span lang="ja" className={`truncate font-serif text-sm ${active ? 'text-foam' : 'text-foam/75'}`}>
                  {s.titleJa}
                </span>
              </p>
            </button>
          )
        })}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 right-0 flex items-center justify-between max-md:hidden">
        <StepButton dir={-1} disabled={index <= 0} onClick={() => step(-1)} />
        <StepButton dir={1} disabled={index >= list.length - 1} onClick={() => step(1)} />
      </div>
      <p className="text-center text-[11px] text-mist max-md:hidden">
        {index + 1} / {list.length} · 键盘 ← → 切换展品
      </p>
    </section>
  )
}

function StepButton({ dir, disabled, onClick }: { dir: 1 | -1; disabled: boolean; onClick: () => void }) {
  const Icon = dir < 0 ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir < 0 ? '上一幅' : '下一幅'}
      className="pointer-events-auto grid size-10 place-items-center rounded-full border border-veil/12 bg-deep/80 text-foam shadow-sm backdrop-blur transition hover:border-accent hover:text-accent disabled:opacity-30"
    >
      <Icon className="size-5" />
    </button>
  )
}

// ———————— 聚焦展品 ————————

function FocusExhibit() {
  const activeId = useGentouActiveSongId()
  const song = gentouSongById.get(activeId)!
  // 状态放在展品 key 之外：暗室里切换画幅时左栏会重挂载，弹层不能随之关闭
  const [lightsOut, setLightsOut] = useState(false)
  return (
    <>
      <LightsOutModal open={lightsOut} onClose={() => setLightsOut(false)} />
      <AnimatePresence mode="wait" initial={false}>
        <motion.section
          key={song.id}
          aria-label="聚焦展品"
          className="mt-6 grid gap-8 border-t border-veil/10 pt-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <ExhibitLeft song={song} onLightsOut={() => setLightsOut(true)} />
          <ExhibitRight song={song} />
        </motion.section>
      </AnimatePresence>
    </>
  )
}

function ExhibitLeft({ song, onLightsOut }: { song: GentouSong; onLightsOut: () => void }) {
  const playing = useGentouPlaying(song.id)
  const toggle = usePlayerStore((s) => s.toggle)
  const selectedMotifId = useGentouStore((s) => s.selectedMotifId)
  const selectMotif = useGentouStore((s) => s.selectMotif)
  return (
    <div className="md:sticky md:top-4 md:self-start">
      <figure className="m-0">
        {/* 手机端展墙上的当前画作已足够大，这里只保留展签 */}
        <LanternPlate song={song} size="lg" active isPlaying={playing} className="max-md:hidden" />
        <PlateLabel song={song} />
      </figure>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => (playing ? void toggle() : playGentouSong(song.id))}
          className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm text-on-accent shadow-sm transition hover:brightness-110"
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          {playing ? '暂停投映' : '播放这幅画'}
        </button>
        <button
          type="button"
          onClick={onLightsOut}
          title="熄灯，只留这一幅画"
          className="inline-flex items-center gap-1.5 rounded-full border border-veil/15 px-3 py-2 text-xs text-foam/75 transition hover:border-foam/40 hover:text-foam"
        >
          <MoonStar className="size-3.5" />
          熄灯赏画
        </button>
        <span className="text-xs text-mist">
          第 {GENTOU_CHAPTER_LABEL[song.chapter].no} 章 · <span lang="ja">{GENTOU_CHAPTER_LABEL[song.chapter].ja}</span>
        </span>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-foam/85">{song.storySummaryZh}</p>
      <div className="mt-4 flex flex-wrap gap-1.5" aria-label="意象">
        {song.motifIds.map((id) => {
          const m = gentouMotifById.get(id)
          if (!m) return null
          const on = selectedMotifId === id
          return (
            <button
              key={id}
              onClick={() => selectMotif(id)}
              aria-pressed={on}
              title={gentouSharedMotifParts.has(id) ? `跨篇章共通意象 · 亦见于 ${gentouSharedMotifParts.get(id)!.join(' / ')}` : '点击在展墙上高亮相关画作'}
              className={`relative rounded-full border px-2.5 py-0.5 text-xs transition ${on ? 'border-accent bg-accent text-on-accent' : 'border-veil/15 text-foam/80 hover:border-accent/60'}`}
            >
              {m.labelZh}
              {gentouSharedMotifParts.has(id) && <span className="absolute -right-0.5 -top-0.5 size-1.5 rounded-full bg-accent" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function ExhibitRight({ song }: { song: GentouSong }) {
  const works = gentouLiteraryWorksBySong(song.id)
  const inters = gentouIntertextsBySong(song.id)
  return (
    <div className="space-y-6">
      <ArtworkCard songId={song.id} />
      {works.length ? works.map((w) => <LiteraryCard key={w.id} work={w} />) : <ChapterContext song={song} />}
      {inters.length > 0 && (
        <div>
          <h3 className="mb-3 text-[11px] uppercase tracking-[0.3em] text-mist">Intertext · 互文考据</h3>
          <div className="space-y-4">
            {inters.map((i) => (
              <IntertextNote key={i.id} inter={i} currentId={song.id} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

const ERA_REGION = { japan: '日本文学', world: '世界文学' } as const

/** 典雅书页卡：原著信息 + n-buna 的转译 */
export function LiteraryCard({ work, compact = false }: { work: LiteraryWork; compact?: boolean }) {
  return (
    <article className="relative overflow-hidden border border-veil/10 bg-parchment/70 p-5 shadow-[0_18px_36px_-28px_rgb(0_0_0/0.45)] [[data-theme=dark]_&]:bg-deep/80 md:p-6">
      <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-accent/60" />
      <p className="flex flex-wrap items-center gap-2 text-[11px] tracking-wider text-mist">
        <BookOpen className="size-3.5 text-accent" />
        {ERA_REGION[work.region]} · {work.era}
      </p>
      <h3 className="mt-2 font-serif text-lg leading-snug text-foam">
        {work.workTitleZh}
        <span className="ml-2 font-display text-sm italic text-mist">{work.workTitleOriginal}</span>
      </h3>
      <p className="mt-0.5 text-xs text-mist">
        {work.authorZh}
        {work.authorOriginal !== work.authorZh && <span className="ml-1.5">{work.authorOriginal}</span>}
      </p>
      <blockquote className="mt-4 border-l border-accent/50 pl-3 font-serif text-sm leading-relaxed text-foam/85">「{work.originalQuoteZh}」</blockquote>
      {!compact && <p className="mt-4 text-[13px] leading-relaxed text-foam/75">{work.synopsisZh}</p>}
      <div className="mt-4 rounded-sm bg-accent/[0.07] p-3">
        <p className="text-[10px] tracking-[0.25em] text-accent">n-buna 的转译</p>
        <p className="mt-1 text-[13px] leading-relaxed text-foam/85">{work.nbunaReframingZh}</p>
      </div>
    </article>
  )
}

/** 无原著曲目：画集章节语境 + 关联曲目 */
function ChapterContext({ song }: { song: GentouSong }) {
  const focusSong = useGentouStore((s) => s.focusSong)
  const c = GENTOU_CHAPTER_LABEL[song.chapter]
  return (
    <article className="border border-dashed border-veil/15 p-5 md:p-6">
      <p className="text-[11px] tracking-[0.25em] text-mist">画集语境</p>
      <h3 className="mt-2 font-serif text-lg text-foam">
        第 {c.no} 章 · <span lang="ja">{c.ja}</span>
      </h3>
      <p className="mt-2 text-[13px] leading-relaxed text-foam/75">
        这幅画没有对应的文学原著，它属于画集自身的光影叙事：在第 {c.no} 章「
        <span lang="ja">{c.ja}</span>」的画框序列中，与下列展品彼此呼应。
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {song.relatedSongIds.map((id) => {
          const r = gentouSongById.get(id)
          return r ? <SongChip key={id} song={r} onClick={() => focusSong(id)} /> : null
        })}
      </div>
    </article>
  )
}

function SongChip({ song, onClick }: { song: GentouSong; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-full border border-veil/15 py-0.5 pl-1 pr-2.5 text-xs text-foam/85 transition hover:border-accent/60"
    >
      <span className="flex h-3 w-5 overflow-hidden rounded-full">
        {song.palette.map((p) => (
          <span key={p} className="flex-1" style={{ background: p }} />
        ))}
      </span>
      <span lang="ja" className="font-serif">
        {song.titleJa}
      </span>
    </button>
  )
}

const TYPE_LABEL: Record<string, string> = {
  literature: '文学原型',
  both: '曲目互文 × 文学原型',
  song_echo: '曲目互文',
  classical_homage: '古典致敬',
}

function IntertextNote({ inter, currentId }: { inter: Intertextuality; currentId: string }) {
  const focusSong = useGentouStore((s) => s.focusSong)
  return (
    <article className="border-t border-veil/10 pt-4">
      <p className="flex flex-wrap items-center gap-2 text-[10px] tracking-wider text-mist">
        <span className="rounded bg-veil/[0.06] px-1.5 py-px">{TYPE_LABEL[inter.type] ?? inter.type}</span>
        {inter.arc === 'cross-arc' && <SharedMotifBadge parts={['跨篇章']} />}
      </p>
      <h4 className="mt-1.5 font-serif text-[15px] leading-snug text-foam">{inter.titleZh}</h4>
      <ul className="mt-2.5 space-y-1.5">
        {inter.references.map((r) => {
          const s = allSongById.get(r.songId)
          if (!s) return null
          const own = gentouSongById.get(r.songId)
          const arc = arcById.get(s.arc)
          return (
            <li key={r.songId} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs">
              {own ? (
                <button
                  onClick={() => focusSong(own.id)}
                  disabled={own.id === currentId}
                  className="font-serif text-foam underline decoration-accent/40 underline-offset-4 transition hover:text-accent disabled:no-underline"
                  lang="ja"
                >
                  {s.titleJa}
                </button>
              ) : (
                <button
                  onClick={() => jumpToSong(s.id)}
                  className="font-serif text-foam underline decoration-dotted underline-offset-4 hover:text-accent"
                  lang="ja"
                  title={`前往 ${arc?.titleZh ?? s.arc}`}
                >
                  {s.titleJa}
                  <span className="ml-1 font-sans text-[10px] text-mist">Part {arc?.partNumber}</span>
                </button>
              )}
              {s.isInstrumental && <InstrumentalMark />}
              {own && !s.isInstrumental && <ReleaseBadge song={own} className="scale-90" />}
              <ReferencePlay songId={s.id} timestampSec={r.timestampSec} className="ml-auto self-center" />
              {r.lyricJa ? (
                <span lang="ja" className="w-full font-serif text-foam/80">
                  「{r.lyricJa}」<span className="ml-1 font-sans text-mist">{r.lyricZh}</span>
                </span>
              ) : (
                r.lyricZh && <span className="w-full italic text-mist/90">{r.lyricZh}</span>
              )}
            </li>
          )
        })}
      </ul>
      {inter.literature && <p className="mt-2.5 text-xs leading-relaxed text-foam/70">{inter.literature.connectionZh}</p>}
      <p className="mt-2 text-[13px] leading-relaxed text-foam/85">{inter.analysisZh}</p>
    </article>
  )
}

// ———————— 意象星图抽屉 ————————

function MotifDrawer() {
  const open = useGentouStore((s) => s.motifDrawerOpen)
  const setOpen = useGentouStore((s) => s.setMotifDrawerOpen)
  const top = useHeaderBottom(open)
  const bottom = useFooterClearance(open)
  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          aria-label="意象星图"
          style={{ top, bottom }}
          className="fixed right-0 z-20 flex w-[400px] flex-col border-l border-veil/10 bg-deep/90 backdrop-blur-xl max-md:hidden xl:w-[440px]"
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', stiffness: 260, damping: 32 }}
        >
          <div className="flex items-center justify-between border-b border-veil/10 px-4 py-3">
            <p className="font-serif text-sm text-foam">
              意象星图 <span className="ml-1 text-[11px] text-mist">20 个意象 · 25 幅画</span>
            </p>
            <button onClick={() => setOpen(false)} aria-label="收起意象星图" className="text-mist hover:text-foam">
              <X className="size-4" />
            </button>
          </div>
          <div className="relative min-h-0 flex-1">
            <GentouMotifGraph />
          </div>
          <GentouMotifInfo />
        </motion.aside>
      )}
    </AnimatePresence>
  )
}

/** 顶栏底边位置：抽屉紧贴顶栏下方（顶栏高度随断点变化） */
function useHeaderBottom(active: boolean) {
  const [bottom, setBottom] = useState(64)
  useEffect(() => {
    if (!active) return
    const header = document.querySelector('header')
    if (!header) return
    const update = () => setBottom(Math.max(0, header.getBoundingClientRect().bottom))
    update()
    const ro = new ResizeObserver(update)
    ro.observe(header)
    window.addEventListener('scroll', update, { passive: true })
    return () => {
      ro.disconnect()
      window.removeEventListener('scroll', update)
    }
  }, [active])
  return bottom
}
