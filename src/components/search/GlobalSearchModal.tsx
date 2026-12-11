// 全馆检索（⌘K / Ctrl+K）：在六间展厅的曲目、文学、地标与意象之间即时检索，回车直达展厅中的对应位置。
// 曲目行另有内嵌播放键：不离开检索框即可试听。
import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, CornerDownLeft, Hash, LoaderCircle, MapPin, Music, Pause, Play, Search, X, type LucideIcon } from 'lucide-react'
import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { arcById } from '../../config/arcs'
import { useIsMobile } from '../../hooks/useMediaQuery'
import { useArchiveStore } from '../../store/useArchiveStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import { selectArcId, useRouteStore } from '../../store/useRouteStore'
import { useSearchStore } from '../../store/useSearchStore'
import { useTheme } from '../../theme'
import { jumpToIntertext, jumpToLiteraryWork, jumpToLocation, jumpToMotif, jumpToSong } from '../../utils/navigateToItem'
import { isMacLike, KIND_LABEL, KIND_ORDER, matchRanges, search, snippetOf, tokenize, type SearchEntry, type SearchKind } from './searchIndex'

type Filter = 'all' | SearchKind

const FILTERS: Filter[] = ['all', ...KIND_ORDER]
const FILTER_LABEL: Record<Filter, string> = { all: '全部', ...KIND_LABEL }
const KIND_ICON: Record<SearchKind, LucideIcon> = { song: Music, literature: BookOpen, location: MapPin, motif: Hash }

/** 空查询时的策展推荐 */
const SUGGESTIONS = ['宮沢賢治', 'ストックホルム', '爆弾魔', 'ヒッチコック', '靴の花火', '夏', '月', '花']

/** 「全部」模式下每类最多展示的条数（其余通过「查看全部」切换到该分类） */
const PER_KIND_IN_ALL = 6
const MAX_RESULTS = 120

export function GlobalSearchModal() {
  const open = useSearchStore((s) => s.open)
  return <AnimatePresence>{open && <SearchDialog key="global-search" />}</AnimatePresence>
}

