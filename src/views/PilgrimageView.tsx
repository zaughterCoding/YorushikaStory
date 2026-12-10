// 「聖地巡礼」：地图 + 按区域分组的圣地清单（考据置信度、取景提示、外部地图链接）。
// 手机（< md）：撑满剩余高度的全屏地图，点按地标从底部弹出考据详情抽屉。
// 实景明信片：桌面端置于展开的地点详情卡顶部，手机端置于抽屉内容顶部。
import { AnimatePresence, motion } from 'framer-motion'
import { BadgeCheck, Camera, ChevronLeft, ChevronRight, CircleHelp, ExternalLink, Ship, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Panel } from '../components/layout/Panel'
import { PERSPECTIVE_COLOR } from '../components/map/geo'
import { LocationCard } from '../components/map/LocationCard'
import { NarrativeMap } from '../components/map/NarrativeMap'
import { locationById, locations, songById } from '../data'
import { useIsMobile } from '../hooks/useMediaQuery'
import { useArchiveStore } from '../store/useArchiveStore'
import { mobileFillHeight } from './mobile/shared'
import type { Location, Perspective } from '../types'
import { Chip } from '../components/ui/Chip'
import { alpha } from '../theme'
import { LocationPostcard } from '../components/photo/LocationPostcard'

const REGIONS: { id: string; label: string }[] = [
  { id: 'Stockholm', label: '斯德哥尔摩 Stockholm' },
  { id: 'Gotland', label: '哥特兰岛 Gotland' },
  { id: 'Linkoping', label: '林雪平 Linköping' },
  { id: 'Jonkoping', label: '延雪平 Jönköping' },
  { id: 'Lund', label: '隆德 Lund' },
  { id: 'Other', label: '途经 Other' },
]

export function PilgrimageView() {
  return useIsMobile() ? <MobilePilgrimageView /> : <DesktopPilgrimageView />
}

function DesktopPilgrimageView() {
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
  const ref = useRef<HTMLLIElement>(null)
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [active])

  return (
    <li
      ref={ref}
      className={`scroll-mt-10 rounded-xl border p-3 transition ${active ? 'border-elma/60 bg-elma/[0.07]' : 'border-veil/10 hover:border-veil/25'}`}
    >
      {active && <LocationPostcard loc={loc} className="mb-3" />}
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
        <div className="mt-2.5 border-t border-veil/10 pt-2.5">
          <SpotDetail loc={loc} mapsLink={false} />
        </div>
      )}
    </li>
  )
}

