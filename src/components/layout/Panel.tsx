import type { ReactNode } from 'react'

interface PanelProps {
  title: ReactNode
  /** 标题旁的小号副标题（如英文名） */
  subtitle?: ReactNode
  actions?: ReactNode
  className?: string
  bodyClassName?: string
  children: ReactNode
}

/** 统一的毛玻璃面板容器 */
export function Panel({ title, subtitle, actions, className = '', bodyClassName = '', children }: PanelProps) {
  return (
    <section className={`glass-panel flex min-h-0 flex-col overflow-hidden ${className}`}>
      <header className="panel-title flex items-center justify-between gap-3">
        <h2 className="min-w-0 truncate">
          {title}
          {subtitle && <span className="ml-2 font-sans text-xs font-normal tracking-normal text-mist">{subtitle}</span>}
        </h2>
        {actions}
      </header>
      <div className={`relative min-h-0 flex-1 ${bodyClassName}`}>{children}</div>
    </section>
  )
}