function SearchDialog() {
  const query = useSearchStore((s) => s.query)
  const setQuery = useSearchStore((s) => s.setQuery)
  const closeSearch = useSearchStore((s) => s.closeSearch)
  const currentArcId = useRouteStore(selectArcId)
  const isMobile = useIsMobile()
  const [filter, setFilter] = useState<Filter>('all')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const tokens = useMemo(() => tokenize(query), [query])
  const results = useMemo(() => search(tokens), [tokens])
  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: results.length, song: 0, literature: 0, location: 0, motif: 0 }
    for (const r of results) c[r.kind]++
    return c
  }, [results])

  /** 可见结果：「全部」按类分组、每类截断；单一分类直接列出 */
  const groups = useMemo(() => {
    if (filter !== 'all') return [{ kind: filter, items: results.filter((r) => r.kind === filter).slice(0, MAX_RESULTS), more: 0 }]
    return KIND_ORDER.map((kind) => {
      const all = results.filter((r) => r.kind === kind)
      return { kind, items: all.slice(0, PER_KIND_IN_ALL), more: Math.max(0, all.length - PER_KIND_IN_ALL) }
    }).filter((g) => g.items.length)
  }, [results, filter])
  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups])

  // 查询 / 分类变化：回到第一条
  useEffect(() => setActive(0), [tokens, filter])

  // 打开即聚焦输入框并全选上次的查询；关闭后把焦点还给打开前的元素
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    const raf = requestAnimationFrame(() => {
      inputRef.current?.focus()
      inputRef.current?.select()
    })
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      cancelAnimationFrame(raf)
      document.body.style.overflow = overflow
      if (prev && document.contains(prev)) prev.focus({ preventScroll: true })
    }
  }, [])

  // 键盘移动时让当前条目保持可见
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const go = (e: SearchEntry, arcId?: string) => {
    closeSearch()
    if (e.kind === 'song' && e.songId) return jumpToSong(e.songId)
    if (e.kind === 'location' && e.locationId) return jumpToLocation(e.locationId)
    if (e.kind === 'motif' && e.motifId) {
      const target = arcId ?? (currentArcId && e.arcIds.includes(currentArcId) ? currentArcId : e.arcIds[0])
      return jumpToMotif(target, e.motifId)
    }
    if (e.kind === 'literature') {
      if (e.literaryWorkId) return jumpToLiteraryWork(e.literaryWorkId)
      const targets = e.intertextTargets ?? []
      const t = targets.find((x) => x.arcId === arcId) ?? targets.find((x) => x.arcId === currentArcId) ?? targets[0]
      if (t) jumpToIntertext(t.arcId, t.intertextId, { literaryWorkId: t.literaryWorkId, songIds: t.songIds })
    }
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      closeSearch()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (flat.length) setActive((i) => (i + 1) % flat.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (flat.length) setActive((i) => (i - 1 + flat.length) % flat.length)
    } else if (e.key === 'Enter' && e.target === inputRef.current) {
      const hit = flat[active]
      if (hit) {
        e.preventDefault()
        go(hit)
      }
    }
  }

  const mac = isMacLike()
  let index = -1

  return (
    <div className="fixed inset-0 z-[60]" onKeyDown={onKeyDown}>
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={closeSearch}
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="全馆检索"
        initial={isMobile ? { opacity: 0, y: -12 } : { opacity: 0, y: -10, scale: 0.985 }}
        animate={isMobile ? { opacity: 1, y: 0 } : { opacity: 1, y: 0, scale: 1 }}
        exit={isMobile ? { opacity: 0, y: -12 } : { opacity: 0, y: -10, scale: 0.985 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="glass-panel absolute left-1/2 top-[max(10vh,4.5rem)] flex max-h-[min(72vh,720px)] w-[min(680px,calc(100vw-2rem))] -translate-x-1/2 flex-col overflow-hidden !bg-abyss/92 max-md:inset-x-2 max-md:top-[calc(env(safe-area-inset-top)+0.5rem)] max-md:max-h-[calc(100dvh-env(safe-area-inset-top)-1rem)] max-md:w-auto max-md:translate-x-0"
      >
        {/* 输入区 */}
        <div className="flex items-center gap-3 border-b border-veil/10 px-4 py-3 max-md:px-3">
          <Search className="size-[18px] shrink-0 text-accent" aria-hidden />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="检索曲名、作家、地名、意象……"
            aria-label="全馆检索"
            role="combobox"
            aria-expanded={flat.length > 0}
            aria-controls="global-search-results"
            aria-activedescendant={flat[active] ? `search-opt-${active}` : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="go"
            className="min-w-0 flex-1 bg-transparent font-serif text-[17px] text-foam outline-none placeholder:font-sans placeholder:text-[15px] placeholder:text-mist/70 [&::-webkit-search-cancel-button]:hidden max-md:text-base"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                inputRef.current?.focus()
              }}
              className="grid size-7 place-items-center rounded-md text-mist transition hover:bg-veil/10 hover:text-foam" aria-label="清空检索">
              <X className="size-4" />
            </button>
          )}
          <kbd className="hidden shrink-0 rounded border border-veil/15 px-1.5 py-0.5 font-mono text-[10px] text-mist md:inline">Esc</kbd>
          <button type="button" onClick={closeSearch} className="shrink-0 rounded-md px-1.5 py-1 text-sm text-mist transition hover:text-foam md:hidden">
            取消
          </button>
        </div>

        {/* 分类筛选 */}
        <div role="tablist" aria-label="检索分类" className="flex gap-1.5 overflow-x-auto border-b border-veil/[0.07] px-4 py-2 [scrollbar-width:none] max-md:px-3">
          {FILTERS.map((x) => {
            const on = x === filter
            return (
              <button
                key={x}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => {
                  setFilter(x)
                  inputRef.current?.focus()
                }}
                className={`shrink-0 rounded-full border px-3 py-1 text-xs transition ${
                  on ? 'border-accent/60 bg-accent/10 text-accent' : 'border-veil/10 text-foam/70 hover:border-veil/25 hover:text-foam'
                }`}
              >
                {FILTER_LABEL[x]}
                {tokens.length > 0 && <span className="ml-1 font-mono text-[10px] opacity-70">{counts[x]}</span>}
              </button>
            )
          })}
        </div>

        {/* 结果 */}
        <div ref={listRef} id="global-search-results" role="listbox" aria-label="检索结果" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2">
          {!tokens.length ? (
            <EmptyState
              onPick={(q) => {
                setQuery(q)
                inputRef.current?.focus()
              }}
            />
          ) : !flat.length ? (
            <p className="px-4 py-10 text-center text-sm text-mist">
              没有找到与「<span className="text-foam">{query.trim()}</span>」相关的{filter === 'all' ? '展品' : FILTER_LABEL[filter]}。
              <span className="mt-1 block text-xs">试试日文原题、中文译名或作者名。</span>
            </p>
          ) : (
            groups.map((g) => (
              <section key={g.kind} aria-label={KIND_LABEL[g.kind]} className="mb-1.5 last:mb-0">
                {filter === 'all' && (
                  <p className="flex items-center justify-between px-3 pb-1 pt-2 text-[10px] tracking-[0.25em] text-mist">
                    <span>
                      {KIND_LABEL[g.kind]} · {counts[g.kind]}
                    </span>
                    {g.more > 0 && (
                      <button type="button" onClick={() => setFilter(g.kind)} className="tracking-normal text-mist transition hover:text-accent">
                        查看全部 {counts[g.kind]} 条 →
                      </button>
                    )}
                  </p>
                )}
                {g.items.map((e) => {
                  index++
                  const i = index
                  return (
                    <ResultRow
                      key={e.key}
                      entry={e}
                      index={i}
                      active={i === active}
                      tokens={tokens}
                      onHover={() => setActive(i)}
                      onGo={(arcId) => go(e, arcId)}
                    />
                  )
                })}
              </section>
            ))
          )}
        </div>

        {/* 键盘提示（桌面） */}
        <footer className="flex items-center gap-4 border-t border-veil/[0.07] px-4 py-2 text-[11px] text-mist max-md:hidden">
          <span className="flex items-center gap-1">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> 选择
          </span>
          <span className="flex items-center gap-1">
            <Kbd>
              <CornerDownLeft className="size-3" />
            </Kbd>
            前往展厅
          </span>
          <span className="flex items-center gap-1">
            <Kbd>Esc</Kbd> 关闭
          </span>
          <span className="ml-auto flex items-center gap-1">
            <Kbd>{mac ? '⌘' : 'Ctrl'}</Kbd>
            <Kbd>K</Kbd> 随时唤起
          </span>
        </footer>
      </motion.div>
    </div>
  )
}

