import { useEffect } from 'react'
import { localAudio } from '../../audio/localAudio'
import { useArchiveStore } from '../../store/useArchiveStore'
import { usePlayerStore } from '../../store/usePlayerStore'

/**
 * 叙事焦点切到某曲目时，若该曲已挂载本地文件：
 * 正在播放 → 无缝切歌；未播放 → 仅预载，等待用户点击播放。
 * 未挂载的曲目不打断当前播放（边听边浏览）。
 */
export function usePlayerFollow() {
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  useEffect(() => {
    if (!activeSongId) return
    const { tracks, playing, loadedSongId, playSong } = usePlayerStore.getState()
    const track = tracks[activeSongId]
    if (!track || loadedSongId === activeSongId) return
    if (playing) void playSong(activeSongId)
    else {
      localAudio.load(track.url)
      usePlayerStore.setState({ loadedSongId: activeSongId })
    }
  }, [activeSongId])
}
