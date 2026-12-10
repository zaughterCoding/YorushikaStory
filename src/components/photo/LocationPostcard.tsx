// 「木箱里的实景明信片」：拍立得式白边相框 + 实景图 + 角标坐标 + 播放 / 地图快捷操作。
// 缺图、photo 为 null 或加载失败时，降级为带邮戳与虚线框的「复古空白明信片」，绝不出现破图图标。
// 三种形态：LocationPostcard（圣地详情主卡）、LocationPostcardBanner（导览横幅）、PhotoClip（书信附照）。
import { ExternalLink, MailPlus, Maximize2, Pause, Play } from 'lucide-react'
import { useState } from 'react'
import { songById } from '../../data'
import { useArchiveStore } from '../../store/useArchiveStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import type { Location } from '../../types'
import { playSongOnMobile } from '../../views/mobile/shared'
import { coordLabel, googleMapsUrl, photoOf, photoSrc, pickLocationSong, REPO_URL, useLightboxStore } from './photo'

type LoadState = 'loading' | 'loaded' | 'error'

/** 图片加载状态：以图片地址为 key，切换地点时自动回到 loading（骨架屏） */
function usePhotoLoad(loc: Location) {
  const photo = photoOf(loc)
  const src = photo ? photoSrc(photo) : null
  const [state, setState] = useState<{ src: string | null; s: LoadState }>({ src: null, s: 'loading' })
  const load: LoadState = !src ? 'error' : state.src === src ? state.s : 'loading'
  return {
    photo,
    src,
    load,
    broken: load === 'error',
    onLoad: () => setState({ src, s: 'loaded' }),
    onError: () => setState({ src, s: 'error' }),
  }
}

/** 图片区：骨架屏 → 胶片滤镜成图；点击唤起灯箱；失败交给 fallback */
function PhotoArea({
  loc,
  p,
  credit = true,
  zoomIcon = true,
}: {
  loc: Location
  p: ReturnType<typeof usePhotoLoad>
  credit?: boolean
  zoomIcon?: boolean
}) {
  const openLightbox = useLightboxStore((s) => s.open)
  const { photo, src, load } = p
  return (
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
          onLoad={p.onLoad}
          onError={p.onError}
          className={`size-full object-cover transition duration-700 ease-out group-hover:scale-[1.025] ${
            load === 'loaded' ? 'opacity-100 saturate-[1.05] contrast-[0.98]' : 'opacity-0'
          }`}
        />
        {load === 'loaded' && (
          <>
            {/* 胶片暗角，让白边与画面过渡更柔和 */}
            <span aria-hidden className="pointer-events-none absolute inset-0 shadow-[inset_0_0_40px_rgb(0_0_0/0.18)]" />
            {zoomIcon && (
              <span className="pointer-events-none absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-black/35 text-white/90 opacity-80 backdrop-blur-sm transition group-hover:opacity-100 max-md:size-8">
                <Maximize2 className="size-3.5" />
              </span>
            )}
            {credit && (
              <span className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/45 to-transparent px-2 pb-1 pt-4 text-left text-[9px] leading-none text-white/75">
                {photo!.credit.replace(/^Photo by /, '© ')} · {photo!.license}
              </span>
            )}
          </>
        )}
      </button>
    </>
  )
}

interface Props {
  loc: Location
  /** 是否显示底部「播放 / 地图」操作行 */
  actions?: boolean
  /** 紧凑形态（手机抽屉）：画幅改为 16:9 */
  compact?: boolean
  className?: string
}

export function LocationPostcard({ loc, actions = true, compact = false, className = '' }: Props) {
  const p = usePhotoLoad(loc)
  return (
    <figure className={`postcard p-2 pb-0 sm:p-2.5 sm:pb-0 ${className}`}>
      <div className={`relative overflow-hidden rounded-[3px] ${compact ? 'aspect-[16/9]' : 'aspect-[16/10]'}`}>
        {p.broken ? <BlankPostcard loc={loc} compact={compact} /> : <PhotoArea loc={loc} p={p} />}
      </div>

      <figcaption className="flex items-baseline gap-3 px-0.5 pb-2 pt-2">
        <span className="min-w-0 flex-1 truncate font-serif text-[12.5px] text-postcard-ink">
          {p.broken ? '尚无实拍 · 取景提示' : (p.photo?.captionZh ?? loc.photoHintZh)}
        </span>
        <span className="shrink-0 font-mono text-[9.5px] tracking-tight text-postcard-ink/70 max-sm:hidden">{coordLabel(loc)}</span>
      </figcaption>
      <p className="-mt-1.5 pb-2 font-mono text-[9.5px] tracking-tight text-postcard-ink/70 sm:hidden">{coordLabel(loc)}</p>

      {actions && <PostcardActions loc={loc} />}
    </figure>
  )
}

