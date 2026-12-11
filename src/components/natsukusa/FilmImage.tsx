// Part 1 胶片画面：35mm 日系夏日空镜（public/images/natsukusa/<songId>.webp），底下始终垫着 filmTone 渐变。
//   · 图片加载完成前透明、加载失败直接卸载 <img>——任何情况下都不会出现浏览器破图图标，只会看到渐变底片；
//   · 两档：'sm'（480px，胶片轨 / 曲目表缩略）与 'lg'（1800px，放映窗 / 灯箱 / 导览）。
import { useState } from 'react'
import type { NatsuSong } from '../../types'
import { filmFace } from './meta'

export type FilmImageSize = 'sm' | 'lg'

export const filmSrc = (songId: string, size: FilmImageSize = 'lg') =>
  `${import.meta.env.BASE_URL}images/natsukusa/${songId}${size === 'sm' ? '-sm' : ''}.webp`

/** 已确认加载失败的地址：不再重复请求 */
const failed = new Set<string>()

interface Props {
  song: Pick<NatsuSong, 'id' | 'titleJa' | 'filmTone'>
  size?: FilmImageSize
  /** 作用在 <img> 上的类（滤镜 / 过渡） */
  imgClassName?: string
  className?: string
  /** 装饰性缩略图：alt 置空，读屏不重复念曲名 */
  decorative?: boolean
}

export function FilmImage({ song, size = 'lg', imgClassName = '', className = '', decorative = false }: Props) {
  const src = filmSrc(song.id, size)
  const [entry, setEntry] = useState<{ src: string; state: 'loading' | 'ok' | 'error' }>({ src, state: 'loading' })
  // 换曲目时重置加载状态（渲染期派生，避免先闪一帧旧状态）
  const state = failed.has(src) ? 'error' : entry.src === src ? entry.state : 'loading'
  const setState = (s: 'ok' | 'error') => setEntry({ src, state: s })
  return (
    <span className={`absolute inset-0 block overflow-hidden ${className}`} style={{ background: filmFace(song.filmTone) }}>
      {state !== 'error' && (
        <img
          key={src}
          src={src}
          alt={decorative ? '' : `${song.titleJa} · 35mm 胶片画面`}
          loading={size === 'sm' ? 'lazy' : 'eager'}
          decoding="async"
          draggable={false}
          onLoad={() => setState('ok')}
          onError={() => {
            failed.add(src)
            setState('error')
          }}
          className={`absolute inset-0 size-full object-cover transition-[opacity,filter] duration-500 ${state === 'ok' ? 'opacity-100' : 'opacity-0'} ${imgClassName}`}
        />
      )}
    </span>
  )
}

/** 胶片的拍摄日期戳（90 年代傻瓜机的石英日期）：按胶卷对应专辑的发行时间 */
export const DATE_STAMP: Record<NatsuSong['roll'], string> = {
  'roll-01': "'17 06 28",
  'roll-02': "'18 05 09",
}
