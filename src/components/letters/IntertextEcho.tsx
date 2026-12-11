// 互文共鸣：当前书信/曲目相关的互文条目。references 多对多（2~N 首），literature 可为 null。
import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, Music, ScrollText } from 'lucide-react'
import { useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { intertextualities, letterById, motifById, songById } from '../../data'
import { selectActiveMotifIds, selectFocusedMotifId, useArchiveStore } from '../../store/useArchiveStore'
import type { Intertextuality, IntertextType, SongReference } from '../../types'
import { PERSPECTIVE_COLOR } from '../map/geo'
import { ReferencePlay } from '../player/ReferencePlay'
import { alpha } from '../../theme'

const TYPE_LABEL: Record<IntertextType, string> = { song_echo: '曲目互文', literature: '文学互文', both: '曲目 × 文学', classical_homage: '古典乐致敬', tie_in: '影视联动', tribute: '致敬翻唱', cross_arc: '跨篇章谱系' }

/** 候选互文：引用当前曲目者优先，其次引用当前书信任一曲目者 */
function useCandidates() {
  const activeLetterId = useArchiveStore((s) => s.activeLetterId)
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  return useMemo(() => {
    const songs = new Set(letterById.get(activeLetterId)?.relatedSongIds ?? [])
    if (activeSongId) songs.add(activeSongId)
    const refs = (i: Intertextuality, id: string | null) => !!id && i.references.some((r) => r.songId === id)
    return intertextualities
      .filter((i) => i.references.some((r) => songs.has(r.songId)))
      .sort((a, b) => Number(refs(b, activeSongId)) - Number(refs(a, activeSongId)))
  }, [activeLetterId, activeSongId])
}

export function IntertextEcho() {
  const candidates = useCandidates()
  const activeIntertextId = useArchiveStore((s) => s.activeIntertextId)
  const selectIntertext = useArchiveStore((s) => s.selectIntertext)
  const current = candidates.find((c) => c.id === activeIntertextId) ?? candidates[0]

  return (
    <section className="mt-6">
      <h3 className="mb-2.5 flex items-center gap-2 text-[15px] font-medium text-foam">
        Intertextual Echo <span className="font-serif text-foam/80">(互文の共鳴)</span>
        {candidates.length > 0 && <span className="ml-auto text-xs font-normal text-mist">{candidates.length} 条相关</span>}
      </h3>

      {candidates.length > 1 && (
        <div className="-mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {candidates.map((c, i) => (
            <button
              key={c.id}
              onClick={() => selectIntertext(c.id)}
              title={c.titleZh}
              className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] transition ${
                c.id === current?.id ? 'border-elma/60 bg-elma/10 text-elma' : 'border-veil/10 text-mist hover:text-foam'
              }`}
            >
              {String(i + 1).padStart(2, '0')} · {TYPE_LABEL[c.type]}
            </button>
          ))}
        </div>
      )}

      <AnimatePresence mode="wait" initial={false}>
        {current ? (
          <motion.div key={current.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            <IntertextBody item={current} />
          </motion.div>
        ) : (
          <p className="rounded-xl border border-dashed border-veil/10 p-4 text-sm text-mist">这一篇暂无收录的互文条目。</p>
        )}
      </AnimatePresence>
    </section>
  )
}

/** 互文正文（共鸣卡 + 溯源块），Phase 4「文学の交点」视图复用 */
export function IntertextBody({ item }: { item: Intertextuality }) {
  // 容器查询：按所在栏宽度（而非视口）决定分列
  const cols = item.references.length >= 3 ? '@sm:grid-cols-2 @xl:grid-cols-3' : '@sm:grid-cols-2'
  return (
    <>
      <p className="mb-2.5 font-serif text-sm leading-snug text-foam/90">{item.titleZh}</p>
      <div className={`grid gap-3 ${cols}`}>
        {item.references.map((r) => (
          <ReferenceCard key={r.songId} reference={r} />
        ))}
      </div>
      {/* 连接线：共鸣卡 → 溯源块 */}
      <svg viewBox="0 0 100 24" preserveAspectRatio="none" className="mx-auto block h-6 w-1/2" aria-hidden>
        <path d="M 75 0 C 75 14, 25 10, 25 24" fill="none" style={{ stroke: 'var(--color-accent)' }} strokeOpacity=".6" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
        <circle cx="75" cy="2" r="2.2" style={{ fill: 'var(--color-accent)' }} />
        <circle cx="25" cy="22" r="2.2" style={{ fill: 'var(--color-accent)' }} />
      </svg>
      <SourceBlock item={item} />
    </>
  )
}

function ReferenceCard({ reference }: { reference: SongReference }) {
  const song = songById.get(reference.songId)!
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  const selectSong = useArchiveStore((s) => s.selectSong)
  const c = PERSPECTIVE_COLOR[song.perspective]
  const on = song.id === activeSongId
  const ts = reference.timestampSec
  const instrumental = ts === null && reference.lyricJa.startsWith('（')

  // 卡片内嵌播放按钮，外层不能再是 <button>：改用 role="button"，键盘 Enter / Space 同样可选中
  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={on}
      onClick={() => selectSong(song.id)}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return
        e.preventDefault()
        selectSong(song.id)
      }}
      className="group cursor-pointer rounded-xl border bg-veil/[0.03] p-3.5 text-left transition hover:bg-veil/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-elma"
      style={{ borderColor: on ? `${alpha(c, 0.67)}` : alpha('var(--color-veil)', 0.1), boxShadow: on ? `0 0 22px -8px ${c}` : undefined }}
    >
      <p className="flex items-center gap-1.5 text-xs text-mist">
        <Music className="size-3.5" style={{ color: c }} />
        {song.perspective === 'amy' ? "Amy's song" : "Elma's song"}
        <ReferencePlay songId={song.id} timestampSec={ts} color={c} className="ml-auto" />
      </p>
      <p lang="ja" className="mt-1 font-serif text-base font-semibold text-foam">{song.titleJa}</p>
      <p className="mt-2 font-serif text-[13px] leading-relaxed">
        <mark lang="ja" className="rounded-sm px-1 py-0.5 font-serif text-foam" style={{ background: instrumental ? 'transparent' : `${alpha(c, 0.15)}` }}>
          {reference.lyricJa}
        </mark>
        {reference.lyricVerified === false && <UnverifiedTag />}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-mist">{reference.lyricZh}</p>
    </div>
  )
}

/** 歌词切片尚未对照官方歌词本校准 */
export function UnverifiedTag() {
  return (
    <span className="ml-1.5 inline-block rounded-sm border border-dashed border-mist/50 px-1 align-middle font-sans text-[10px] not-italic text-mist" title="该歌词切片尚未对照官方歌词本校准">
      待校对
    </span>
  )
}

function SourceBlock({ item }: { item: Intertextuality }) {
  const focused = useArchiveStore(selectFocusedMotifId)
  const activeMotifIds = useArchiveStore(useShallow(selectActiveMotifIds))
  const selectMotif = useArchiveStore((s) => s.selectMotif)
  const hoverMotif = useArchiveStore((s) => s.hoverMotif)
  const lit = item.literature

  return (
    <div className="rounded-xl border border-amy/25 bg-amy/[0.06] p-4">
      {lit ? (
        <>
          <p className="flex items-start gap-2 font-serif text-sm font-semibold text-foam">
            <BookOpen className="mt-0.5 size-4 shrink-0 text-amy" />
            <span>
              文学の源流：{lit.author}
              {lit.workTitle}
            </span>
          </p>
          {lit.originalQuote && (
            <blockquote className="mt-2 border-l-2 border-amy/50 pl-3 font-serif text-[13px] italic leading-relaxed text-foam/85">
              「{lit.originalQuote}」
            </blockquote>
          )}
          <p className="mt-2 text-xs leading-relaxed text-foam/75">{lit.connectionZh}</p>
        </>
      ) : (
        <p className="flex items-center gap-2 font-serif text-sm font-semibold text-foam">
          <ScrollText className="size-4 text-amy" /> 考据解析
        </p>
      )}
      <p className={`text-xs leading-[1.8] text-foam/70 ${lit ? 'mt-3 border-t border-veil/10 pt-3' : 'mt-2'}`}>{item.analysisZh}</p>
      <div lang="ja" className="mt-3 flex flex-wrap gap-1.5">
        {item.motifIds.map((id) => {
          const m = motifById.get(id)!
          const on = focused ? focused === id : activeMotifIds.includes(id)
          return (
            <button
              key={id}
              onClick={() => selectMotif(id)}
              onMouseEnter={() => hoverMotif(id)}
              onMouseLeave={() => hoverMotif(null)}
              className={`rounded-md border px-2 py-0.5 font-serif text-[11px] transition ${
                on ? 'border-amy/70 bg-amy/15 text-amy' : 'border-veil/15 text-foam/60 hover:text-foam'
              }`}
            >
              # {m.labelJa}
            </button>
          )
        })}
      </div>
    </div>
  )
}
