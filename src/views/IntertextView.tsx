// 「文学の交点」：全部互文条目的索引 + 详情。可按类型 / 文学源流 / 意象筛选。
// 手机（< md）：横向滑动的筛选胶囊 + 单列卡片，点按卡片就地展开详情。
import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, ChevronDown, Mail } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Panel } from '../components/layout/Panel'
import { Chip } from '../components/ui/Chip'
import { IntertextBody } from '../components/letters/IntertextEcho'
import { PERSPECTIVE_COLOR } from '../components/map/geo'
import { intertextualities, letters, motifGraph, songById } from '../data'
import { useIsMobile } from '../hooks/useMediaQuery'
import { useArchiveStore } from '../store/useArchiveStore'
import { Pill, ScrollChips } from './mobile/shared'
import type { IntertextType, Intertextuality } from '../types'
import { alpha } from '../theme'

const TYPES: { id: IntertextType | 'all'; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'song_echo', label: '曲目互文' },
  { id: 'both', label: '曲目 × 文学' },
  { id: 'literature', label: '文学互文' },
]

const AUTHORS = [...new Set(intertextualities.map((i) => i.literature?.author).filter(Boolean) as string[])]

/** 三种筛选条件（桌面与手机共用） */
function useIntertextFilters() {
  const [type, setType] = useState<IntertextType | 'all'>('all')
  const [author, setAuthor] = useState<string | null>(null)
  const [motif, setMotif] = useState<string>('')
  const list = useMemo(
    () =>
      intertextualities.filter(
        (i) =>
          (type === 'all' || i.type === type) &&
          (!author || i.literature?.author === author) &&
          (!motif || i.motifIds.includes(motif)),
      ),
    [type, author, motif],
  )
  return { type, setType, author, setAuthor, motif, setMotif, list }
}

export function IntertextView() {
  return useIsMobile() ? <MobileIntertextView /> : <DesktopIntertextView />
}

