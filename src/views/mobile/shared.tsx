// 手机端（< md）视图共用的小部件与尺寸常量。
import type { ReactNode } from 'react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { usePlayerStore } from '../../store/usePlayerStore'

/**
 * 地图类视图撑满「剩余高度」：视口 − 顶栏(52) − main 上内边距(16) − 底部留白(迷你播放条+底栏 126) − 余量。
 * extra 为地图上方其他元素（如分段切换条）占用的高度。
 */
export const mobileFillHeight = (extra = 0) =>
  `calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom) - ${52 + 16 + 126 + 8 + extra}px)`

/** 横向滚动的筛选胶囊条（贴边滚动，隐藏滚动条） */
export function ScrollChips({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}>
      {children}
    </div>
  )
}

/** 手机端的大号筛选胶囊（触控高度 36px） */
export function Pill({
  on,
  onClick,
  children,
  tone = 'elma',
}: {
  on: boolean
  onClick: () => void
  children: ReactNode
  tone?: 'amy' | 'elma'
}) {
  const onCls = tone === 'amy' ? 'border-amy/60 bg-amy/10 text-amy' : 'border-elma/60 bg-elma/10 text-elma'
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={`h-9 shrink-0 whitespace-nowrap rounded-full border px-3.5 text-[13px] transition ${on ? onCls : 'border-veil/10 bg-deep/60 text-mist active:text-foam'}`}
    >
      {children}
    </button>
  )
}

/** 播放某首曲目：已挂载本地音频则直接播放 / 暂停，否则选中并打开播放器（B 站） */
export function playSongOnMobile(songId: string) {
  const player = usePlayerStore.getState()
  const archive = useArchiveStore.getState()
  if (archive.activeSongId !== songId) archive.selectSong(songId)
  if (player.tracks[songId]) {
    if (player.loadedSongId === songId) void player.toggle()
    else void player.playSong(songId)
    return
  }
  archive.setPlayerMode('bilibili')
  archive.setPlayerOpen(true)
}