/** 取景提示 + 关联曲目 + 坐标与外部地图链接（桌面清单与手机抽屉共用）；桌面端明信片已带 Google Maps，可关闭重复链接 */
function SpotDetail({ loc, mapsLink = true }: { loc: Location; mapsLink?: boolean }) {
  const selectSong = useArchiveStore((s) => s.selectSong)
  return (
    <div className="space-y-2.5">
      <p className="flex items-start gap-1.5 text-xs leading-relaxed text-foam/75">
        <Camera className="mt-px size-3.5 shrink-0 text-amy" />
        <span>
          <span className="text-amy">取景提示</span>：{loc.photoHintZh}
        </span>
      </p>
      <div lang="ja" className="flex flex-wrap gap-1.5">
        {loc.relatedSongIds.map((id) => {
          const s = songById.get(id)!
          const c = PERSPECTIVE_COLOR[s.perspective]
          return (
            <button
              key={id}
              onClick={() => selectSong(id)}
              className="rounded border px-1.5 py-px font-serif text-[11px] transition hover:bg-veil/5 max-md:px-2.5 max-md:py-1.5 max-md:text-xs"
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
        {mapsLink && (
          <a
            className="inline-flex items-center gap-1 hover:text-foam max-md:py-2"
            href={`https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lng}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink className="size-3" /> Google 地图
          </a>
        )}
        <a
          className="inline-flex items-center gap-1 hover:text-foam max-md:py-2"
          href={`https://www.openstreetmap.org/?mlat=${loc.lat}&mlon=${loc.lng}#map=17/${loc.lat}/${loc.lng}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink className="size-3" /> OpenStreetMap
        </a>
      </div>
    </div>
  )
}

/* —————————————— 手机版 —————————————— */

function MobilePilgrimageView() {
  const activeLocationId = useArchiveStore((s) => s.activeLocationId)
  const focusNonce = useArchiveStore((s) => s.focusNonce)
  const selectLocation = useArchiveStore((s) => s.selectLocation)
  const [sheet, setSheet] = useState(false)
  const mountNonce = useRef(focusNonce)
  const verified = locations.filter((l) => l.confidence === 'verified').length

  // 点按地标（焦点变化）后弹出详情抽屉；进入页面时不自动弹出
  useEffect(() => {
    if (focusNonce !== mountNonce.current) setSheet(true)
  }, [focusNonce])

  const loc = activeLocationId ? locationById.get(activeLocationId) : null
  const idx = loc ? locations.indexOf(loc) : -1
  const step = (d: number) => selectLocation(locations[(idx + d + locations.length) % locations.length].id)

  return (
    <div className="glass-panel relative overflow-hidden" style={{ height: mobileFillHeight() }}>
      {/* 镜头下方留白给抽屉 */}
      <NarrativeMap withTimeline={false} padding={{ top: 70, bottom: Math.round(window.innerHeight * 0.36), left: 24, right: 60 }} />

      <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
        <span className="pointer-events-auto rounded-xl border border-veil/10 bg-abyss/80 px-3 py-2 font-serif text-sm text-foam shadow-sm backdrop-blur-md">
          聖地巡礼 <span className="text-xs text-mist">· {locations.length} 处 · 已考证 {verified}</span>
        </span>
        {!sheet && <span className="rounded-full bg-abyss/75 px-2.5 py-1 text-[11px] text-mist backdrop-blur">点按地标查看考据与取景提示</span>}
      </div>

      <AnimatePresence>
        {sheet && loc && (
          <motion.section
            key="sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            aria-label="圣地详情"
            className="absolute inset-x-0 bottom-0 z-10 flex max-h-[58%] flex-col rounded-t-3xl border-t border-veil/10 bg-deep/95 shadow-[0_-12px_40px_-16px_rgba(15,23,42,0.35)] backdrop-blur-xl"
          >
            <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-veil/15" aria-hidden />
            <header className="flex items-start gap-2 px-4 pt-2">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-[11px] text-mist">
                  {loc.visitedBy.map((p) => (
                    <span key={p} className="size-2 rounded-full" style={{ background: PERSPECTIVE_COLOR[p] }} />
                  ))}
                  {loc.region} · {idx + 1} / {locations.length}
                  {loc.confidence === 'verified' ? (
                    <span className="inline-flex items-center gap-0.5 text-emerald-500"><BadgeCheck className="size-3.5" /> 已考证</span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5"><CircleHelp className="size-3.5" /> 推定</span>
                  )}
                </p>
                <h3 className="mt-1 font-serif text-lg font-semibold leading-snug text-foam">{loc.nameZh}</h3>
                <p className="truncate text-[11px] text-mist">{loc.nameEn}</p>
              </div>
              <button onClick={() => setSheet(false)} aria-label="关闭详情" className="-mr-1 grid size-10 shrink-0 place-items-center rounded-full text-mist active:bg-veil/10">
                <X className="size-5" />
              </button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3 pt-2">
              <LocationPostcard key={loc.id} loc={loc} compact actions={false} className="mb-3" />
              <p className="mb-3 text-[13px] leading-relaxed text-foam/80">{loc.significanceZh}</p>
              <SpotDetail loc={loc} />
            </div>
            <footer className="flex gap-2 border-t border-veil/[0.07] px-3 py-2.5">
              <button onClick={() => step(-1)} className="inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-xl border border-veil/10 text-sm text-foam/85 active:bg-veil/[0.06]">
                <ChevronLeft className="size-4" /> 上一处
              </button>
              <button onClick={() => step(1)} className="inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-xl border border-veil/10 text-sm text-foam/85 active:bg-veil/[0.06]">
                下一处 <ChevronRight className="size-4" />
              </button>
            </footer>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  )
}
