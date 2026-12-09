import { AudioLines, Play } from 'lucide-react'
import { songById } from '../../data'
import { useArchiveStore } from '../../store/useArchiveStore'
import type { ViewId } from '../../types'

const TABS: { id: ViewId; ja: string; en: string }[] = [
  { id: 'letters', ja: '時空の書信', en: 'Time & Letters' },
  { id: 'intertext', ja: '文学の交点', en: 'Literary Intertextuality' },
  { id: 'pilgrimage', ja: '聖地巡礼', en: 'Pilgrimage Map' },
  { id: 'archive', ja: '考証図鑑', en: 'Archive' },
]

export function TopNav() {
  const view = useArchiveStore((s) => s.view)
  const setView = useArchiveStore((s) => s.setView)

  return (
    <header className="relative z-30 border-b lg:sticky lg:top-0 border-white/10 bg-abyss/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1920px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2 lg:flex-nowrap lg:px-8">
        <Logo />
        <nav className="order-3 -mx-4 flex w-full overflow-x-auto px-4 lg:order-none lg:mx-auto lg:w-auto lg:px-0" aria-label="主视图">
          {TABS.map((t) => {
            const active = t.id === view
            return (
              <button
                key={t.id}
                onClick={() => setView(t.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative shrink-0 px-4 py-2 text-center transition-colors lg:px-6 lg:py-3 ${
                  active ? 'bg-white/[0.06] text-foam' : 'text-foam/70 hover:text-foam'
                }`}
              >
                <span className="block font-serif text-[15px] font-semibold tracking-wider lg:text-lg">{t.ja}</span>
                <span className="block text-[11px] text-mist lg:text-xs">({t.en})</span>
                {active && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-elma shadow-[0_0_12px_var(--color-elma)]" />}
              </button>
            )
          })}
        </nav>
        <PlayerCapsule />
      </div>
    </header>
  )
}

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 40 28" className="h-7 w-10 text-foam" aria-hidden>
        <circle cx="20" cy="14" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M12 14a8 8 0 0 1 3.5-6.6M28 14a8 8 0 0 1-3.5 6.6M12 14a8 8 0 0 0 3.5 6.6M28 14a8 8 0 0 0-3.5-6.6" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M4 14l4-4M4 14l4 4M36 14l-4-4M36 14l-4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
      <div className="leading-tight">
        <h1 className="font-display text-xl font-semibold tracking-wide text-foam lg:text-2xl">YORUSHIKA ARCHIVE</h1>
        <p className="font-serif text-xs text-foam/70 lg:text-sm">ヨルシカ文学・時空書信宇宙</p>
      </div>
    </div>
  )
}

/** 右上角胶囊播放器（Phase 4 接入 B 站浮窗与本地音频，此处为外观骨架） */
function PlayerCapsule() {
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  const setPlayerOpen = useArchiveStore((s) => s.setPlayerOpen)
  const song = activeSongId ? songById.get(activeSongId) : null

  return (
    <button
      onClick={() => setPlayerOpen(true)}
      className="ml-auto flex w-56 items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-left transition hover:border-white/20 lg:ml-0 lg:w-72"
      title="展开播放器"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/[0.06]">
        <AudioLines className="size-5 text-mist" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-serif text-sm text-foam">{song?.titleJa ?? '—'}</span>
        <span className="mt-1.5 block h-0.5 rounded bg-white/10">
          <span className="block h-full w-2/5 rounded bg-elma/80" />
        </span>
      </span>
      <Play className="size-5 shrink-0 fill-foam/80 text-foam/80" />
    </button>
  )
}
