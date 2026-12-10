// 「木箱里的实景明信片」：拍立得式白边相框 + 实景图 + 角标坐标 + 播放 / 地图快捷操作。
// 缺图、photo 为 null 或加载失败时，降级为带邮戳与虚线框的「复古空白明信片」，绝不出现破图图标。
import { ExternalLink, MailPlus, Maximize2, Pause, Play } from 'lucide-react'
import { useState } from 'react'
import { songById } from '../../data'
import { useArchiveStore } from '../../store/useArchiveStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import type { Location } from '../../types'
import { playSongOnMobile } from '../../views/mobile/shared'
import { coordLabel, googleMapsUrl, photoOf, photoSrc, pickLocationSong, REPO_URL, useLightboxStore } from './photo'

type LoadState = 'loading' | 'loaded' | 'error'

interface Props {
  loc: Location
  /** 是否显示底部「播放 / 地图」操作行 */
  actions?: boolean
  className?: string
}

export function LocationPostcard({ loc, actions = true, className = '' }: Props) {
  const photo = photoOf(loc)
  // 以图片地址为 key 重置加载状态：切换地点时重新走骨架屏
  const [state, setState] = useState<{ src: string | null; s: LoadState }>({ src: null, s: 'loading' })
  const src = photo ? photoSrc(photo) : null
  const load: LoadState = !src ? 'error' : state.src === src ? state.s : 'loading'
  const broken = load === 'error'
  const openLightbox = useLightboxStore((s) => s.open)

  return (
    <figure className={`postcard p-2 pb-0 sm:p-2.5 sm:pb-0 ${className}`}>
      <div className="relative aspect-[16/10] overflow-hidden rounded-[3px]">
        {broken ? (
          <BlankPostcard loc={loc} />
        ) : (
          <>
            {load === 'loading' && <div className="postcard-skeleton absolute inset-0" aria-hidden />}
            <button
              type="button"
              onClick={() => openLightbox(loc.id)}
              className="group absolute inset-0 block size-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-elma"
              aria-label={`查看大图：${loc.nameZh}`}
            >
              <img
                key={src}
                src={src!}
                alt={photo!.captionZh ?? loc.photoHintZh}
                loading="lazy"
                decoding="async"
                draggable={false}
                onLoad={() => setState({ src, s: 'loaded' })}
                onError={() => setState({ src, s: 'error' })}
                className={`size-full object-cover transition duration-700 ease-out group-hover:scale-[1.025] ${
                  load === 'loaded' ? 'opacity-100 saturate-[1.05] contrast-[0.98]' : 'opacity-0'
                }`}
              />
              {load === 'loaded' && (
                <>
                  {/* 胶片暗角，让白边与画面过渡更柔和 */}
                  <span aria-hidden className="pointer-events-none absolute inset-0 shadow-[inset_0_0_40px_rgb(0_0_0/0.18)]" />
                  <span className="pointer-events-none absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-black/35 text-white/90 opacity-80 backdrop-blur-sm transition group-hover:opacity-100 max-md:size-8">
                    <Maximize2 className="size-3.5" />
                  </span>
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/45 to-transparent px-2 pb-1 pt-4 text-left text-[9px] leading-none text-white/75">
                    {photo!.credit.replace(/^Photo by /, '© ')} · {photo!.license}
                  </span>
                </>
              )}
            </button>
          </>
        )}
      </div>

      <figcaption className="flex items-baseline gap-3 px-0.5 pb-2 pt-2">
        <span className="min-w-0 flex-1 truncate font-serif text-[12.5px] text-postcard-ink">
          {broken ? '尚无实拍 · 取景提示' : (photo?.captionZh ?? loc.photoHintZh)}
        </span>
        <span className="shrink-0 font-mono text-[9.5px] tracking-tight text-postcard-ink/70 max-sm:hidden">{coordLabel(loc)}</span>
      </figcaption>
      <p className="-mt-1.5 pb-2 font-mono text-[9.5px] tracking-tight text-postcard-ink/70 sm:hidden">{coordLabel(loc)}</p>

      {actions && <PostcardActions loc={loc} />}
    </figure>
  )
}

/** 复古空白明信片：邮票框 + 淡邮戳 + 横格纸，写着这里本该是什么画面 */
function BlankPostcard({ loc }: { loc: Location }) {
  return (
    <div className="postcard-blank absolute inset-0 flex flex-col rounded-[3px] px-4 py-3 text-postcard-ink">
      <div className="flex items-start justify-between gap-3">
        <span className="font-display text-[11px] italic tracking-[0.2em] text-postcard-ink/55">POST CARD</span>
        <span className="relative shrink-0">
          {/* 邮票虚线框 */}
          <span className="block h-11 w-9 rounded-[2px] border border-dashed border-postcard-ink/40" aria-hidden />
          {/* 圆形邮戳 */}
          <svg viewBox="0 0 60 60" className="absolute -left-7 top-2 size-12 text-postcard-ink/35" aria-hidden>
            <circle cx="30" cy="30" r="26" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="30" cy="30" r="19" fill="none" stroke="currentColor" strokeWidth="0.8" />
            <text x="30" y="33" textAnchor="middle" fontSize="7" fill="currentColor" fontFamily="monospace">
              SVERIGE
            </text>
          </svg>
        </span>
      </div>
      <p className="my-auto line-clamp-3 px-1 text-center font-serif text-[13px] italic leading-relaxed text-postcard-ink/80">
        「{loc.photoHintZh}」
      </p>
      <a
        href={REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mx-auto inline-flex items-center gap-1 text-center text-[10.5px] leading-snug text-postcard-ink/60 underline-offset-2 hover:text-postcard-ink hover:underline"
      >
        <MailPlus className="size-3 shrink-0" />
        去过这里吗？欢迎在 GitHub 提交 PR 投稿你的实拍图（可署名）
      </a>
    </div>
  )
}

/** 底部操作：播放此地关联曲目（联动全局播放器）+ Google Maps 定位 */
function PostcardActions({ loc }: { loc: Location }) {
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  const songId = pickLocationSong(loc, activeSongId)
  const song = songId ? songById.get(songId) : null
  const isPlaying = usePlayerStore((s) => s.playing && s.loadedSongId === songId)

  return (
    <div className="flex items-center gap-2 border-t border-dashed border-postcard-ink/15 py-2">
      {song && (
        <button
          type="button"
          onClick={() => playSongOnMobile(song.id)}
          className="inline-flex min-w-0 flex-1 items-center gap-1.5 rounded-full border border-postcard-ink/20 px-2.5 py-1 text-left text-[11.5px] text-postcard-ink transition hover:border-postcard-ink/40 hover:bg-postcard-ink/5 max-md:py-2"
          title="播放此地关联曲目"
        >
          {isPlaying ? <Pause className="size-3 shrink-0 fill-current" /> : <Play className="size-3 shrink-0 fill-current" />}
          <span className="shrink-0 text-postcard-ink/60">此地之歌</span>
          <span lang="ja" className="truncate font-serif">
            {song.titleJa}
          </span>
        </button>
      )}
      <a
        href={googleMapsUrl(loc)}
        target="_blank"
        rel="noopener noreferrer"
        className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[11px] text-postcard-ink/70 transition hover:bg-postcard-ink/5 hover:text-postcard-ink max-md:py-2"
      >
        <ExternalLink className="size-3" /> Google Maps
      </a>
    </div>
  )
}
