// 底图主题：亮色用 CartoDB Positron（北欧明信片式浅色），深色用 CartoDB Dark Matter（深海蓝）。
// 两套样式同为 protomaps 数据结构，统一在这里二次着色，并加入 2.5D 建筑挤出与天空雾效。
import type { Map as MapLibreMap } from 'maplibre-gl'
import type { Theme } from '../../theme'

/** 免费、免 Key 的 CartoDB 矢量底图 */
export const BASEMAP_STYLE: Record<Theme, string> = {
  light: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
  dark: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
}

interface BasemapColors {
  land: string
  water: string
  waterway: string
  road: string
  building: string
  boundaryInner: string
  boundaryOuter: string
  halo: string
  sky: string
  horizon: string
}

const COLORS: Record<Theme, BasemapColors> = {
  // 夏日白昼：亚麻白陆地 × 雾空蓝海面
  light: {
    land: '#f6f4ee',
    water: '#cfe2ec',
    waterway: '#bcd6e3',
    road: '#e6e3da',
    building: '#e4e1d8',
    boundaryInner: '#b8c2cc',
    boundaryOuter: '#d6dde3',
    halo: 'rgba(255,255,255,0.9)',
    sky: '#dfeaf2',
    horizon: '#f3f1ea',
  },
  // 八月月光：深海蓝
  dark: {
    land: '#0f1a2b',
    water: '#14304a',
    waterway: '#1f4867',
    road: '#1b2b42',
    building: '#1c2c45',
    boundaryInner: '#3b5372',
    boundaryOuter: '#12263f',
    halo: 'rgba(11,19,32,0.85)',
    sky: '#0b1320',
    horizon: '#1b3653',
  },
}

export function applyArchiveTheme(map: MapLibreMap, theme: Theme) {
  const C = COLORS[theme]
  const layers = map.getStyle().layers ?? []
  type PaintArgs = Parameters<MapLibreMap['setPaintProperty']>
  const set = (id: string, prop: string, value: string) => {
    try {
      map.setPaintProperty(id, prop as PaintArgs[1], value as PaintArgs[2])
    } catch {
      /* 不同版本底图图层可能缺失某属性，忽略即可 */
    }
  }

  for (const layer of layers) {
    const src = 'source-layer' in layer ? layer['source-layer'] : undefined
    if (layer.type === 'background') set(layer.id, 'background-color', C.land)
    else if (layer.type === 'fill' && src === 'landuse' && layer.id !== 'landuse_residential') set(layer.id, 'fill-color', C.land)
    else if (layer.id === 'water') set(layer.id, 'fill-color', C.water)
    else if (layer.id === 'waterway') set(layer.id, 'line-color', C.waterway)
    else if (layer.type === 'line' && src === 'roads') set(layer.id, 'line-color', C.road)
    else if (layer.id === 'boundary_country_inner') set(layer.id, 'line-color', C.boundaryInner)
    else if (layer.id === 'boundary_country_outline') set(layer.id, 'line-color', C.boundaryOuter)
    else if (layer.type === 'fill' && src === 'buildings') map.setLayoutProperty(layer.id, 'visibility', 'none')
    // 城镇名与自定义的中英区域标签重复，隐藏；保留国家与水域名
    else if (layer.type === 'symbol' && layer.id.startsWith('place_') && !layer.id.startsWith('place_country'))
      map.setLayoutProperty(layer.id, 'visibility', 'none')
    else if (layer.type === 'symbol') set(layer.id, 'text-halo-color', C.halo)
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
          'fill-extrusion-color': C.building,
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
      'sky-color': C.sky,
      'horizon-color': C.horizon,
      'fog-color': C.sky,
      'sky-horizon-blend': 0.6,
      'horizon-fog-blend': 0.6,
      'fog-ground-blend': 0.5,
      'atmosphere-blend': 0,
    })
  } catch {
    /* 旧版本不支持 sky 时忽略 */
  }
}
