import type { ReactNode } from 'react'

/** 筛选用的胶囊开关 */
export function Chip({ on, onClick, children, tone = 'elma' }: { on: boolean; onClick: () => void; children: ReactNode; tone?: 'amy' | 'elma' }) {
  const onCls = tone === 'amy' ? 'border-amy/60 bg-amy/10 text-amy' : 'border-elma/60 bg-elma/10 text-elma'
  return (
    <button onClick={onClick} className={`rounded-full border px-2.5 py-0.5 text-xs transition ${on ? onCls : 'border-white/10 text-mist hover:text-foam'}`}>
      {children}
    </button>
  )
}
