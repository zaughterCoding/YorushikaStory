// 顶栏的全馆检索入口：手机为紧凑图标；桌面附带 ⌘K / Ctrl K 提示。
import { Search } from 'lucide-react'
import { useSearchStore } from '../../store/useSearchStore'
import { isMacLike } from './searchIndex'

/** wide：留白充足的顶栏（如大厅）从 md 起就显示快捷键提示；篇章顶栏较挤，xl 起才显示 */
export function SearchButton({ wide = false }: { wide?: boolean }) {
  const openSearch = useSearchStore((s) => s.openSearch)
  const hint = isMacLike() ? '⌘K' : 'Ctrl K'
  return (
    <button
      type="button"
      onClick={openSearch}
      title={`全馆检索（${hint}）`}
      aria-label="全馆检索"
      aria-keyshortcuts="Meta+K Control+K"
      aria-haspopup="dialog"
      className={`flex h-10 shrink-0 items-center gap-2 rounded-xl border border-veil/10 bg-veil/[0.04] px-3 text-sm text-foam/85 transition hover:border-veil/20 hover:text-foam max-md:w-10 max-md:justify-center max-md:px-0 md:h-[52px] ${
        wide ? '' : 'md:max-xl:w-[52px] md:max-xl:justify-center md:max-xl:px-0'
      }`}
    >
      <Search className="size-4 text-accent" />
      <kbd
        className={`hidden whitespace-nowrap rounded border border-veil/15 bg-veil/[0.04] px-1.5 py-0.5 font-mono text-[10px] leading-none text-mist ${wide ? 'md:inline' : 'xl:inline'}`}
      >
        {hint}
      </kbd>
    </button>
  )
}
