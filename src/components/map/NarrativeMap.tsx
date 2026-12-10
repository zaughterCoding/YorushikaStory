// 2.5D 叙事地图：双视角路线弧线（艾米虚线 / 艾尔玛实线）、发光地标、镜头随叙事 flyTo；底图与配色随主题切换。
import { Map as MapLibreMap, Marker, Popup, setWorkerUrl, type ExpressionSpecification, type PaddingOptions } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { Crosshair, Maximize2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { letterById, locationById, locations, songById, songsByMotif } from '../../data'
import { selectFocusedMotifId, useArchiveStore } from '../../store/useArchiveStore'
import { PALETTES, useTheme, type JsPalette, type Theme } from '../../theme'
import type { Perspective } from '../../types'
import { OVERVIEW_BOUNDS, PERSPECTIVE_COLOR, REGION_LABELS, bearingFor, buildLocations, buildRoutes, type LocationProps } from './geo'
import { BASEMAP_STYLE, applyArchiveTheme } from './mapTheme'
import { photoOf, photoSrc } from '../photo/photo'

// MapLibre v6 默认用 import.meta.url 推导 worker 路径，经 Vite 预构建/打包后会失效，这里显式指定
setWorkerUrl(workerUrl)

const AUTHORS: Perspective[] = ['amy', 'elma']
/** 地图下方被时间轴浮层占用的高度 */
const PADDING_WITH_TIMELINE = { top: 60, bottom: 130, left: 30, right: 30 }
const PADDING_PLAIN = { top: 60, bottom: 40, left: 30, right: 30 }
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const visitedColor = (pal: JsPalette): ExpressionSpecification => ['match', ['get', 'visitedBy'], 'amy', pal.amy, 'elma', pal.elma, pal.both]

const traveledFilter = (author: Perspective, order: number): ExpressionSpecification => [
  'all',
  ['==', ['get', 'author'], author],
  ['<=', ['get', 'toOrder'], order],
]

export function NarrativeMap({ withTimeline = true, padding }: { withTimeline?: boolean; /** 覆盖镜头留白（如导览卡片占位） */ padding?: PaddingOptions }) {
  const PADDING = padding ?? (withTimeline ? PADDING_WITH_TIMELINE : PADDING_PLAIN)
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const pulseRef = useRef<Marker | null>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)

  const activeLetterId = useArchiveStore((s) => s.activeLetterId)
  const activeLocationId = useArchiveStore((s) => s.activeLocationId)
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  const perspective = useArchiveStore((s) => s.perspective)
  const focusNonce = useArchiveStore((s) => s.focusNonce)
  /** 容器由隐藏恢复可见的次数：用于补一次镜头聚焦 */
  const [visibleRev, setVisibleRev] = useState(0)
  const focusedMotifId = useArchiveStore(selectFocusedMotifId)
  const theme = useTheme()
  const themeRef = useRef(theme)
  themeRef.current = theme
  /** 底图实际应用的主题；切换主题时 setStyle 后自增 styleRev，让下方各 effect 重新上色 */
  const appliedThemeRef = useRef<Theme>(theme)
  const [styleRev, setStyleRev] = useState(0)

  // —— 初始化（StrictMode 下会挂载两次，cleanup 中销毁） ——
  useEffect(() => {
    const container = containerRef.current!
    const map = new MapLibreMap({
      container,
      style: BASEMAP_STYLE[themeRef.current],
      bounds: OVERVIEW_BOUNDS,
      fitBoundsOptions: { padding: PADDING },
      pitch: 40,
      bearing: -10,
      maxPitch: 70,
      attributionControl: { compact: true },
    })
    mapRef.current = map

    map.on('error', (e) => {
      // 仅在样式本身加载失败时提示（个别瓦片失败不影响使用）
      if (!map.isStyleLoaded() && !map.loaded()) console.warn('[map]', e.error)
    })
    const failTimer = window.setTimeout(() => !map.isStyleLoaded() && setFailed(true), 12000)

    map.on('load', () => {
      window.clearTimeout(failTimer)
      setFailed(false)
      appliedThemeRef.current = themeRef.current
      applyArchiveTheme(map, themeRef.current)
      addArchiveLayers(map, themeRef.current)
      bindInteractions(map)
      setReady(true)
    })

    // 区域标签：缩放较大时隐藏
    const regionMarkers = REGION_LABELS.map((r) => {
      const el = document.createElement('div')
      el.className = 'region-label'
      el.innerHTML = `<span>${r.name}</span>${r.sub ? `<small>${r.sub}</small>` : ''}`
      return new Marker({ element: el, anchor: 'bottom', offset: [0, -10] }).setLngLat(r.coord).addTo(map)
    })
    const syncZoomClass = () => container.classList.toggle('map-zoomed-in', map.getZoom() > 8.2)
    map.on('zoom', syncZoomClass)

    // 当前地点的脉冲标记
    const pulse = document.createElement('div')
    pulse.className = 'map-pulse'
    pulse.innerHTML = '<i></i><i></i><b></b><span></span>'
    pulseRef.current = new Marker({ element: pulse, anchor: 'center' })

    // 容器从隐藏（0 尺寸，如手机端分段切换）恢复可见时，补一次镜头聚焦
    let wasHidden = false
    const ro = new ResizeObserver(() => {
      map.resize()
      const hidden = !container.clientWidth || !container.clientHeight
      if (wasHidden && !hidden) setVisibleRev((v) => v + 1)
      wasHidden = hidden
    })
    ro.observe(container)

    return () => {
      ro.disconnect()
      window.clearTimeout(failTimer)
      regionMarkers.forEach((m) => m.remove())
      pulseRef.current?.remove()
      map.remove()
      mapRef.current = null
      setReady(false)
    }
  }, [])

  // —— 主题切换：保留镜头，换底图后重建自定义图层 ——
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map || appliedThemeRef.current === theme) return
    appliedThemeRef.current = theme
    map.setStyle(BASEMAP_STYLE[theme])
    map.once('style.load', () => {
      applyArchiveTheme(map, theme)
      addArchiveLayers(map, theme)
      setStyleRev((r) => r + 1)
    })
  }, [ready, theme])

  // —— 时间轴推进：已走过的路段点亮 ——
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const order = letterById.get(activeLetterId)?.order ?? 0
    for (const a of AUTHORS) {
      map.setFilter(`route-${a}-glow`, traveledFilter(a, order))
      map.setFilter(`route-${a}-line`, traveledFilter(a, order))
      const visible = perspective === 'both' || perspective === a ? 'visible' : 'none'
      for (const suffix of ['ghost', 'glow', 'line']) map.setLayoutProperty(`route-${a}-${suffix}`, 'visibility', visible)
    }
  }, [ready, styleRev, activeLetterId, perspective])

  // —— 地标高亮：当前地点 active、当前曲目取景地 related ——
  const litRef = useRef<string[]>([])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    for (const id of litRef.current) map.setFeatureState({ source: 'archive-locations', id }, { active: false, related: false })
    const related = (activeSongId && songById.get(activeSongId)?.locationIds) || []
    for (const id of related) map.setFeatureState({ source: 'archive-locations', id }, { related: true })
    if (activeLocationId) map.setFeatureState({ source: 'archive-locations', id: activeLocationId }, { active: true })
    litRef.current = [...related, ...(activeLocationId ? [activeLocationId] : [])]
  }, [ready, styleRev, activeLocationId, activeSongId])

  // —— 全局意象高亮：聚焦某意象时，与之无关的地标变暗 ——
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const keep = focusedMotifId ? new Set(songsByMotif(focusedMotifId).flatMap((s) => s.locationIds)) : null
    for (const l of locations) map.setFeatureState({ source: 'archive-locations', id: l.id }, { dim: !!keep && !keep.has(l.id) })
  }, [ready, styleRev, focusedMotifId])

  // —— 镜头：随叙事焦点 flyTo ——
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    // 隐藏中的地图（尺寸为 0）无法计算留白，镜头动画会得到 NaN：跳过，待可见时再聚焦
    const c = map.getContainer()
    if (!c.clientWidth || !c.clientHeight) return
    const loc = activeLocationId ? locationById.get(activeLocationId) : null
    const pulse = pulseRef.current!
    if (!loc) {
      pulse.remove()
      map.fitBounds(OVERVIEW_BOUNDS, { padding: PADDING, pitch: 40, bearing: -10, duration: prefersReducedMotion() ? 0 : 2200 })
      return
    }
    const author = letterById.get(activeLetterId)?.author ?? 'amy'
    const el = pulse.getElement()
    el.style.setProperty('--pulse', PERSPECTIVE_COLOR[author])
    el.querySelector('span')!.textContent = loc.nameZh
    pulse.setLngLat([loc.lng, loc.lat]).addTo(map)
    map.flyTo({
      center: [loc.lng, loc.lat],
      zoom: 10.4,
      pitch: 58,
      bearing: bearingFor(loc.id),
      padding: PADDING,
      speed: 0.9,
      curve: 1.6,
      essential: false,
      duration: prefersReducedMotion() ? 0 : undefined,
    })
  }, [ready, activeLocationId, focusNonce, activeLetterId, visibleRev])

  const overview = () =>
    mapRef.current?.fitBounds(OVERVIEW_BOUNDS, { padding: PADDING, pitch: 40, bearing: -10, duration: 1800 })
  const refocus = () => useArchiveStore.setState((s) => ({ focusNonce: s.focusNonce + 1 }))

  return (
    <div className="absolute inset-0">
      {/* 注意：maplibre 会给容器加 position: relative，故用 h-full 而非 inset-0 撑开 */}
      <div ref={containerRef} className={`narrative-map h-full w-full ${withTimeline ? "" : "narrative-map--plain"}`} />
      {!ready && (
        <div className="absolute inset-0 grid place-items-center bg-abyss/60 text-sm text-mist">
          {failed ? '底图加载失败：请检查网络（CartoDB 瓦片需联网）' : '正在展开瑞典的夏天…'}
        </div>
      )}
      <div className="absolute right-3 top-3 flex flex-col gap-2">
        <MapButton label="全景" onClick={overview}>
          <Maximize2 className="size-4" />
        </MapButton>
        <MapButton label="回到当前地点" onClick={refocus} disabled={!activeLocationId}>
          <Crosshair className="size-4" />
        </MapButton>
      </div>
    </div>
  )
}

function MapButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="grid size-8 place-items-center rounded-lg border border-veil/10 bg-abyss/70 text-foam/80 backdrop-blur transition hover:border-veil/25 hover:text-foam disabled:opacity-40"
    >
      {children}
    </button>
  )
}

function addArchiveLayers(map: MapLibreMap, theme: Theme) {
  const pal = PALETTES[theme]
  const light = theme === 'light'
  map.addSource('archive-routes', { type: 'geojson', data: buildRoutes() })
  map.addSource('archive-locations', { type: 'geojson', data: buildLocations(), promoteId: 'id' })

  for (const a of AUTHORS) {
    const color = pal[a]
    const dash = a === 'amy' ? { 'line-dasharray': [2, 1.6] } : {}
    const byAuthor: ExpressionSpecification = ['==', ['get', 'author'], a]
    // 未走过的路线：淡淡的影子
    map.addLayer({
      id: `route-${a}-ghost`,
      type: 'line',
      source: 'archive-routes',
      filter: byAuthor,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': color, 'line-opacity': light ? 0.3 : 0.18, 'line-width': 1.4, ...dash },
    })
    // 已走过的路线：辉光 + 主线
    map.addLayer({
      id: `route-${a}-glow`,
      type: 'line',
      source: 'archive-routes',
      filter: byAuthor,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': color, 'line-opacity': light ? 0.22 : 0.35, 'line-width': 9, 'line-blur': 7 },
    })
    map.addLayer({
      id: `route-${a}-line`,
      type: 'line',
      source: 'archive-routes',
      filter: byAuthor,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': color, 'line-opacity': 0.95, 'line-width': 2.4, ...dash },
    })
  }

  const active: ExpressionSpecification = ['boolean', ['feature-state', 'active'], false]
  const related: ExpressionSpecification = ['boolean', ['feature-state', 'related'], false]
  const dim: ExpressionSpecification = ['boolean', ['feature-state', 'dim'], false]
  map.addLayer({
    id: 'loc-halo',
    type: 'circle',
    source: 'archive-locations',
    paint: {
      'circle-color': visitedColor(pal),
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, ['case', active, 16, 9], 12, ['case', active, 30, 18]],
      'circle-blur': 1,
      'circle-opacity': ['case', dim, 0.04, active, light ? 0.55 : 0.75, related, light ? 0.35 : 0.5, light ? 0.16 : 0.22],
    },
  })
  map.addLayer({
    id: 'loc-core',
    type: 'circle',
    source: 'archive-locations',
    paint: {
      'circle-color': ['case', active, pal.activeCore, visitedColor(pal)],
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, ['case', active, 4.5, 3], 12, ['case', active, 7, 5.5]],
      'circle-stroke-color': visitedColor(pal),
      'circle-stroke-width': ['case', active, 2.5, 1],
      'circle-stroke-opacity': ['case', dim, 0.15, 0.9],
      'circle-opacity': ['case', dim, 0.15, active, 1, related, 1, 0.8],
    },
  })
}

