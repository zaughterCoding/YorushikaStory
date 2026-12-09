// 全局主题：默认「夏日白昼」亮色，可切换「八月月光」深色；持久化到 localStorage。
// DOM 颜色一律走 CSS 变量（index.css 中按 data-theme 切换）；
// 只有 MapLibre 图层、Canvas 这类无法读 CSS 变量的地方才使用这里的 JS 调色板。
import { create } from 'zustand'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'yorushika-theme'

function readStored(): Theme {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return v === 'dark' || v === 'light' ? v : 'light'
  } catch {
    return 'light'
  }
}

function apply(theme: Theme) {
  const root = document.documentElement
  root.dataset.theme = theme
  root.style.colorScheme = theme
}

interface ThemeState {
  theme: Theme
  setTheme: (t: Theme) => void
  toggleTheme: () => void
}

export const useThemeStore = create<ThemeState>((set, get) => {
  const initial = readStored()
  apply(initial)
  return {
    theme: initial,
    setTheme: (theme) => {
      apply(theme)
      try {
        localStorage.setItem(STORAGE_KEY, theme)
      } catch {
        /* 隐私模式等无法写入时忽略 */
      }
      set({ theme })
    },
    toggleTheme: () => get().setTheme(get().theme === 'light' ? 'dark' : 'light'),
  }
})

export interface JsPalette {
  amy: string
  elma: string
  both: string
  /** 高亮强调色（意象星图点亮、互文连线） */
  accent: string
  /** 当前地标内核 */
  activeCore: string
}

export const PALETTES: Record<Theme, JsPalette> = {
  light: { amy: '#2E6F95', elma: '#C57B57', both: '#6B7F94', accent: '#B8862F', activeCore: '#FFFFFF' },
  dark: { amy: '#E5B869', elma: '#6BC5D2', both: '#D7E6EF', accent: '#E5B869', activeCore: '#FFFFFF' },
}

export const useTheme = () => useThemeStore((s) => s.theme)
export const usePalette = () => PALETTES[useTheme()]

/** 给 CSS 颜色（含 var()）加透明度 */
export const alpha = (color: string, a: number) => `color-mix(in oklab, ${color} ${Math.round(a * 100)}%, transparent)`
