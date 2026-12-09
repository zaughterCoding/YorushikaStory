// 「聖地巡礼」：地图 + 按区域分组的圣地清单（考据置信度、取景提示、外部地图链接）。
import { BadgeCheck, Camera, CircleHelp, ExternalLink, Ship } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Panel } from '../components/layout/Panel'
import { PERSPECTIVE_COLOR } from '../components/map/geo'
import { LocationCard } from '../components/map/LocationCard'
import { NarrativeMap } from '../components/map/NarrativeMap'
import { locations, songById } from '../data'
import { useArchiveStore } from '../store/useArchiveStore'
import type { Location, Perspective } from '../types'
import { Chip } from '../components/ui/Chip'
import { alpha } from '../theme'

const REGIONS: { id: string; label: string }[] = [
  { id: 'Stockholm', label: '斯德哥尔摩 Stockholm' },
  { id: 'Gotland', label: '哥特兰岛 Gotland' },
  { id: 'Linkoping', label: '林雪平 Linköping' },
  { id: 'Jonkoping', label: '延雪平 Jönköping' },
  { id: 'Lund', label: '隆德 Lund' },
  { id: 'Other', label: '途经 Other' },
]

export function PilgrimageView() {
  const [who, setWho] = useState<Perspective | 'all'>('all')
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const activeLocationId = useArchiveStore((s) => s.activeLocationId)

  const groups = useMemo(() => {
    const list = locations.filter((l) => (who === 'all' || l.visitedBy.includes(who)) && (!verifiedOnly || l.confidence === 'verified'))
    return REGIONS.map((r) => ({ ...r, items: list.filter((l) => l.region === r.id) })).filter((g) => g.items.length)
  }, [who, verifiedOnly])
  const total = groups.reduce((n, g) => n + g.items.length, 0)
  const verified = locations.filter((l) => l.confidence === 'verified').length

  return (
    <div className="grid gap-4 lg:h-full lg:grid-cols-[minmax(0,1.35fr)_minmax(340px,1fr)] lg:gap-5">
      <Panel title="圣地巡礼地图" subtitle="Pilgrimage Map" className="h-[480px] lg:h-auto lg:min-h-0">
        <NarrativeMap withTimeline={false} />
        <div className="pointer-events-none absolute left-3 top-3">
          <LocationCard />
        </div>
      </Panel>

      <Panel
        title={
          <>
            聖地巡礼 <span className="text-mist">· {total} 处 · 已考证 {verified}/{locations.length}</span>
          </>
        }
        bodyClassName="flex flex-col"
        className="max-h-[85vh] lg:max-h-none lg:min-h-0"
      >
        <div className="space-y-2.5 border-b border-veil/10 p-4">
          <div className="flex flex-wrap gap-1.5">
            <Chip on={who === 'all'} onClick={() => setWho('all')}>
              全部
            </Chip>
            <Chip on={who === 'amy'} onClick={() => setWho('amy')} tone="amy">
              艾米走过
            </Chip>
            <Chip on={who === 'elma'} onClick={() => setWho('elma')}>
              艾尔玛走过
            </Chip>
            <Chip on={verifiedOnly} onClick={() => setVerifiedOnly((v) => !v)}>
              仅已考证
            </Chip>
          </div>
          <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-mist">
            <Ship className="mt-px size-3.5 shrink-0 text-elma" />
            巡礼建议：斯德哥尔摩老城 → 尼奈斯港乘渡轮约 3 小时至维斯比（哥特兰岛，法罗岛需再转渡轮）→ 返回本土经林雪平、延雪平 → 南下隆德。
          </p>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {groups.map((g) => (
            <section key={g.id} className="mb-4">
              <h3 className="sticky top-0 z-10 -mx-3 mb-2 bg-deep/90 px-3 py-1 font-serif text-sm text-foam/90 backdrop-blur">
                {g.label} <span className="text-xs text-mist">· {g.items.length}</span>
              </h3>
              <ul className="space-y-2">
                {g.items.map((l) => (
                  <SpotCard key={l.id} loc={l} active={l.id === activeLocationId} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      </Panel>
    </div>
  )
}

function SpotCard({ loc, active }: { loc: Location; active: boolean }) {
  const selectLocation = useArchiveStore((s) => s.selectLocation)
  const selectSong = useArchiveStore((s) => s.selectSong)
  const ref = useRef<HTMLLIElement>(null)
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [active])

  return (
    <li
      ref={ref}
      className={`rounded-xl border p-3 transition ${active ? 'border-elma/60 bg-elma/[0.07]' : 'border-veil/10 hover:border-veil/25'}`}
    >
      <button onClick={() => selectLocation(loc.id)} className="w-full text-left">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="font-serif text-sm font-semibold text-foam">{loc.nameZh}</p>
            <p className="truncate text-[11px] text-mist">{loc.nameEn}</p>
          </div>
          <span className="flex shrink-0 items-center gap-1 pt-0.5">
            {loc.visitedBy.map((p) => (
              <span key={p} className="size-2 rounded-full" style={{ background: PERSPECTIVE_COLOR[p] }} title={p === 'amy' ? '艾米' : '艾尔玛'} />
            ))}
            {loc.confidence === 'verified' ? (
              <BadgeCheck className="size-4 text-emerald-300" aria-label="已考证" />
            ) : (
              <CircleHelp className="size-4 text-mist" aria-label="推定坐标" />
            )}
          </span>
        </div>
        <p className={`mt-1.5 text-xs leading-relaxed text-foam/70 ${active ? '' : 'line-clamp-2'}`}>{loc.significanceZh}</p>
      </button>
      {active && (
        <div className="mt-2.5 space-y-2.5 border-t border-veil/10 pt-2.5">
          <p className="flex items-start gap-1.5 text-xs leading-relaxed text-foam/75">
            <Camera className="mt-px size-3.5 shrink-0 text-amy" />
            <span>
              <span className="text-amy">取景提示</span>：{loc.photoHintZh}
            </span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {loc.relatedSongIds.map((id) => {
              const s = songById.get(id)!
              const c = PERSPECTIVE_COLOR[s.perspective]
              return (
                <button
                  key={id}
                  onClick={() => selectSong(id)}
                  className="rounded border px-1.5 py-px font-serif text-[11px] transition hover:bg-veil/5"
                  style={{ borderColor: `${alpha(c, 0.27)}`, color: c }}
                >
                  {s.titleJa}
                </button>
              )
            })}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-mist">
            <span className="font-mono">
              {loc.lat.toFixed(4)}, {loc.lng.toFixed(4)}
            </span>
            <a
              className="inline-flex items-center gap-1 hover:text-foam"
              href={`https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lng}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink className="size-3" /> Google 地图
            </a>
            <a
              className="inline-flex items-center gap-1 hover:text-foam"
              href={`https://www.openstreetmap.org/?mlat=${loc.lat}&mlon=${loc.lng}#map=17/${loc.lat}/${loc.lng}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink className="size-3" /> OpenStreetMap
            </a>
          </div>
        </div>
      )}
    </li>
  )
}
