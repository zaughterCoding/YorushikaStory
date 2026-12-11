// 全馆检索（⌘K / Ctrl+K）的开关与查询词。
import { create } from 'zustand'

interface SearchState {
  open: boolean
  query: string
  openSearch: () => void
  closeSearch: () => void
  toggleSearch: () => void
  setQuery: (q: string) => void
}

export const useSearchStore = create<SearchState>()((set) => ({
  open: false,
  query: '',
  openSearch: () => set({ open: true }),
  closeSearch: () => set({ open: false }),
  toggleSearch: () => set((s) => ({ open: !s.open })),
  setQuery: (query) => set({ query }),
}))
