// 固定在视口右侧的抽屉（意象星图等）默认贴到视口底边，会盖住页脚的免责声明。
// 这里测量页脚（[data-site-footer]）露出视口的高度，抽屉的 bottom 取该值，底部提示文字始终停在页脚上方。
import { useEffect, useState } from 'react'

export function useFooterClearance(active: boolean) {
  const [clearance, setClearance] = useState(0)
  useEffect(() => {
    if (!active) return
    const footer = document.querySelector<HTMLElement>('[data-site-footer]')
    if (!footer) return
    const update = () => {
      const top = footer.getBoundingClientRect().top
      setClearance(Math.max(0, Math.round(window.innerHeight - top)))
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(footer)
    ro.observe(document.documentElement)
    // 捕获阶段监听：main 等内部滚动容器滚动时也能更新
    window.addEventListener('scroll', update, { passive: true, capture: true })
    window.addEventListener('resize', update)
    return () => {
      ro.disconnect()
      window.removeEventListener('scroll', update, { capture: true })
      window.removeEventListener('resize', update)
    }
  }, [active])
  return clearance
}