function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="inline-flex min-w-5 items-center justify-center rounded border border-veil/15 bg-veil/[0.04] px-1 py-px font-mono text-[10px] text-foam/80">{children}</kbd>
}

function EmptyState({ onPick }: { onPick: (q: string) => void }) {
  return (
    <div className="px-3 py-4">
      <p className="text-[10px] tracking-[0.25em] text-mist">策展推荐 · TRY</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            lang="ja"
            onClick={() => onPick(s)}
            className="rounded-full border border-veil/12 bg-veil/[0.03] px-3 py-1 font-serif text-sm text-foam/85 transition hover:border-accent/50 hover:text-accent"
          >
            {s}
          </button>
        ))}
      </div>
      <p className="mt-5 text-xs leading-relaxed text-mist">
        六间展厅的全部曲目、文学原典、瑞典巡礼地标与意象，都可以用日文原题、中文译名或作者名检索。曲目右侧的播放键可直接试听，不必离开这里。
      </p>
    </div>
  )
}

/** 高亮命中片段 */
function Hl({ text, tokens }: { text: string; tokens: string[] }) {
  const ranges = matchRanges(text, tokens)
  if (!ranges.length) return <>{text}</>
  const parts: ReactNode[] = []
  let last = 0
  ranges.forEach(([s, e], k) => {
    if (s > last) parts.push(<Fragment key={`t${k}`}>{text.slice(last, s)}</Fragment>)
    parts.push(
      <mark key={`m${k}`} className="search-hit">
        {text.slice(s, e)}
      </mark>,
    )
    last = e
  })
  if (last < text.length) parts.push(<Fragment key="tail">{text.slice(last)}</Fragment>)
  return <>{parts}</>
}

function ArcBadge({ arcId, onClick }: { arcId: string; onClick?: () => void }) {
  const theme = useTheme()
  const arc = arcById.get(arcId)
  if (!arc) return null
  const color = theme === 'light' ? arc.accentColorLight : arc.accentColorDark
  const cls = 'inline-flex shrink-0 items-center rounded-sm px-1.5 py-px font-mono text-[10px] tracking-wider'
  const style = { color, background: `color-mix(in oklab, ${color} 12%, transparent)` }
  if (onClick)
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onClick()
        }}
        title={`前往 Part ${arc.partNumber} · ${arc.titleZh}`}
        className={`${cls} transition hover:brightness-110 hover:ring-1 hover:ring-current`}
        style={style}
      >
        P{arc.partNumber}
      </button>
    )
  return (
    <span className={cls} style={style} title={`Part ${arc.partNumber} · ${arc.titleZh}`}>
      P{arc.partNumber}
    </span>
  )
}

