// 底图主题：把 CartoDB Dark Matter（protomaps 数据结构）重新着色为深海蓝基调，并加入 2.5D 建筑挤出与天空雾效。
import type { Map as MapLibreMap } from 'maplibre-gl'

/** 免费、免 Key 的 CartoDB Dark Matter 矢量底图 */
export const BASEMAP_STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json'

const LAND = '#0f1a2b'
const WATER = '#14304a'
const ROAD = '#1b2b42'
const BUILDING = '#1c2c45'

export function applyArchiveTheme(map: MapLibreMap) {
  const layers = map.getStyle().layers ?? []
  type PaintArgs = Parameters<MapLibreMap["setPaintProperty"]>
  const set = (id: string, prop: string, value: string) => {
    try {
      map.setPaintProperty(id, prop as PaintArgs[1], value as PaintArgs[2])
    } catch {
      /* 不同版本底图图层可能缺失某属性，忽略即可 */
    }
  }

  for (const layer of layers) {
    const src = 'source-layer' in layer ? layer['source-layer'] : undefined
    if (layer.type === 'background') set(layer.id, 'background-color', LAND)
    else if (layer.type === 'fill' && src === 'landuse' && layer.id !== 'landuse_residential') set(layer.id, 'fill-color', LAND)
    else if (layer.id === 'water') set(layer.id, 'fill-color', WATER)
    else if (layer.id === 'waterway') set(layer.id, 'line-color', '#1f4867')
    else if (layer.type === 'line' && src === 'roads') set(layer.id, 'line-color', ROAD)
    else if (layer.id === 'boundary_country_inner') set(layer.id, 'line-color', '#3b5372')
    else if (layer.id === 'boundary_country_outline') set(layer.id, 'line-color', '#12263f')
    else if (layer.type === 'fill' && src === 'buildings') map.setLayoutProperty(layer.id, 'visibility', 'none')
    // 城镇名与自定义的中英区域标签重复，隐藏；保留国家与水域名
    else if (layer.type === 'symbol' && layer.id.startsWith('place_') && !layer.id.startsWith('place_country'))
      map.setLayoutProperty(layer.id, 'visibility', 'none')
    else if (layer.type === 'symbol') set(layer.id, 'text-halo-color', 'rgba(11,19,32,0.85)')
  }

  // 2.5D：建筑挤出（高缩放级别渐显）
  const firstSymbol = layers.find((l) => l.type === 'symbol')?.id
  const source = Object.keys(map.getStyle().sources)[0]
  if (source && !map.getLayer('archive-buildings')) {
    map.addLayer(
      {
        id: 'archive-buildings',
        type: 'fill-extrusion',
        source,
        'source-layer': 'buildings',
        minzoom: 13,
        paint: {
          'fill-extrusion-color': BUILDING,
          'fill-extrusion-height': ['coalesce', ['get', 'height'], 8],
          'fill-extrusion-base': ['coalesce', ['get', 'min_height'], 0],
          'fill-extrusion-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0, 14.5, 0.85],
        },
      },
      firstSymbol,
    )
  }

  // 倾斜视角下的远景天空与雾气
  try {
    map.setSky({
      'sky-color': '#0b1320',
      'horizon-color': '#1b3653',
      'fog-color': '#0b1320',
      'sky-horizon-blend': 0.6,
      'horizon-fog-blend': 0.6,
      'fog-ground-blend': 0.5,
      'atmosphere-blend': 0,
    })
  } catch {
    /* 旧版本不支持 sky 时忽略 */
  }
}
