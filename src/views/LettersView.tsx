// 「時空の書信」主视图：三栏响应式骨架。
// Phase 1：各栏为占位内容（已接 Store，可验证联动）；Phase 2/3 替换为地图、信笺阅读器、意象图谱。
import { useShallow } from 'zustand/react/shallow'
import { letterById, letters, locationById, motifById, songById } from '../data'
import { Panel } from '../components/layout/Panel'
import { selectActiveMotifIds, selectTimelineIndex, useArchiveStore } from '../store/useArchiveStore'

export function LettersView() {
  return (
    <div className="grid gap-4 lg:h-full lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(220px,0.46fr)] lg:gap-5">
      <MapColumn />
      <LetterColumn />
      <MotifColumn />
    </div>
  )
}

function MapColumn() {
  const index = useArchiveStore(selectTimelineIndex)
  const setTimelineIndex = useArchiveStore((s) => s.setTimelineIndex)
  const activeLocationId = useArchiveStore((s) => s.activeLocationId)
  const loc = activeLocationId ? locationById.get(activeLocationId) : null
  const letter = letters[index]

  return (
    <Panel title="Interactive 2.5D visual narrative map & timeline" className="min-h-[420px] lg:min-h-0">
      <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(ellipse_at_60%_45%,rgba(107,197,210,0.08),transparent_60%)]">
        <div className="text-center">
          <p className="font-serif text-2xl text-foam/80">{loc?.nameZh ?? '（无地点 · 日本）'}</p>
          <p className="mt-1 text-sm text-mist">{loc ? `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}` : '—'}</p>
          <p className="mt-4 text-xs text-mist/60">MapLibre 2.5D 地图将在 Phase 2 接入</p>
        </div>
      </div>
      {/* 时间轴占位：已与 Store 双向绑定 */}
      <div className="absolute inset-x-4 bottom-4 rounded-xl border border-white/10 bg-abyss/70 px-5 py-3 backdrop-blur">
        <div className="mb-2 flex justify-between text-sm">
          <span className="text-amy">Amy's Letters</span>
          <span className="truncate px-3 text-foam/80">{letter?.dateLabel}</span>
          <span className="text-elma">Elma's Diary</span>
        </div>
        <input
          type="range"
          min={0}
          max={letters.length - 1}
          value={index}
          onChange={(e) => setTimelineIndex(Number(e.target.value))}
          className="w-full accent-elma"
          aria-label="叙事时间轴"
        />
      </div>
    </Panel>
  )
}

function LetterColumn() {
  const activeLetterId = useArchiveStore((s) => s.activeLetterId)
  const selectLetter = useArchiveStore((s) => s.selectLetter)
  const letter = letterById.get(activeLetterId)!

  return (
    <Panel title="Deep intertextual comparative card & letter viewer" bodyClassName="overflow-y-auto p-5">
      <article className="parchment px-6 py-5">
        <p className="text-xs tracking-widest text-parchment-ink/60">
          {letter.author === 'amy' ? 'LETTER' : 'DIARY'} {letter.order} · {letter.dateLabel}
        </p>
        <h3 className="mt-1 font-serif text-lg font-semibold">{letter.titleJa}</h3>
        <p className="mt-3 font-serif text-[15px] leading-relaxed">「{letter.excerptJa}」</p>
        <p className="mt-3 text-sm leading-relaxed text-parchment-ink/80">{letter.summaryZh}</p>
      </article>
      <div className="mt-4 flex flex-wrap gap-2">
        {letter.echoLetterIds.map((id) => {
          const echo = letterById.get(id)!
          return (
            <button
              key={id}
              onClick={() => selectLetter(id)}
              className={`rounded-lg border px-3 py-1.5 text-sm transition hover:bg-white/5 ${
                echo.author === 'amy' ? 'border-amy/40 text-amy' : 'border-elma/40 text-elma'
              }`}
            >
              ↔ 呼应：{echo.titleZh}
            </button>
          )
        })}
      </div>
      <p className="mt-6 text-xs text-mist/60">羊皮纸阅读器、互文共鸣卡与文学溯源块将在 Phase 3 完成</p>
    </Panel>
  )
}

function MotifColumn() {
  const activeMotifIds = useArchiveStore(useShallow(selectActiveMotifIds))
  const selectedMotifId = useArchiveStore((s) => s.selectedMotifId)
  const selectMotif = useArchiveStore((s) => s.selectMotif)
  const hoverMotif = useArchiveStore((s) => s.hoverMotif)
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  const song = activeSongId ? songById.get(activeSongId) : null

  return (
    <Panel title="Concept tags / motif graph" bodyClassName="overflow-y-auto p-4" className="min-h-[300px] lg:min-h-0">
      <p className="mb-3 text-xs text-mist">当前曲目：<span className="font-serif text-foam">{song?.titleJa ?? '—'}</span></p>
      <div className="flex flex-wrap gap-2">
        {[...motifById.values()].map((m) => {
          const lit = activeMotifIds.includes(m.id)
          return (
            <button
              key={m.id}
              onClick={() => selectMotif(m.id)}
              onMouseEnter={() => hoverMotif(m.id)}
              onMouseLeave={() => hoverMotif(null)}
              className={`rounded-md border px-2.5 py-1 font-serif text-sm transition ${
                lit ? 'border-amy/70 bg-amy/10 text-amy' : 'border-white/15 text-foam/70 hover:border-white/30'
              } ${selectedMotifId === m.id ? 'glow-amy' : ''}`}
            >
              {m.labelJa}
            </button>
          )
        })}
      </div>
      <p className="mt-6 text-xs text-mist/60">d3-force 意象星图将在 Phase 3 完成</p>
    </Panel>
  )
}
