import { useArchiveStore, type PerspectiveFilter } from '../../store/useArchiveStore'

const OPTIONS: { id: PerspectiveFilter; label: string; cls: string }[] = [
  { id: 'both', label: '双线', cls: 'text-foam' },
  { id: 'amy', label: 'Amy', cls: 'text-amy' },
  { id: 'elma', label: 'Elma', cls: 'text-elma' },
]

/** 视角过滤：双线并置 / 仅艾米 / 仅艾尔玛 */
export function PerspectiveToggle() {
  const perspective = useArchiveStore((s) => s.perspective)
  const setPerspective = useArchiveStore((s) => s.setPerspective)
  return (
    <div role="radiogroup" aria-label="叙事视角" className="flex shrink-0 rounded-lg border border-white/10 bg-white/[0.03] p-0.5 text-xs">
      {OPTIONS.map((o) => {
        const on = perspective === o.id
        return (
          <button
            key={o.id}
            role="radio"
            aria-checked={on}
            onClick={() => setPerspective(o.id)}
            className={`rounded-md px-2.5 py-1 transition ${on ? `bg-white/10 ${o.cls}` : 'text-mist hover:text-foam'}`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
