// 手机（< 768px）「磁带与档案」：不堆叠三栏。
// 顶部：横版迷你卡带翻面条 + 横向滑动意象胶囊条（隐藏 d3 星图）；
// 下方：📖 小说档案 / 📼 时代目录 分段切换（小说档案自带上下章翻页）。
import { AnimatePresence, motion } from 'framer-motion'
import { Pause, Play, X } from 'lucide-react'
import { useEffect } from 'react'
import { plagMotifGraph, plagMotifById, plagSongById, plagSongsByMotif, sharedMotifIds } from '../../data'
import { SIDE_COLOR } from '../../components/map/geo'
import { FlipButton } from '../../components/plagiarism/CassetteDeck'
import { EraAxis } from '../../components/plagiarism/EraAxis'
import { EvidenceList } from '../../components/plagiarism/EvidenceList'
import { SIDE_META } from '../../components/plagiarism/meta'
import { NovelReader } from '../../components/plagiarism/NovelReader'
import { SharedMotifBadge } from '../../components/plagiarism/PlagMotifPanel'
import { TypeBNote } from '../../components/plagiarism/TypeBNote'
import { playPlagSong, usePlagActiveSongId, usePlagiarismStore, usePlagTapeRolling, type PlagMobilePane } from '../../store/usePlagiarismStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import { alpha } from '../../theme'

