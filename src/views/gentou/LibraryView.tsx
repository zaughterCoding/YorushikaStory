// Part 4 · 文学书架：陈列 14 部文学原著，像一排藏书票 / 书封。
// 底部曲目芯片可一键跳回「画廊漫游」并聚焦、播放对应画作。
import { motion } from 'framer-motion'
import { Play } from 'lucide-react'
import { pad2 } from '../../components/gentou/PlateLabel'
import { gentouLiteraryWorks, gentouSongById } from '../../data'
import { playGentouSong, useGentouStore } from '../../store/useGentouStore'
import type { LiteraryRegion, LiteraryWork } from '../../types'
import { useState } from 'react'

type RegionFilter = 'all' | LiteraryRegion

const REGION_LABEL: Record<LiteraryRegion, { zh: string; en: string }> = {
  japan: { zh: '日本文学', en: 'Japanese' },
  world: { zh: '世界文学', en: 'World' },
}

export function LibraryView() {
  const [region, setRegion] = useState<RegionFilter>('all')
  const works = gentouLiteraryWorks.filter((w) => region === 'all' || w.region === region)
  const count = (r: RegionFilter) => gentouLiteraryWorks.filter((w) => r === 'all' || w.region === r).length
  return (
    <div className="mx-auto max-w-6xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.3em] text-mist">Literary Library · 文学书架</p>
          <h2 className="mt-1 font-serif text-2xl text-foam md:text-3xl">画框背后的 {gentouLiteraryWorks.length} 本书</h2>
          <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-mist">
            从《万叶集》到《献给阿尔吉侬的花束》，画集《幻燈》中的许多画框都从书页里借来光影。
          </p>
        </div>
        <div role="radiogroup" aria-label="地域筛选" className="flex rounded-full border border-veil/12 p-0.5">
          {(['all', 'japan', 'world'] as RegionFilter[]).map((r) => {
            const on = region === r
            return (
              <button
                key={r}
                role="radio"
                aria-checked={on}
                onClick={() => setRegion(r)}
                className={`rounded-full px-3 py-1 text-xs transition ${on ? 'bg-foam text-abyss' : 'text-foam/70 hover:text-foam'}`}
              >
                {r === 'all' ? '全部' : REGION_LABEL[r].zh} {count(r)}
              </button>
            )
          })}
        </div>
      </header>
      <ul className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {works.map((w, i) => (
          <motion.li key={w.id} data-anchor={`lit-${w.id}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: Math.min(i, 8) * 0.04 }}>
            <Bookplate work={w} />
          </motion.li>
        ))}
      </ul>
    </div>
  )
}

/** 藏书票：双线内框 + 书名 + 金句 + n-buna 转译 + 曲目芯片 */
function Bookplate({ work }: { work: LiteraryWork }) {
  const showInGallery = useGentouStore((s) => s.showInGallery)
  const songs = work.relatedSongIds.map((id) => gentouSongById.get(id)).filter((s) => !!s)
  const lead = songs[0]
  const tone = lead?.palette[1] ?? 'var(--color-accent)'
  return (
    <article className="flex h-full flex-col bg-parchment/80 p-2 shadow-[0_22px_40px_-30px_rgb(0_0_0/0.55)] [[data-theme=dark]_&]:bg-deep/85">
      <div className="flex flex-1 flex-col border border-veil/15 p-4 outline outline-1 outline-offset-[-6px] outline-veil/10 md:p-5">
        <div className="flex items-center justify-between gap-2 text-[10px] tracking-[0.25em] text-mist">
          <span>EX LIBRIS · {REGION_LABEL[work.region].en.toUpperCase()}</span>
          <span className="h-2 w-8 rounded-full" style={{ background: `linear-gradient(90deg, ${lead?.palette.join(', ') ?? tone})` }} />
        </div>
        <h3 className="mt-3 font-serif text-xl leading-snug text-foam">{work.workTitleZh}</h3>
        <p className="mt-0.5 font-display text-sm italic text-mist">{work.workTitleOriginal}</p>
        <p className="mt-2 text-xs text-foam/75">
          {work.authorZh}
          {work.authorOriginal !== work.authorZh && <span className="text-mist"> · {work.authorOriginal}</span>}
          <span className="text-mist"> · {work.era}</span>
        </p>
        <blockquote className="mt-4 border-l-2 pl-3 font-serif text-[13px] leading-relaxed text-foam/85" style={{ borderColor: tone }}>
          「{work.originalQuoteZh}」
        </blockquote>
        <p className="mt-4 text-[10px] tracking-[0.25em] text-accent">n-buna 的转译</p>
        <p className="mt-1 flex-1 text-[13px] leading-relaxed text-foam/75">{work.nbunaReframingZh}</p>
        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-veil/10 pt-3">
          {songs.map((s) => (
            <span key={s.id} className="inline-flex items-center overflow-hidden rounded-full border border-veil/15 text-xs">
              <button
                type="button"
                onClick={() => showInGallery(s.id)}
                className="inline-flex items-center gap-1.5 py-0.5 pl-1 pr-2 text-foam/85 transition hover:bg-veil/5"
                title="在画廊中查看"
              >
                <span className="flex h-3 w-5 overflow-hidden rounded-full">
                  {s.palette.map((p) => (
                    <span key={p} className="flex-1" style={{ background: p }} />
                  ))}
                </span>
                <span className="font-mono text-[10px] text-mist">{pad2(s.trackNumber)}</span>
                <span lang="ja" className="font-serif">
                  {s.titleJa}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  showInGallery(s.id)
                  playGentouSong(s.id)
                }}
                aria-label={`在画廊中播放 ${s.titleJa}`}
                className="border-l border-veil/15 px-1.5 py-1 text-mist transition hover:text-accent"
              >
                <Play className="size-3" />
              </button>
            </span>
          ))}
        </div>
      </div>
    </article>
  )
}
