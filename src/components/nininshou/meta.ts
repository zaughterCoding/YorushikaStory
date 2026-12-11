// Part 5 共享常量与跨篇章跳转。
import { allSongById } from '../../data'
import { useArchiveStore } from '../../store/useArchiveStore'
import { useGentouStore } from '../../store/useGentouStore'
import { useNatsuStore } from '../../store/useNatsuStore'
import { useExtrasStore } from '../../store/useExtrasStore'
import { useNininStore } from '../../store/useNininStore'
import { usePlagiarismStore } from '../../store/usePlagiarismStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import { useRouteStore } from '../../store/useRouteStore'
import type { IntertextType, NininPerspective } from '../../types'

/** 叙述视角标签与标识色（CSS 变量：少年 = amy 位青墨绿，先生 = elma 位朱砂红） */
export const PERSPECTIVE_META: Record<NininPerspective, { zh: string; ja: string; color: string }> = {
  boy: { zh: '少年', ja: '少年', color: 'var(--color-amy)' },
  sensei: { zh: '先生', ja: '先生', color: 'var(--color-elma)' },
  dialogue: { zh: '对答', ja: '往復', color: 'var(--color-both)' },
}

export const INTERTEXT_TYPE_LABEL: Record<IntertextType, string> = {
  literature: '文学引用',
  both: '曲目互文 × 文学引用',
  song_echo: '曲目互文',
  classical_homage: '古典致敬',
  tie_in: '影视联动',
  tribute: '致敬翻唱',
  cross_arc: '跨篇章谱系',
}

/**
 * 跨篇章回响（Part 1 / Part 5 共用）：在目标篇章聚焦该曲目，再进入展厅；该曲已挂载本地音频时直接播放。
 * 当前正在播放的曲目不会被打断，除非目标曲目可以播放（切歌即为用户意图）。
 */
export function jumpToArcSong(songId: string) {
  const s = allSongById.get(songId)
  if (!s) return
  if (s.arc === 'amy-elma') useArchiveStore.getState().focusSong(songId)
  else if (s.arc === 'plagiarism') usePlagiarismStore.getState().focusSong(songId)
  else if (s.arc === 'gentou') useGentouStore.getState().showInGallery(songId)
  else if (s.arc === 'nininshou') useNininStore.getState().focusSong(songId)
  else if (s.arc === 'natsukusa') useNatsuStore.getState().showInProjector(songId)
  else if (s.arc === 'extras') useExtrasStore.getState().showOnTurntable(songId)
  // 已在目标展厅时只聚焦，不重新进入（避免滚回顶部）
  const route = useRouteStore.getState().route
  if (route.name !== 'arc' || route.arcId !== s.arc) useRouteStore.getState().enterArc(s.arc)
  const { tracks, loadedSongId, playSong } = usePlayerStore.getState()
  if (tracks[songId] && loadedSongId !== songId) void playSong(songId)
}
