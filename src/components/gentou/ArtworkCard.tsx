// Part 4 · 名画对照卡：每幅幻灯画片旁陈列一幅真实存世的公有领域名画（本地 WebP，不外链）。
// 展签格式仿美术馆：作品名 / 原名 / 画家 · 年代 / 版权，下附策展说明与 Commons 出处。
import { ExternalLink, ImageOff, Landmark } from 'lucide-react'
import { useState } from 'react'
import { artworkSrc, gentouArtworkBySong } from '../../data'
import type { GentouArtwork } from '../../types'

const SOURCE_LABEL: Record<GentouArtwork['sourceType'], string> = { painting: '馆藏绘画', ukiyoe: '浮世绘 · 版画' }

export function ArtworkCard({ songId, compact = false }: { songId: string; compact?: boolean }) {
  const art = gentouArtworkBySong.get(songId)
  if (!art) return null
  return (
    <article className="relative border border-veil/10 bg-parchment/70 p-4 shadow-[0_18px_36px_-28px_rgb(0_0_0/0.45)] [[data-theme=dark]_&]:bg-deep/80 md:p-5">
      <p className="flex items-center gap-2 text-[11px] tracking-wider text-mist">
        <Landmark className="size-3.5 text-accent" />
        名画对照 · {SOURCE_LABEL[art.sourceType]}
      </p>
      <ArtworkImage art={art} className={`mt-3 ${compact ? 'max-h-[34vh]' : 'max-h-[60vh]'}`} />
      <h3 className="mt-4 font-serif text-lg leading-snug text-foam">《{art.artworkTitleZh}》</h3>
      <p className="mt-0.5 font-display text-sm italic text-mist">{art.artworkTitleOriginal}</p>
      <p className="mt-1.5 text-xs text-foam/75">
        {art.artistZh}
        <span className="text-mist">
          {' '}
          · {art.artistOriginal} · {art.year}
        </span>
      </p>
      {!compact && <p className="mt-3 text-[13px] leading-relaxed text-foam/80">{art.curatorialNoteZh}</p>}
      <p className="mt-3 flex flex-wrap items-center gap-x-2 text-[10px] text-mist/80">
        <span className="rounded-sm border border-veil/15 px-1.5 py-px">{art.license}</span>
        <a
          href={art.sourceUrl}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-0.5 underline-offset-2 hover:text-foam hover:underline"
        >
          图源 Wikimedia Commons <ExternalLink className="size-2.5" />
        </a>
      </p>
    </article>
  )
}

/** 画作本体：按真实宽高比留位，装在细框 + 衬纸里；加载失败时给出占位 */
export function ArtworkImage({ art, className = '' }: { art: GentouArtwork; className?: string }) {
  const src = artworkSrc(art)
  const [failed, setFailed] = useState(false)
  const ratio = art.imageWidth && art.imageHeight ? `${art.imageWidth} / ${art.imageHeight}` : '4 / 3'
  return (
    <div className="flex justify-center bg-[var(--plate-mat)] p-2.5 ring-1 ring-[var(--plate-frame)]/25">
      {src && !failed ? (
        <img
          src={src}
          alt={`${art.artistZh}《${art.artworkTitleZh}》`}
          width={art.imageWidth}
          height={art.imageHeight}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className={`h-auto w-auto max-w-full object-contain ${className}`}
          style={{ aspectRatio: ratio }}
        />
      ) : (
        <div className={`grid w-full place-items-center text-xs text-mist ${className}`} style={{ aspectRatio: ratio }}>
          <span className="flex items-center gap-1.5">
            <ImageOff className="size-4" /> 画作图片暂缺
          </span>
        </div>
      )}
    </div>
  )
}
