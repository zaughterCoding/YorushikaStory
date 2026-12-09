import { useSyncExternalStore } from 'react'

/** 订阅 CSS 媒体查询 */
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query)
      mq.addEventListener('change', cb)
      return () => mq.removeEventListener('change', cb)
    },
    () => window.matchMedia(query).matches,
  )
}

/** 与 Tailwind 断点一致：md = 768px，lg = 1024px */
export const useIsMobile = () => useMediaQuery('(max-width: 767.98px)')
export const useIsDesktop = () => useMediaQuery('(min-width: 1024px)')
