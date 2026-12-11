// Part 5 共享常量与跨篇章跳转。
import type { IntertextType, NininPerspective } from '../../types'
import { usePlayerStore } from '../../store/usePlayerStore'
import { jumpToSong } from '../../utils/navigateToItem'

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
 * 跨篇章回响（Part 1 / Part 5 / Part 6 共用）：在目标篇章聚焦该曲目并进入展厅，并从 R2 播放该曲（切歌即为用户意图）。
 * 已在播放这一首时不打断。
 */
export function jumpToArcSong(songId: string) {
  const { loadedSongId, playing } = usePlayerStore.getState()
  jumpToSong(songId, { play: !(loadedSongId === songId && playing) })
}
