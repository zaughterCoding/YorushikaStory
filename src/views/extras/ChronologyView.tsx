// Part 6 子视图「发行年表」：按年份倒序（最新在上）排列的线性单曲年表。
// 每条：精确日期、迷你 7 寸封套、联动标签、一键播放；点击条目把这张单曲放回「黑胶试听」的唱机上。
import { AudioLines, Disc3, Pause, Play } from 'lucide-react'
import { EXTRA_CATEGORY_LABEL, extraSongsByYear, extraYears } from '../../data'
import { SleeveCover } from '../../components/extras/SleeveCover'
import { catalogNo, labelColor } from '../../components/extras/meta'
import { toggleExtraSong, useExtraPlaying, useExtrasActiveSongId, useExtrasStore } from '../../store/useExtrasStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import type { ExtraSong } from '../../types'

const YEARS_DESC = [...extraYears].reverse()
const FIRST = extraYears[0]
const LAST = extraYears[extraYears.length - 1]

export function ChronologyView() {
  const total = YEARS_DESC.reduce((n, y) => n + extraSongsByYear(y).length, 0)
  return (
    <div className="mx-auto max-w-4xl">
      <header>
        <p className="font-mono text-[11px] tracking-[0.3em] text-accent">CHRONOLOGICAL INDEX</p>
        <h1 className="mt-1 font-serif text-2xl font-semibold text-foam max-md:text-xl">
          发行年表 <span lang="ja" className="ml-1 text-base font-normal text-mist">リリース年表</span>
        </h1>
        <p className="mt-1 text-sm text-mist">
          {FIRST}–{LAST} · {YEARS_DESC.length} 个年份 · {total} 张未收录单曲，最新发行在最上方。
        </p>
      </header>

      <ol className="mt-6 space-y-8">
        {YEARS_DESC.map((year) => (
          <li key={year} aria-label={`${year} 年`}>
            <div className="flex items-baseline gap-3">
              <h2 className="font-mono text-3xl font-semibold tracking-tight text-foam max-md:text-2xl">{year}</h2>
              <span className="h-px flex-1 bg-veil/10" />
              <span className="font-mono text-[11px] tracking-wider text-mist">{extraSongsByYear(year).length} SINGLE{extraSongsByYear(year).length > 1 ? 'S' : ''}</span>
            </div>
            {/* 年内也按日期倒序 */}
            <ol className="relative mt-3 space-y-2.5 border-l border-veil/10 pl-5 md:ml-3 md:pl-7">
              {[...extraSongsByYear(year)].reverse().map((s) => (
                <Entry key={s.id} song={s} />
              ))}
            </ol>
          </li>
        ))}
      </ol>
    </div>
  )
}

function Entry({ song }: { song: ExtraSong }) {
  const activeId = useExtrasActiveSongId()
  const playing = useExtraPlaying(song.id)
  const mounted = usePlayerStore((s) => !!s.tracks[song.id])
  const showOnTurntable = useExtrasStore((s) => s.showOnTurntable)
  const active = activeId === song.id
  const dot = labelColor(song)
  const [, mm, dd] = song.releaseDate.split('-')
  return (
    <li className="relative">
      {/* 时间轴节点 */}
      <span
        aria-hidden
        className="absolute -left-[25px] top-6 size-2.5 rounded-full ring-4 ring-abyss md:-left-[33px]"
        style={{ background: active ? dot : 'var(--color-mist)' }}
      />
      <div className={`glass-panel flex items-center gap-3 p-3 transition md:gap-4 md:p-3.5 ${active ? 'ring-1 ring-veil/20' : ''}`}>
        <time dateTime={song.releaseDate} className="w-12 shrink-0 text-center font-mono leading-tight text-foam max-sm:w-10">
          <span className="block text-[17px] font-semibold max-sm:text-[15px]">
            {mm}.{dd}
          </span>
          <span className="block text-[10px] tracking-wider text-mist">{catalogNo(song)}</span>
        </time>
        <button onClick={() => showOnTurntable(song.id)} className="group flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`把《${song.titleJa}》放上唱机`}>
          <span className="size-14 shrink-0 overflow-hidden rounded-[3px] shadow-[0_6px_14px_-8px_rgba(0,0,0,0.6)] transition group-hover:-translate-y-0.5 max-sm:size-12">
            <SleeveCover song={song} mini />
          </span>
          <span className="min-w-0">
            <span lang="ja" className="block truncate font-serif text-[16px] font-semibold text-foam max-sm:text-[15px]">
              {song.titleJa}
              <span lang="zh" className="ml-2 font-sans text-xs font-normal text-mist max-sm:hidden">
                {song.titleZh}
              </span>
            </span>
            <span className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full px-2 py-px text-[10.5px]" style={{ color: dot, background: `color-mix(in oklab, ${dot} 13%, transparent)` }}>
                {EXTRA_CATEGORY_LABEL[song.category].short}
              </span>
              {song.tieIn && (
                <span className="truncate text-[11.5px] text-mist max-sm:max-w-[150px]">
                  {song.tieIn.workTitleZh} · {song.tieIn.roleZh}
                </span>
              )}
            </span>
          </span>
        </button>
        {active && (
          <span className="flex items-center gap-1 text-[10.5px] text-mist max-md:hidden">
            {playing ? <AudioLines className="size-3.5 text-accent" /> : <Disc3 className="size-3.5" />}
            {playing ? '播放中' : '唱机上'}
          </span>
        )}
        <button
          onClick={() => toggleExtraSong(song.id)}
          aria-label={playing ? `暂停《${song.titleJa}》` : mounted ? `播放《${song.titleJa}》` : `为《${song.titleJa}》挂载音源`}
          title={mounted ? undefined : '尚未挂载本地音源：打开播放器选择音频文件'}
          className={`grid size-10 shrink-0 place-items-center rounded-full transition ${playing ? 'bg-[var(--vinyl)] text-[var(--lamp)]' : 'border border-veil/15 text-foam hover:bg-veil/[0.06]'}`}
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
        </button>
      </div>
    </li>
  )
}
