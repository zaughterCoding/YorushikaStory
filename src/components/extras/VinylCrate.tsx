// 7 寸黑胶单曲架：每张单曲是一只正方形纸质封套，黑胶藏在封套里。
// 悬停 / 键盘聚焦时唱片从封套右侧滑出约 30%，选中（正放在唱机上）时滑出约 45% 并带一圈封套色描边。
// 桌面端：两列纵向浏览；手机端（< md）：原生 snap-x 横滑挑片。
import { AudioLines } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { EXTRA_CATEGORY_LABEL, extraSongs } from '../../data'
import { crateFor, useExtraPlaying, useExtrasActiveSongId, useExtrasStore } from '../../store/useExtrasStore'
import type { ExtraSong } from '../../types'
import { SleeveCover } from './SleeveCover'
import { VinylDisc } from './VinylDisc'
import { catalogNo } from './meta'

export function VinylCrate() {
  const filter = useExtrasStore((s) => s.crateFilter)
  const activeId = useExtrasActiveSongId()
  const songs = crateFor(filter)
  const railRef = useRef<HTMLUListElement>(null)

  // 手机横滑：选中的单曲自动滑到可视区
  useEffect(() => {
    const rail = railRef.current
    if (!rail || rail.scrollWidth <= rail.clientWidth) return
    const el = rail.querySelector<HTMLElement>(`[data-song="${activeId}"]`)
    if (!el) return
    const left = el.offsetLeft - (rail.clientWidth - el.clientWidth) / 2
    rail.scrollTo({ left, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [activeId, filter])

  return (
    <section aria-label="7 寸黑胶单曲架" className="glass-panel p-3 md:p-4 lg:p-5">
      <header className="mb-3 flex items-baseline justify-between gap-2 px-1">
        <h2 className="font-serif text-[15px] font-semibold text-foam">
          单曲架
          <span lang="ja" className="ml-2 text-[11px] font-normal text-mist">
            7inch シングル棚
          </span>
        </h2>
        <span className="font-mono text-[10.5px] tracking-wider text-mist">
          {songs.length} / {extraSongs.length} SLEEVES
        </span>
      </header>
      <ul
        ref={railRef}
        role="listbox"
        aria-label="挑选一张单曲放上唱机"
        className="-mx-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:gap-x-4 md:gap-y-5 md:overflow-visible md:px-0 md:pb-0"
      >
        {songs.map((s) => (
          <CrateSlot key={s.id} song={s} active={s.id === activeId} />
        ))}
      </ul>
    </section>
  )
}

function CrateSlot({ song, active }: { song: ExtraSong; active: boolean }) {
  const focusSong = useExtrasStore((s) => s.focusSong)
  const playing = useExtraPlaying(song.id)
  const [, main] = song.sleevePalette
  return (
    <li data-song={song.id} role="option" aria-selected={active} className="w-[64vw] max-w-[260px] shrink-0 snap-center md:w-auto md:max-w-none">
      <button
        onClick={() => focusSong(song.id)}
        className="group block w-full text-left outline-none"
        aria-label={`${song.titleJa}（${song.titleZh}）· ${song.releaseDate} · ${EXTRA_CATEGORY_LABEL[song.category].zh}`}
      >
        {/* 封套 69% 宽，右侧留出唱片滑出的空间 */}
        <div className="relative aspect-[1.45/1]">
          <div
            className={`absolute left-[2%] top-[4%] aspect-square w-[64%] transition-[translate,rotate] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
              active
                ? 'translate-x-[45%] rotate-[24deg]'
                : 'translate-x-[12%] rotate-[4deg] group-hover:translate-x-[32%] group-hover:rotate-[14deg] group-focus-visible:translate-x-[32%] group-focus-visible:rotate-[14deg]'
            }`}
          >
            <VinylDisc song={song} className={`drop-shadow-[0_6px_10px_rgba(0,0,0,0.28)] ${playing ? 'vinyl-spin is-spinning' : ''}`} />
          </div>
          <div
            className={`absolute left-0 top-0 aspect-square w-[69%] overflow-hidden rounded-[3px] transition duration-300 motion-reduce:transition-none ${
              active ? '-translate-y-0.5' : 'group-hover:-translate-y-0.5'
            }`}
            style={{
              boxShadow: active
                ? `0 0 0 2px ${main}, 0 14px 26px -14px rgba(0,0,0,0.55)`
                : '0 1px 0 rgba(255,255,255,0.4) inset, 0 10px 22px -14px rgba(0,0,0,0.5)',
            }}
          >
            <SleeveCover song={song} />
          </div>
          {playing && (
            <span className="absolute right-1 top-1 flex items-center gap-1 rounded-full bg-[var(--vinyl)] px-1.5 py-0.5 text-[10px] text-[var(--lamp)]">
              <AudioLines className="size-3" /> ON AIR
            </span>
          )}
        </div>
        <div className="mt-2 flex items-baseline gap-2 pr-1">
          <span className="shrink-0 font-mono text-[10px] tracking-wider text-mist">{catalogNo(song)}</span>
          <span lang="ja" className={`min-w-0 truncate font-serif text-[14px] font-semibold ${active ? 'text-foam' : 'text-foam/85'}`}>
            {song.titleJa}
          </span>
        </div>
        <p className="truncate pr-1 text-[11px] text-mist">
          {song.releaseDate.replaceAll('-', '.')} · {EXTRA_CATEGORY_LABEL[song.category].short}
        </p>
      </button>
    </li>
  )
}
