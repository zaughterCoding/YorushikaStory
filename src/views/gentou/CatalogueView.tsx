// Part 4 · 画集图鉴：按两章分组陈列全部 25 幅画，附迷你色板条、版本徽章、纯音乐标记与一键播放。
import { Pause, Play } from 'lucide-react'
import { LanternPlate } from '../../components/gentou/LanternPlate'
import { InstrumentalMark, pad2, PLATE_NOTE, ReleaseBadge } from '../../components/gentou/PlateLabel'
import { GENTOU_CHAPTER_LABEL, gentouSongsByChapter } from '../../data'
import { playGentouSong, useGentouActiveSongId, useGentouPlaying, useGentouStore } from '../../store/useGentouStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import type { GentouChapter, GentouSong } from '../../types'

const CHAPTERS: GentouChapter[] = ['summer-portrait', 'dancing-animals']
const CHAPTER_NOTE: Record<GentouChapter, string> = {
  'summer-portrait': '十五幅盛夏画框，许多都从书页借来光影：从万叶和歌、格林童话到海明威与王尔德。',
  'dancing-animals': '以夏目漱石《梦十夜》为骨架的十夜梦境：《第一夜》由人声唱出，此后九夜皆为纯音乐。',
}

export function CatalogueView() {
  return (
    <div className="mx-auto max-w-6xl">
      <header>
        <p className="text-[11px] uppercase tracking-[0.3em] text-mist">Exhibition Catalogue · 画集图鉴</p>
        <h2 className="mt-1 font-serif text-2xl text-foam md:text-3xl">
          『<span lang="ja">幻燈</span>』全 25 幅
        </h2>
        <p className="mt-1.5 text-[11px] text-mist/80">{PLATE_NOTE}</p>
      </header>
      {CHAPTERS.map((c) => {
        const list = gentouSongsByChapter(c)
        const digital = list.filter((s) => s.releaseType === 'digital').length
        return (
          <section key={c} className="mt-10" aria-labelledby={`cat-${c}`}>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-veil/15 pb-2">
              <h3 id={`cat-${c}`} className="font-serif text-xl text-foam">
                第 {GENTOU_CHAPTER_LABEL[c].no} 章 · <span lang="ja">{GENTOU_CHAPTER_LABEL[c].ja}</span>
              </h3>
              <span className="text-xs text-mist">
                {list.length} 幅 · 数字版 {digital} · 画集限定 {list.length - digital}
              </span>
            </div>
            <p className="mt-2 text-[13px] text-mist">{CHAPTER_NOTE[c]}</p>
            <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {list.map((s) => (
                <CatalogueItem key={s.id} song={s} />
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

function CatalogueItem({ song }: { song: GentouSong }) {
  const showInGallery = useGentouStore((s) => s.showInGallery)
  const activeId = useGentouActiveSongId()
  const playing = useGentouPlaying(song.id)
  const toggle = usePlayerStore((s) => s.toggle)
  return (
    <li className="group">
      <button type="button" onClick={() => showInGallery(song.id)} className="block w-full text-left" aria-label={`在画廊中查看 ${song.titleJa}`}>
        <LanternPlate
          song={song}
          size="sm"
          active={song.id === activeId}
          isPlaying={playing}
          className="transition duration-500 group-hover:-translate-y-0.5"
        />
      </button>
      {/* 迷你色板条 */}
      <div className="mt-3 flex h-1.5 overflow-hidden rounded-full ring-1 ring-veil/10" aria-hidden>
        {song.palette.map((p) => (
          <span key={p} className="flex-1" style={{ background: p }} />
        ))}
      </div>
      <div className="mt-2 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="flex items-baseline gap-1.5">
            <span className="font-mono text-[10px] text-mist">{pad2(song.trackNumber)}</span>
            <span lang="ja" className="truncate font-serif text-sm text-foam">
              {song.titleJa}
            </span>
          </p>
          <p className="truncate text-[11px] text-mist">{song.titleZh}</p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            <ReleaseBadge song={song} />
            {song.isInstrumental && <InstrumentalMark />}
          </div>
        </div>
        <button
          type="button"
          onClick={() => (playing ? void toggle() : playGentouSong(song.id))}
          aria-label={`${playing ? '暂停' : '播放'} ${song.titleJa}`}
          className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border border-veil/15 text-foam/80 transition hover:border-accent hover:text-accent"
        >
          {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5 translate-x-px" />}
        </button>
      </div>
    </li>
  )
}
