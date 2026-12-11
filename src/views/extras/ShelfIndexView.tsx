// Part 6 临时单曲索引：Phase 1 开放展厅时的最小可用视图（单曲清单 + 一键试听），
// Phase 2 / 3 由「黑胶试听」「联动与出处」「发行年表」正式视图替换。
import { Pause, Play } from 'lucide-react'
import { EXTRA_CATEGORY_LABEL, extraSongs } from '../../data'
import { toggleExtraSong, useExtraPlaying, useExtrasActiveSongId, useExtrasStore } from '../../store/useExtrasStore'
import type { ExtraSong } from '../../types'

function Row({ song, active }: { song: ExtraSong; active: boolean }) {
  const playing = useExtraPlaying(song.id)
  const [base, main, dot] = song.sleevePalette
  return (
    <li>
      <div
        className={`flex items-center gap-4 rounded-xl border px-3 py-3 transition-colors ${active ? 'border-veil/20 bg-veil/[0.06]' : 'border-veil/10 hover:bg-veil/[0.03]'}`}
      >
        <button
          onClick={() => useExtrasStore.getState().focusSong(song.id)}
          className="relative size-12 shrink-0 rounded-sm shadow-sm"
          style={{ background: base }}
          aria-label={`选中 ${song.titleJa}`}
        >
          <span className="absolute inset-x-2 top-1/2 h-1 -translate-y-1/2" style={{ background: main }} />
          <span className="absolute bottom-1.5 right-1.5 size-1.5 rounded-full" style={{ background: dot }} />
        </button>
        <div className="min-w-0 flex-1">
          <p lang="ja" className="truncate font-serif text-base font-semibold text-foam">
            {song.titleJa}
          </p>
          <p className="truncate text-xs text-mist">
            {song.releaseDate} · {EXTRA_CATEGORY_LABEL[song.category].zh} · {song.tieIn?.workTitleZh ?? "原创单曲"}
          </p>
        </div>
        <button
          onClick={() => toggleExtraSong(song.id)}
          className="grid size-9 shrink-0 place-items-center rounded-full border border-veil/15 text-foam hover:bg-veil/[0.06]"
          aria-label={playing ? '暂停' : '试听'}
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
        </button>
      </div>
    </li>
  )
}

export function ShelfIndexView() {
  const activeId = useExtrasActiveSongId()
  return (
    <section className="mx-auto max-w-3xl">
      <p className="text-[11px] tracking-[0.3em] text-mist">PART 06 · YORUSHIKA EXTRAS</p>
      <h1 lang="ja" className="mt-1 font-serif text-3xl font-semibold text-foam">
        拾遺館
      </h1>
      <p className="mt-2 text-sm text-mist">没有收进专辑的 {extraSongs.length} 首单曲，按发行日期排列。唱机与单曲架正在布展中。</p>
      <ul className="mt-6 space-y-2">
        {extraSongs.map((s) => (
          <Row key={s.id} song={s} active={s.id === activeId} />
        ))}
      </ul>
    </section>
  )
}
