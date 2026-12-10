// Home 档案总大厅（#/）：六展厅总览。Step 1 为结构骨架，Step 2 完成策展式视觉。
import { ARCS, partLabel, STATUS_LABEL_ZH } from '../config/arcs'
import { useArcAccent } from '../components/layout/ArcSwitcher'
import { LogoMark, ThemeToggle } from '../components/layout/TopNav'
import { PlayerCapsule } from '../components/player/PlayerCapsule'
import { useRouteStore } from '../store/useRouteStore'

export function HomeView() {
  const enterArc = useRouteStore((s) => s.enterArc)
  const accent = useArcAccent()
  return (
    <>
      <header className="mx-auto flex w-full max-w-6xl items-center gap-3 px-5 pt-5 lg:px-8 lg:pt-8">
        <LogoMark />
        <div className="leading-tight">
          <p className="font-display text-xl font-semibold tracking-wide text-foam">YORUSHIKA ARCHIVE</p>
          <p className="font-serif text-xs text-foam/70">ヨルシカ文学・音楽アーカイブ</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <div className="max-md:hidden">
            <PlayerCapsule />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 lg:px-8">
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {ARCS.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => enterArc(a.id)}
                className="glass-panel block w-full p-5 text-left transition hover:-translate-y-0.5"
              >
                <span className="font-mono text-[11px] tracking-widest" style={{ color: accent(a) }}>
                  {partLabel(a)}
                </span>
                <span lang="ja" className="mt-2 block font-serif text-xl text-foam">
                  {a.titleJa}
                </span>
                <span className="block text-sm text-mist">{a.titleZh}</span>
                <span className="mt-3 block text-xs text-mist">
                  {a.years} · {a.carrierShortZh} · {STATUS_LABEL_ZH[a.status]}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </main>
    </>
  )
}
