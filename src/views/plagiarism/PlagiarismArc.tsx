// Part 3 · 盗作与创作 展厅入口（Phase 1 占位：路由与数据层已打通，展厅界面在 Phase 2 落地）
import { plagChapters, plagIntertexts, plagMotifGraph, plagSongsBySide } from '../../data'
import { ArcSwitcher } from '../../components/layout/ArcSwitcher'
import { LogoMark, ThemeToggle } from '../../components/layout/TopNav'
import { PlayerCapsule } from '../../components/player/PlayerCapsule'
import { MobileMiniPlayer, MINI_PLAYER_H } from '../../components/player/MobileMiniPlayer'
import { useRouteStore } from '../../store/useRouteStore'

export function PlagiarismArc() {
  const goHome = useRouteStore((s) => s.goHome)
  return (
    <>
      <header className="relative z-30 border-b border-veil/10 bg-abyss/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1920px] items-center gap-3 px-4 py-2 lg:px-8">
          <button type="button" onClick={goHome} title="返回档案总大厅" aria-label="返回档案总大厅">
            <LogoMark />
          </button>
          <ArcSwitcher />
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <div className="max-md:hidden">
              <PlayerCapsule />
            </div>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-16 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-mist">Part 03 · Side A / Side B</p>
        <h2 lang="ja" className="mt-3 font-serif text-3xl text-foam">盗作と創作</h2>
        <p className="mt-4 text-sm text-mist">
          Side A {plagSongsBySide('A').length} 曲 · Side B {plagSongsBySide('B').length} 曲 · 章节 {plagChapters.length} · 互文{' '}
          {plagIntertexts.length} · 意象 {plagMotifGraph.nodes.length}
        </p>
      </main>
      <MobileMiniPlayer withTabBar={false} />
      <div aria-hidden className="shrink-0 md:hidden" style={{ height: `calc(${MINI_PLAYER_H + 18}px + env(safe-area-inset-bottom))` }} />
    </>
  )
}
