// 唱片内页卡（Liner Notes）+ 影视 / 动画联动签（Tie-in Card）。
import { Clapperboard, Disc3, Mic2 } from 'lucide-react'
import { EXTRA_CATEGORY_LABEL, extraSongById } from '../../data'
import { useExtrasStore } from '../../store/useExtrasStore'
import type { ExtraSong } from '../../types'
import { SleeveCover } from './SleeveCover'
import { catalogNo, labelColor } from './meta'

const fmtDate = (d: string) => {
  const [y, m, day] = d.split('-').map(Number)
  return `${y} 年 ${m} 月 ${day} 日`
}

export function LinerNotes({ song }: { song: ExtraSong }) {
  const focusSong = useExtrasStore((s) => s.focusSong)
  const accent = labelColor(song)
  return (
    <article aria-label="唱片内页" className="glass-panel p-4 lg:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-full border border-veil/15 px-2 py-0.5 text-[10.5px] tracking-wider text-mist">
          <Disc3 className="size-3" />
          暂未收录专辑 · 拾遗馆藏
        </span>
        <span className="rounded-full px-2 py-0.5 text-[10.5px] tracking-wider" style={{ color: accent, background: `color-mix(in oklab, ${accent} 12%, transparent)` }}>
          {EXTRA_CATEGORY_LABEL[song.category].zh}
        </span>
        <span className="ml-auto font-mono text-[10.5px] tracking-wider text-mist">{catalogNo(song)}</span>
      </div>

      <h2 lang="ja" className="mt-3 font-serif text-[24px] font-semibold leading-tight text-foam max-sm:text-[21px] lg:text-[28px]">
        {song.titleJa}
      </h2>
      <p className="mt-0.5 text-sm text-mist">
        {song.titleZh}
        <span className="mx-1.5 opacity-50">·</span>
        <time dateTime={song.releaseDate}>{fmtDate(song.releaseDate)} 发行</time>
      </p>

      {song.quoteJa && (
        <blockquote className="mt-4 border-l-2 pl-3" style={{ borderColor: accent }}>
          <p lang="ja" className="font-serif text-[15px] leading-relaxed text-foam">
            「{song.quoteJa}」
          </p>
          {song.quoteZh && <p className="mt-1 text-[12.5px] leading-relaxed text-mist">{song.quoteZh}</p>}
        </blockquote>
      )}

      <section className="mt-4">
        <h3 className="text-[11px] tracking-[0.2em] text-mist">音乐背景</h3>
        <p className="mt-1 text-[13.5px] leading-[1.9] text-foam/80">{song.storySummaryZh}</p>
      </section>

      <section className="mt-4 rounded-xl bg-veil/[0.035] px-3.5 py-3">
        <h3 className="flex items-center gap-1.5 text-[11px] tracking-[0.2em] text-mist">
          <Mic2 className="size-3" /> LINER NOTES · 策展短评
        </h3>
        <p className="mt-1.5 font-serif text-[13.5px] leading-[1.95] text-foam/85">{song.linerNoteZh}</p>
      </section>

      {song.relatedSongIds.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-mist">同架呼应</span>
          {song.relatedSongIds.map((rid) => {
            const r = extraSongById.get(rid)
            return (
              r && (
                <button
                  key={rid}
                  onClick={() => focusSong(rid)}
                  className="flex items-center gap-1.5 rounded-full border border-veil/10 py-0.5 pl-0.5 pr-2 text-[11.5px] transition hover:bg-veil/5"
                >
                  <span className="size-4 overflow-hidden rounded-[2px]">
                    <SleeveCover song={r} mini />
                  </span>
                  <span lang="ja" className="font-serif text-foam">
                    {r.titleJa}
                  </span>
                </button>
              )
            )
          })}
        </div>
      )}
    </article>
  )
}

/** 影视 / 动画联动签：像一张夹在封套里的电影票根 */
export function TieInCard({ song }: { song: ExtraSong }) {
  const t = song.tieIn
  if (!t) return null
  const [, main, dot] = song.sleevePalette
  const tribute = song.category === 'tribute_cover'
  return (
    <aside aria-label={tribute ? '致敬出处' : '影视 / 动画联动签'} className="glass-panel relative overflow-hidden p-0">
      <div className="flex">
        {/* 票根左缘：封套色竖条 + 打孔 */}
        <div className="relative w-2.5 shrink-0" style={{ background: `linear-gradient(180deg, ${main}, ${dot})` }} />
        <div className="min-w-0 flex-1 border-r border-dashed border-veil/15 p-4 lg:p-5">
          <p className="flex items-center gap-1.5 text-[11px] tracking-[0.2em] text-mist">
            <Clapperboard className="size-3.5" />
            {tribute ? 'TRIBUTE · 致敬出处' : 'TIE-IN · 联动作品'}
          </p>
          <p lang="ja" className="mt-1.5 font-serif text-[16px] font-semibold leading-snug text-foam">
            {t.workTitleJa}
          </p>
          <p className="text-[12.5px] text-mist">{t.workTitleZh}</p>
          <p className="mt-2 inline-block rounded-md px-2 py-0.5 text-[11.5px] font-medium" style={{ color: 'var(--color-foam)', background: `color-mix(in oklab, ${main} 16%, transparent)` }}>
            {t.roleZh}
          </p>
          <p className="mt-2.5 text-[13px] leading-[1.85] text-foam/80">{t.connectionZh}</p>
        </div>
        <div className="flex w-[64px] shrink-0 flex-col items-center justify-center gap-2 px-2 text-center">
          <span className="font-mono text-[9.5px] tracking-widest text-mist [writing-mode:vertical-rl]">ADMIT ONE</span>
          <span className="font-mono text-[11px] font-semibold text-foam">{song.year}</span>
        </div>
      </div>
    </aside>
  )
}