export function MobileTape() {
  const pane = usePlagiarismStore((s) => s.mobilePane)
  const setPane = usePlagiarismStore((s) => s.setMobilePane)
  const chapterId = usePlagiarismStore((s) => s.activeChapterId)
  // 换章回到阅读卡顶部（贴在吸顶区下方）
  useEffect(() => {
    document.getElementById('plag-mobile-reader')?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [chapterId])

  return (
    <div className="-mx-4 -mt-4">
      {/* 吸顶：迷你卡带 + 意象胶囊 + 分段 */}
      <div className="sticky top-[calc(52px+env(safe-area-inset-top))] z-20 border-b border-veil/10 bg-abyss/85 px-3 pb-2 pt-2 backdrop-blur-xl">
        <MiniTapeStrip />
        <MotifCapsuleStrip />
        <div className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-veil/[0.05] p-1" role="tablist" aria-label="档案视图">
          {(
            [
              ['novel', '📖 小说档案'],
              ['era', '📼 时代目录'],
            ] as [PlagMobilePane, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={pane === id}
              onClick={() => setPane(id)}
              className={`h-9 rounded-lg font-serif text-sm transition ${pane === id ? 'bg-deep text-foam shadow-sm' : 'text-mist'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div id="plag-mobile-reader" className="scroll-mt-[220px] px-3 pt-3">
        <MotifDetail />
        {pane === 'novel' ? (
          <>
            <TypeBNote className="mb-3" />
            <NovelReader />
            <section className="mt-5" aria-label="盗作与互文证物">
              <h3 className="mb-2 px-1 font-serif text-[15px] text-foam/90">盗作与互文证物</h3>
              <EvidenceList />
            </section>
          </>
        ) : (
          <div className="glass-panel !rounded-xl px-2 py-3">
            <EraAxis onPicked={() => setPane('novel')} />
          </div>
        )}
      </div>
    </div>
  )
}

/** 横版迷你卡带：面号、当前曲目、两枚小卷轴（播放 Part 3 时转动）、播放与翻面 */
function MiniTapeStrip() {
  const side = usePlagiarismStore((s) => s.side)
  const flipSide = usePlagiarismStore((s) => s.flipSide)
  const songId = usePlagActiveSongId()
  const rolling = usePlagTapeRolling()
  const { loadedSongId, playing, toggle } = usePlayerStore()
  const song = songId ? plagSongById.get(songId) : undefined
  const c = SIDE_COLOR[side]
  const isPlaying = playing && loadedSongId === songId
  return (
    <div className="flex items-center gap-2">
      <motion.div
        key={side}
        initial={{ rotateY: 90, opacity: 0.4 }}
        animate={{ rotateY: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 [transform-style:preserve-3d]"
        style={{ background: 'var(--tape-shell)', boxShadow: `inset 0 0 0 1px var(--tape-shell-edge)` }}
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-full font-display text-sm font-bold" style={{ background: c, color: 'var(--tape-label)' }}>
          {side}
        </span>
        <span className="min-w-0 flex-1 rounded px-2 py-0.5" style={{ background: 'var(--tape-label)' }}>
          <span className="block text-[9px] tracking-[0.2em] text-[#3a302a]/70">
            SIDE {side} · <span lang="ja">{SIDE_META[side].ja}</span>
          </span>
          <span lang="ja" className="block truncate font-serif text-[13px] font-semibold text-[#23201e]">
            {song ? `${String(song.trackNumber).padStart(2, '0')}. ${song.titleJa}` : '—'}
          </span>
        </span>
        <svg viewBox="0 0 44 20" className="h-5 w-11 shrink-0" aria-hidden>
          <rect x="0" y="0" width="44" height="20" rx="10" fill="var(--tape-window)" />
          {[11, 33].map((cx) => (
            <g key={cx} className={`tape-reel ${rolling ? 'is-rolling' : ''}`}>
              <circle cx={cx} cy="10" r="6.5" fill="#ece4d6" />
              <circle cx={cx} cy="10" r="2.6" fill="var(--tape-window)" />
              <rect x={cx - 0.8} y="4" width="1.6" height="2.2" fill="var(--tape-window)" />
            </g>
          ))}
        </svg>
      </motion.div>
      <button
        onClick={() => song && (loadedSongId === song.id ? void toggle() : playPlagSong(song.id))}
        className="grid size-9 shrink-0 place-items-center rounded-full text-on-accent"
        style={{ background: c }}
        aria-label={isPlaying ? '暂停' : '播放当前曲目'}
      >
        {isPlaying ? <Pause className="size-4 fill-current" /> : <Play className="size-4 translate-x-px fill-current" />}
      </button>
      <FlipButton side={side} onFlip={() => flipSide()} small />
    </div>
  )
}

/** 横向滑动意象胶囊：当前曲目的意象排在前面，带金点的为跨篇章共通意象 */
function MotifCapsuleStrip() {
  const songId = usePlagActiveSongId()
  const selected = usePlagiarismStore((s) => s.selectedMotifId)
  const selectMotif = usePlagiarismStore((s) => s.selectMotif)
  const own = new Set((songId && plagSongById.get(songId)?.motifIds) || [])
  const nodes = [...plagMotifGraph.nodes].sort((a, b) => Number(own.has(b.id)) - Number(own.has(a.id)) || b.weight - a.weight)
  return (
    <div className="-mx-3 mt-2 flex gap-1.5 overflow-x-auto px-3 pb-0.5 [scrollbar-width:none]" aria-label="意象">
      {nodes.map((m) => {
        const on = m.id === selected
        const mine = own.has(m.id)
        return (
          <button
            key={m.id}
            onClick={() => selectMotif(m.id)}
            aria-pressed={on}
            lang="ja"
            className="relative shrink-0 rounded-full border px-2.5 py-1 font-serif text-xs transition"
            style={{
              borderColor: on || mine ? 'var(--color-accent)' : 'color-mix(in oklab, var(--color-veil) 12%, transparent)',
              color: on || mine ? 'var(--color-accent)' : 'var(--color-mist)',
              background: on ? alpha('var(--color-accent)', 0.14) : undefined,
            }}
          >
            {m.labelJa}
            {sharedMotifIds.has(m.id) && <span className="absolute -right-0.5 -top-0.5 size-1.5 rounded-full bg-accent" aria-label="跨篇章共通意象" />}
          </button>
        )
      })}
    </div>
  )
}

/** 选中意象时在阅读区顶部展开的说明卡 */
function MotifDetail() {
  const selected = usePlagiarismStore((s) => s.selectedMotifId)
  const selectMotif = usePlagiarismStore((s) => s.selectMotif)
  const focusSong = usePlagiarismStore((s) => s.focusSong)
  const m = selected ? plagMotifById.get(selected) : null
  return (
    <AnimatePresence initial={false}>
      {m && (
        <motion.div
          key={m.id}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="overflow-hidden"
        >
          <div className="glass-panel mb-3 !rounded-xl p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span lang="ja" className="font-serif text-base font-semibold text-elma">
                {m.labelJa}
              </span>
              <span className="text-xs text-mist">{m.labelZh}</span>
              {sharedMotifIds.has(m.id) && <SharedMotifBadge />}
              <button onClick={() => selectMotif(null)} className="ml-auto grid size-8 place-items-center text-mist" aria-label="收起意象说明">
                <X className="size-4" />
              </button>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-foam/75">{m.descriptionZh}</p>
            <div lang="ja" className="mt-2 flex flex-wrap gap-1">
              {plagSongsByMotif(m.id).map((s) => (
                <button
                  key={s.id}
                  onClick={() => focusSong(s.id)}
                  className="rounded border px-1.5 py-0.5 font-serif text-[11px]"
                  style={{ borderColor: alpha(SIDE_COLOR[s.side], 0.35), color: SIDE_COLOR[s.side] }}
                >
                  {s.titleJa}
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
