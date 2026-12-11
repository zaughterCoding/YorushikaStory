// 全站快捷键：⌘K / Ctrl+K 开关全馆检索；Space 播放 / 暂停当前曲目。
import { useEffect } from 'react'
import { useArchiveStore } from '../store/useArchiveStore'
import { togglePlaySong, usePlayerStore } from '../store/usePlayerStore'
import { usePassportStore } from '../store/usePassportStore'
import { useSearchStore } from '../store/useSearchStore'

/** 焦点在可输入 / 可交互的元素上时，Space 应交还给它（输入空格、按下按钮、拖动滑块……） */
function spaceBelongsToFocus(el: Element | null): boolean {
  if (!el || el === document.body || el === document.documentElement) return false
  if (el instanceof HTMLElement && el.isContentEditable) return true
  return !!el.closest(
    'input, textarea, select, button, a[href], a, summary, [contenteditable]:not([contenteditable="false"]), [role="button"], [role="slider"], [role="checkbox"], [role="switch"], [role="radio"], [role="tab"], [role="menuitem"], [role="option"], [role="textbox"], [role="combobox"]',
  )
}

export function useGlobalShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // ⌘K / Ctrl+K：任何地方（包括输入框内）都可开关检索
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        useSearchStore.getState().toggleSearch()
        return
      }

      if (e.code !== 'Space' && e.key !== ' ') return
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.defaultPrevented || e.isComposing) return
      if (useSearchStore.getState().open || usePassportStore.getState().open) return
      if (spaceBelongsToFocus(document.activeElement)) return

      // 与 useNowPlaying 一致：播放中以正在播放的曲目为准，否则取当前叙事焦点的曲目
      const { playing, loadedSongId } = usePlayerStore.getState()
      const songId = playing && loadedSongId ? loadedSongId : useArchiveStore.getState().activeSongId
      if (!songId) return
      e.preventDefault() // 阻止页面滚动
      togglePlaySong(songId)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
