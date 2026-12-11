import { useEffect } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { usePlayerStore } from '../../store/usePlayerStore'

/**
 * 叙事焦点切到某曲目时：正在播放 → 无缝切歌；未播放 → 仅预载元数据，等待用户点击播放。
 * 进入其他展厅时焦点不变（见 App 的 useArcLifecycle），因此跨展厅浏览不会打断播放。
 */
export function usePlayerFollow() {
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  useEffect(() => {
    if (!activeSongId) return
    const { playing, loadedSongId, playSong, preload } = usePlayerStore.getState()
    if (loadedSongId === activeSongId) return
    if (playing) void playSong(activeSongId)
    else preload(activeSongId)
  }, [activeSongId])
}