function DesktopIntertextView() {
  const { type, setType, author, setAuthor, motif, setMotif, list } = useIntertextFilters()
  const activeIntertextId = useArchiveStore((s) => s.activeIntertextId)
  const selectIntertext = useArchiveStore((s) => s.selectIntertext)
  const current = list.find((i) => i.id === activeIntertextId) ?? list[0]

  return (
    <div className="grid gap-4 lg:h-full lg:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.3fr)] lg:gap-5">
      <Panel title={<>文学の交点 <span className="text-mist">· {list.length} / {intertextualities.length}</span></>} bodyClassName="flex flex-col" className="max-h-[80vh] lg:max-h-none lg:min-h-0">
        <div className="space-y-2.5 border-b border-veil/10 p-4">
          <div className="flex flex-wrap gap-1.5">
            {TYPES.map((t) => (
              <Chip key={t.id} on={type === t.id} onClick={() => setType(t.id)}>
                {t.label}
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <BookOpen className="size-3.5 text-amy" />
            {AUTHORS.map((a) => (
              <Chip key={a} on={author === a} onClick={() => setAuthor(author === a ? null : a)} tone="amy">
                {a}
              </Chip>
            ))}
          </div>
          <select
            value={motif}
            onChange={(e) => setMotif(e.target.value)}
            className="w-full rounded-lg border border-veil/10 bg-abyss/80 px-2.5 py-1.5 text-xs text-foam"
            aria-label="按意象筛选"
          >
            <option value="">全部意象</option>
            {motifGraph.nodes.map((m) => (
              <option key={m.id} value={m.id}>
                {m.labelJa}（{m.labelZh}）
              </option>
            ))}
          </select>
        </div>
        <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
          {list.map((i) => (
            <li key={i.id}>
              <IndexCard item={i} on={i.id === current?.id} onClick={() => selectIntertext(i.id)} />
            </li>
          ))}
          {!list.length && <li className="p-4 text-center text-sm text-mist">没有符合条件的条目</li>}
        </ul>
      </Panel>

      <Panel title="互文详情" subtitle="Intertextuality" bodyClassName="p-0" className="lg:min-h-0">
        <div className="@container h-full overflow-y-auto p-4 sm:p-6">{current ? <Detail item={current} /> : null}</div>
      </Panel>
    </div>
  )
}

/* —————————————— 手机版 —————————————— */

function MobileIntertextView() {
  const { type, setType, author, setAuthor, motif, setMotif, list } = useIntertextFilters()
  const activeIntertextId = useArchiveStore((s) => s.activeIntertextId)
  const selectIntertext = useArchiveStore((s) => s.selectIntertext)
  // 展开的卡片：沿用全局当前互文（从书信页跳来时直接展开）
  const open = list.some((i) => i.id === activeIntertextId) ? activeIntertextId : null

  return (
    <div>
      <h2 className="font-serif text-lg text-foam">
        文学の交点 <span className="text-sm text-mist">· {list.length} / {intertextualities.length}</span>
      </h2>
      <div className="mt-3 space-y-2">
        <ScrollChips>
          {TYPES.map((t) => (
            <Pill key={t.id} on={type === t.id} onClick={() => setType(t.id)}>
              {t.label}
            </Pill>
          ))}
        </ScrollChips>
        <ScrollChips>
          {AUTHORS.map((a) => (
            <Pill key={a} on={author === a} onClick={() => setAuthor(author === a ? null : a)} tone="amy">
              📖 {a}
            </Pill>
          ))}
        </ScrollChips>
        <ScrollChips>
          <Pill on={!motif} onClick={() => setMotif('')}>
            全部意象
          </Pill>
          {motifGraph.nodes.map((m) => (
            <Pill key={m.id} on={motif === m.id} onClick={() => setMotif(motif === m.id ? '' : m.id)}>
              # {m.labelJa}
            </Pill>
          ))}
        </ScrollChips>
      </div>

      <ul className="mt-4 space-y-3">
        {list.map((i) => (
          <MobileCard key={i.id} item={i} open={i.id === open} onToggle={() => selectIntertext(i.id === open ? null : i.id)} />
        ))}
        {!list.length && <li className="py-10 text-center text-sm text-mist">没有符合条件的条目</li>}
      </ul>
    </div>
  )
}

function MobileCard({ item, open, onToggle }: { item: Intertextuality; open: boolean; onToggle: () => void }) {
  const ref = useRef<HTMLLIElement>(null)
  // 展开时把卡片顶部带回视口（避开吸顶的顶栏）
  useEffect(() => {
    const el = ref.current
    if (open && el && el.getBoundingClientRect().top < 60) window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - 64, behavior: 'smooth' })
  }, [open])

  return (
    <li ref={ref} className={`glass-panel overflow-hidden transition ${open ? '!border-elma/50' : ''}`}>
      <button onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-2 p-4 text-left">
        <div className="min-w-0 flex-1">
          <p className="font-serif text-[15px] leading-snug text-foam">{item.titleZh}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1">
            {item.references.map((r) => {
              const s = songById.get(r.songId)!
              return (
                <span key={r.songId} lang="ja" className="inline-flex items-center gap-1 font-serif text-xs" style={{ color: PERSPECTIVE_COLOR[s.perspective] }}>
                  <span className="size-1.5 rounded-full" style={{ background: PERSPECTIVE_COLOR[s.perspective] }} />
                  {s.titleJa}
                </span>
              )
            })}
            {item.literature && <span className="text-xs text-amy/80">📖 {item.literature.author}</span>}
          </div>
        </div>
        <ChevronDown className={`mt-1 size-5 shrink-0 text-mist transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="@container border-t border-veil/10 px-4 pb-4 pt-3 [&>p:first-child]:hidden">
              <Detail item={item} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  )
}

function IndexCard({ item, on, onClick }: { item: Intertextuality; on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`w-full rounded-xl border p-3 text-left transition ${on ? 'border-elma/60 bg-elma/[0.07]' : 'border-veil/10 hover:border-veil/25 hover:bg-veil/[0.03]'}`}
    >
      <p className="font-serif text-[13px] leading-snug text-foam">{item.titleZh}</p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {item.references.map((r) => {
          const s = songById.get(r.songId)!
          return (
            <span key={r.songId} lang="ja" className="inline-flex items-center gap-1 font-serif text-[11px]" style={{ color: PERSPECTIVE_COLOR[s.perspective] }}>
              <span className="size-1.5 rounded-full" style={{ background: PERSPECTIVE_COLOR[s.perspective] }} />
              {s.titleJa}
            </span>
          )
        })}
        {item.literature && <span className="ml-auto text-[11px] text-amy/80">📖 {item.literature.author}</span>}
      </div>
    </button>
  )
}

function Detail({ item }: { item: Intertextuality }) {
  const selectLetter = useArchiveStore((s) => s.selectLetter)
  const setView = useArchiveStore((s) => s.setView)
  const songIds = new Set(item.references.map((r) => r.songId))
  const related = letters.filter((l) => l.relatedSongIds.some((id) => songIds.has(id)))

  return (
    <>
      <IntertextBody item={item} />
      {related.length > 0 && (
        <div className="mt-5">
          <p className="mb-2 text-xs text-mist">在书信中阅读这段互文</p>
          <div className="flex flex-wrap gap-2">
            {related.map((l) => (
              <button
                key={l.id}
                onClick={() => {
                  selectLetter(l.id)
                  setView('letters')
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition hover:bg-veil/5 max-md:h-9 max-md:px-3"
                style={{ borderColor: `${alpha(PERSPECTIVE_COLOR[l.author], 0.33)}`, color: PERSPECTIVE_COLOR[l.author] }}
              >
                <Mail className="size-3.5" />
                {l.author === 'amy' ? '艾米' : '艾尔玛'} · {l.dateLabel}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