/** 导览卡片里的紧凑横幅：左图右文，像从木箱里抽出的一张照片 */
export function LocationPostcardBanner({ loc, label = '木箱里的照片', className = '' }: { loc: Location; label?: string; className?: string }) {
  const p = usePhotoLoad(loc)
  return (
    <figure className={`postcard flex items-stretch gap-3 p-2 ${className}`}>
      <div className="relative aspect-[4/3] w-[42%] max-w-44 shrink-0 overflow-hidden rounded-[3px]">
        {p.broken ? <MiniBlank /> : <PhotoArea loc={loc} p={p} credit={false} />}
      </div>
      <figcaption className="flex min-w-0 flex-1 flex-col justify-center gap-1 py-0.5 pr-1">
        <span className="font-display text-[10px] uppercase italic tracking-[0.18em] text-postcard-ink/55">{label}</span>
        <span className="line-clamp-2 font-serif text-[13px] leading-snug text-postcard-ink">
          {p.broken ? loc.photoHintZh : (p.photo?.captionZh ?? loc.photoHintZh)}
        </span>
        <span className="truncate font-mono text-[9.5px] tracking-tight text-postcard-ink/65">{coordLabel(loc)}</span>
        {!p.broken && p.photo && (
          <span className="truncate text-[9.5px] text-postcard-ink/50">
            {p.photo.credit.replace(/^Photo by /, '© ')} · {p.photo.license}
          </span>
        )}
      </figcaption>
    </figure>
  )
}

/** 书信附照：别在信笺上的小相片，点击放大；无图时不渲染，加载失败退为空白小卡 */
export function PhotoClip({ loc, className = '' }: { loc: Location; className?: string }) {
  const p = usePhotoLoad(loc)
  if (!p.photo) return null
  return (
    <figure className={`postcard w-24 rotate-[3deg] p-1 pb-0 transition hover:rotate-0 ${className}`} title={`随信附照：${loc.nameZh}（点击放大）`}>
      <div className="relative aspect-[4/3] overflow-hidden rounded-[2px]">
        {p.broken ? <MiniBlank /> : <PhotoArea loc={loc} p={p} credit={false} zoomIcon={false} />}
      </div>
      <figcaption className="truncate py-0.5 text-center font-hand text-[10px] text-postcard-ink/70">{p.broken ? 'lost photo' : 'enclosed'}</figcaption>
    </figure>
  )
}

/** 复古空白明信片：邮票框 + 淡邮戳 + 横格纸，写着这里本该是什么画面 */
function BlankPostcard({ loc, compact }: { loc: Location; compact?: boolean }) {
  return (
    <div className="postcard-blank absolute inset-0 flex flex-col rounded-[3px] px-4 py-3 text-postcard-ink">
      <div className="flex items-start justify-between gap-3">
        <span className="font-display text-[11px] italic tracking-[0.2em] text-postcard-ink/55">POST CARD</span>
        <Stamp />
      </div>
      <p className={`my-auto px-1 text-center font-serif text-[13px] italic leading-relaxed text-postcard-ink/80 ${compact ? 'line-clamp-2' : 'line-clamp-3'}`}>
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

/** 小尺寸空白明信片（横幅 / 附照用） */
function MiniBlank() {
  return (
    <div className="postcard-blank absolute inset-0 flex items-start justify-end rounded-[3px] p-1.5" aria-label="照片暂缺">
      <span className="block h-5 w-4 rounded-[1px] border border-dashed border-postcard-ink/40" aria-hidden />
    </div>
  )
}

function Stamp() {
  return (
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