/** 纯文字气泡：中文名 + 英文名 */
function textPopup(p: LocationProps) {
  const el = document.createElement('div')
  const strong = document.createElement('strong')
  strong.textContent = p.nameZh
  const small = document.createElement('small')
  small.textContent = p.nameEn
  el.append(strong, small)
  return el
}

/**
 * 「邮票缩略图」气泡（仅桌面精确指针）：齿孔邮票框 + 实景缩略图 + 中文名。
 * 图片加载失败时就地退回纯文字气泡，不出现破图。
 */
function stampPopup(p: LocationProps, popup: Popup) {
  const photo = photoOf(locationById.get(p.id))
  if (!photo) return null
  const el = document.createElement('div')
  el.className = 'stamp-pop'
  const frame = document.createElement('div')
  frame.className = 'stamp-frame'
  const img = document.createElement('img')
  img.alt = ''
  img.decoding = 'async'
  img.onload = () => img.classList.add('is-loaded')
  img.onerror = () => {
    popup.removeClassName('archive-popup--stamp')
    popup.setDOMContent(textPopup(p))
  }
  img.src = photoSrc(photo)
  frame.append(img)
  const name = document.createElement('strong')
  name.textContent = p.nameZh
  el.append(frame, name)
  return el
}

function bindInteractions(map: MapLibreMap) {
  const popup = new Popup({ closeButton: false, closeOnClick: false, offset: 14, className: 'archive-popup' })
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)')

  map.on('mouseenter', 'loc-core', (e) => {
    map.getCanvas().style.cursor = 'pointer'
    const f = e.features?.[0]
    if (!f) return
    const p = f.properties as LocationProps
    const coord = (f.geometry as GeoJSON.Point).coordinates as [number, number]
    const stamp = finePointer.matches ? stampPopup(p, popup) : null
    popup
      .setLngLat(coord)
      .setDOMContent(stamp ?? textPopup(p))
      .addTo(map)
    // 容器在 addTo 之后才存在，class 需此时切换
    if (stamp) popup.addClassName('archive-popup--stamp')
    else popup.removeClassName('archive-popup--stamp')
  })
  map.on('mouseleave', 'loc-core', () => {
    map.getCanvas().style.cursor = ''
    popup.remove()
  })
  map.on('click', 'loc-core', (e) => {
    const id = (e.features?.[0]?.properties as LocationProps | undefined)?.id
    if (id) useArchiveStore.getState().selectLocation(id)
  })
}