function ResultRow({
  entry: e,
  index,
  active,
  tokens,
  onHover,
  onGo,
}: {
  entry: SearchEntry
  index: number
  active: boolean
  tokens: string[]
  onHover: () => void
  onGo: (arcId?: string) => void
}) {
  const Icon = KIND_ICON[e.kind]
  const arc = arcById.get(e.arcIds[0])
  // 标题 / 副题 / 附注都没命中时，展示长文本中的命中片段
  const inHead = [e.title, e.subtitle, e.meta].some((t) => t && matchRanges(t, tokens).length)
  const snippet = inHead ? null : snippetOf(e.body, tokens)
  const multiArc = e.arcIds.length > 1

  return (
    <div
      id={`search-opt-${index}`}
      data-index={index}
      role="option"
      aria-selected={active}
      onMouseMove={active ? undefined : onHover}
      onClick={() => onGo()}
      className={`group flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 transition-colors ${active ? 'bg-veil/[0.07]' : 'hover:bg-veil/[0.04]'}`}
    >
      <span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border ${active ? 'border-accent/40 text-accent' : 'border-veil/10 text-mist'}`}>
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 items-baseline gap-2">
          <span lang={e.titleLang} className="truncate font-serif text-[15px] text-foam">
            <Hl text={e.title} tokens={tokens} />
          </span>
          {e.subtitle && (
            <span lang={e.subtitleLang} className="min-w-0 truncate text-xs text-mist">
              <Hl text={e.subtitle} tokens={tokens} />
            </span>
          )}
        </p>
        <p className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-mist">
          {multiArc ? (
            e.arcIds.map((id) => <ArcBadge key={id} arcId={id} onClick={() => onGo(id)} />)
          ) : (
            <ArcBadge arcId={e.arcIds[0]} />
          )}
          {!multiArc && arc && <span className="shrink-0">{arc.titleZh}</span>}
          {e.meta && (
            <>
              <span aria-hidden className="text-mist/50">·</span>
              <span lang={e.kind === 'song' ? 'ja' : undefined} className="min-w-0 truncate">
                <Hl text={e.meta} tokens={tokens} />
              </span>
            </>
          )}
        </p>
        {snippet && (
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-foam/65">
            <Hl text={snippet} tokens={tokens} />
          </p>
        )}
      </div>
      {e.songId ? (
        <RowPlay songId={e.songId} title={e.title} />
      ) : (
        <CornerDownLeft className={`mt-2 size-3.5 shrink-0 text-mist transition ${active ? 'opacity-100' : 'opacity-0'}`} aria-hidden />
      )}
    </div>
  )
}

/** 曲目行的内嵌播放键：播放 / 暂停，不关闭检索框 */
function RowPlay({ songId, title }: { songId: string; title: string }) {
  const isPlaying = usePlayerStore((s) => s.playing && s.loadedSongId === songId)
  const isLoading = usePlayerStore((s) => s.loading && s.loadedSongId === songId)
  const label = isPlaying ? `暂停《${title}》` : `试听《${title}》`
  return (
    <button
      type="button"
      onClick={(ev) => {
        ev.stopPropagation()
        const { loadedSongId, toggle, playSongAt } = usePlayerStore.getState()
        if (loadedSongId === songId) {
          void toggle()
          return
        }
        void playSongAt(songId)
        // 同步「当前曲目」：暂停后在胶囊 / 迷你播放条上继续的仍是这一首
        useArchiveStore.setState({ activeSongId: songId })
      }}
      aria-label={label}
      title={label}
      className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border transition ${
        isPlaying ? 'border-transparent bg-accent text-on-accent' : 'border-veil/15 text-foam/75 hover:border-accent/60 hover:text-accent'
      }`}
    >
      {isLoading ? (
        <LoaderCircle className="size-3.5 animate-spin" />
      ) : isPlaying ? (
        <Pause className="size-3.5 fill-current" />
      ) : (
        <Play className="size-3.5 translate-x-px fill-current" />
      )}
    </button>
  )
}
