// 「考証図鑑」：双专辑逐轨对照图鉴（第 N 轨 艾米 ↔ 第 N 轨 艾尔玛），可搜索 / 按意象筛选，展开查看考据详情。
// 手机（< md）：按专辑分组的 28 首单列清单，右侧按钮直接播放，点按条目展开简介与考据。
import { ChevronDown, Headphones, MapPin, Mail, Pause, Play, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Panel } from '../components/layout/Panel'
import { PERSPECTIVE_COLOR } from '../components/map/geo'
import { intertextsBySong, intertextualities, letters, locationById, locations, motifById, motifGraph, songs } from '../data'
import { useIsMobile } from '../hooks/useMediaQuery'
import { useArchiveStore } from '../store/useArchiveStore'
import { usePlayerStore } from '../store/usePlayerStore'
import { playSongOnMobile, Pill, ScrollChips } from './mobile/shared'
import type { Song } from '../types'
import { Chip } from '../components/ui/Chip'
import { alpha } from '../theme'

const ALBUMS = {
  dakaboku: { ja: 'だから僕は音楽を辞めた', zh: '所以我放弃了音乐', who: 'amy' as const },
  elma: { ja: 'エルマ', zh: '艾尔玛', who: 'elma' as const },
}

/** 搜索 / 意象 / 声乐筛选（桌面与手机共用） */
function useSongFilters() {
  const [q, setQ] = useState('')
  const [motif, setMotif] = useState('')
  const [instrumental, setInstrumental] = useState<'all' | 'vocal' | 'inst'>('all')
  const match = useMemo(() => {
    const kw = q.trim().toLowerCase()
    return (s: Song) =>
      (!kw || [s.titleJa, s.titleZh, s.storySummaryZh].some((t) => t.toLowerCase().includes(kw))) &&
      (!motif || s.motifIds.includes(motif)) &&
      (instrumental === 'all' || (instrumental === 'inst') === s.isInstrumental)
  }, [q, motif, instrumental])
  return { q, setQ, motif, setMotif, instrumental, setInstrumental, match }
}

export function ArchiveView() {
  return useIsMobile() ? <MobileArchiveView /> : <DesktopArchiveView />
}

function DesktopArchiveView() {
  const { q, setQ, motif, setMotif, instrumental, setInstrumental, match } = useSongFilters()

  const rows = useMemo(() => {
    const amy = songs.filter((s) => s.album === 'dakaboku')
    return amy
      .map((a) => ({ n: a.trackNumber, amy: a, elma: songs.find((s) => s.id === a.pairedSongId)! }))
      .filter((r) => match(r.amy) || match(r.elma))
  }, [match])

  const stats = [
    ['曲目', songs.length],
    ['书信·日记', letters.length],
    ['圣地', locations.length],
    ['互文', intertextualities.length],
    ['意象', motifGraph.nodes.length],
  ] as const

  return (
    <Panel
      title={
        <span className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          考証図鑑 · Archive
          <span className="flex gap-3 text-xs text-mist">
            {stats.map(([k, v]) => (
              <span key={k}>
                {k} <b className="font-medium text-foam">{v}</b>
              </span>
            ))}
          </span>
        </span>
      }
      bodyClassName="flex flex-col"
      className="lg:h-full lg:min-h-0"
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-veil/10 px-4 py-3">
        <label className="flex min-w-[200px] flex-1 items-center gap-2 rounded-lg border border-veil/10 bg-abyss/70 px-2.5 py-1.5 sm:max-w-xs">
          <Search className="size-4 text-mist" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索曲名 / 中文名 / 故事" className="w-full bg-transparent text-sm text-foam placeholder:text-mist/60 focus:outline-none" />
        </label>
        <select value={motif} onChange={(e) => setMotif(e.target.value)} className="rounded-lg border border-veil/10 bg-abyss/80 px-2.5 py-1.5 text-xs text-foam" aria-label="按意象筛选">
          <option value="">全部意象</option>
          {motifGraph.nodes.map((m) => (
            <option key={m.id} value={m.id}>
              {m.labelJa}（{m.labelZh}）
            </option>
          ))}
        </select>
        <div className="flex gap-1.5">
          <Chip on={instrumental === 'all'} onClick={() => setInstrumental('all')}>
            全部
          </Chip>
          <Chip on={instrumental === 'vocal'} onClick={() => setInstrumental('vocal')}>
            歌曲
          </Chip>
          <Chip on={instrumental === 'inst'} onClick={() => setInstrumental('inst')}>
            纯音乐
          </Chip>
        </div>
      </div>

      {/* 专辑表头 */}
      <div className="hidden grid-cols-[1fr_44px_1fr] gap-3 px-4 pt-3 md:grid">
        {(['dakaboku', 'elma'] as const).map((k, i) => (
          <div key={k} className={`rounded-lg px-3 py-2 ${i === 1 ? 'col-start-3' : ''}`} style={{ background: `${alpha(PERSPECTIVE_COLOR[ALBUMS[k].who], 0.08)}` }}>
            <p lang="ja" className="font-serif text-base font-semibold" style={{ color: PERSPECTIVE_COLOR[ALBUMS[k].who] }}>
              『{ALBUMS[k].ja}』
            </p>
            <p className="text-[11px] text-mist">
              {ALBUMS[k].zh} · {ALBUMS[k].who === 'amy' ? '艾米视角 · 书信' : '艾尔玛视角 · 日记'}
            </p>
          </div>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-3">
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.n} className="grid gap-2 md:grid-cols-[1fr_44px_1fr] md:gap-3">
              <SongCard song={r.amy} dim={!match(r.amy)} />
              <div className="hidden flex-col items-center justify-center md:flex">
                <span className="font-display text-xl text-foam/70">{String(r.n).padStart(2, '0')}</span>
                <span className="h-full w-px bg-gradient-to-b from-amy/40 to-elma/40" />
              </div>
              <SongCard song={r.elma} dim={!match(r.elma)} />
            </li>
          ))}
          {!rows.length && <li className="py-10 text-center text-sm text-mist">没有匹配的曲目</li>}
        </ul>
      </div>
    </Panel>
  )
}

function SongCard({ song, dim }: { song: Song; dim: boolean }) {
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  const selectSong = useArchiveStore((s) => s.selectSong)
  const focusSong = useArchiveStore((s) => s.focusSong)
  const setView = useArchiveStore((s) => s.setView)
  const isPlaying = usePlayerStore((s) => s.playing && s.loadedSongId === song.id)
  const c = PERSPECTIVE_COLOR[song.perspective]
  const open = song.id === activeSongId
  const inter = intertextsBySong(song.id)
  const mentions = letters.filter((l) => l.relatedSongIds.includes(song.id))

  return (
    <article
      className={`rounded-xl border p-3.5 transition ${dim ? 'opacity-30' : ''} ${open ? 'bg-veil/[0.05]' : 'hover:bg-veil/[0.03]'}`}
      style={{ borderColor: open ? `${alpha(c, 0.6)}` : alpha('var(--color-veil)', 0.1), boxShadow: open ? `0 0 26px -12px ${c}` : undefined }}
    >
      <button onClick={() => selectSong(open ? null : song.id)} className="w-full text-left" aria-expanded={open}>
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-[11px] md:hidden" style={{ color: c }}>
            {String(song.trackNumber).padStart(2, '0')}
          </span>
          <h3 lang="ja" className="font-serif text-base font-semibold text-foam">{song.titleJa}</h3>
          <span className="text-xs text-mist">{song.titleZh}</span>
          {song.isInstrumental && <span className="ml-auto rounded bg-veil/5 px-1.5 py-px text-[10px] text-mist">Inst.</span>}
        </div>
        <p className={`mt-1.5 text-xs leading-relaxed text-foam/70 ${open ? '' : 'line-clamp-2'}`}>{song.storySummaryZh}</p>
      </button>

      {open && (
        <div className="mt-3 space-y-2.5 border-t border-veil/10 pt-3 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {song.motifIds.map((id) => (
              <span lang="ja" key={id} className="rounded border border-veil/15 px-1.5 py-px font-serif text-[11px] text-foam/80">
                # {motifById.get(id)!.labelJa}
              </span>
            ))}
          </div>
          <p className="flex items-start gap-1.5 text-foam/70">
            <MapPin className="mt-px size-3.5 shrink-0" style={{ color: c }} />
            {song.locationIds.map((id) => locationById.get(id)!.nameZh).join(' · ')}
          </p>
          {inter.length > 0 && (
            <p className="text-foam/70">
              <span className="text-amy">互文</span>：{inter.map((i) => i.titleZh.split('：')[0]).join(' / ')}
            </p>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            {mentions.length > 0 && (
              <button
                onClick={() => {
                  focusSong(song.id)
                  setView('letters')
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-veil/15 px-2.5 py-1 text-foam/85 transition hover:bg-veil/5"
              >
                <Mail className="size-3.5" /> 在时空书信中查看（{mentions.length}）
              </button>
            )}
            <button
              onClick={() => playSongOnMobile(song.id)}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition hover:brightness-110"
              style={{ background: `${alpha(c, 0.13)}`, color: c }}
            >
              {isPlaying ? <Pause className="size-3.5 fill-current" /> : <Headphones className="size-3.5" />} {isPlaying ? '暂停' : '收听'}
            </button>
          </div>
        </div>
      )}
    </article>
  )
}

/* —————————————— 手机版 —————————————— */

function MobileArchiveView() {
  const { q, setQ, motif, setMotif, instrumental, setInstrumental, match } = useSongFilters()
  const groups = (['dakaboku', 'elma'] as const).map((k) => ({ k, items: songs.filter((s) => s.album === k && match(s)) }))
  const total = groups.reduce((n, g) => n + g.items.length, 0)

  return (
    <div>
      <h2 className="font-serif text-lg text-foam">
        考証図鑑 <span className="text-sm text-mist">· {total} / {songs.length} 首</span>
      </h2>
      <label className="mt-3 flex h-11 items-center gap-2 rounded-xl border border-veil/10 bg-deep/70 px-3">
        <Search className="size-4 shrink-0 text-mist" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="搜索曲名 / 中文名 / 故事"
          className="w-full bg-transparent text-[15px] text-foam placeholder:text-mist/60 focus:outline-none"
        />
      </label>
      <div className="mt-2.5 space-y-2">
        <ScrollChips>
          <Pill on={instrumental === 'all'} onClick={() => setInstrumental('all')}>
            全部
          </Pill>
          <Pill on={instrumental === 'vocal'} onClick={() => setInstrumental('vocal')}>
            歌曲
          </Pill>
          <Pill on={instrumental === 'inst'} onClick={() => setInstrumental('inst')}>
            纯音乐
          </Pill>
          <span className="mx-1 w-px shrink-0 self-stretch bg-veil/10" />
          {motifGraph.nodes.map((m) => (
            <Pill key={m.id} on={motif === m.id} onClick={() => setMotif(motif === m.id ? '' : m.id)}>
              # {m.labelJa}
            </Pill>
          ))}
        </ScrollChips>
      </div>

      {groups.map(({ k, items }) =>
        items.length ? (
          <section key={k} className="mt-5">
            <h3 className="mb-2 flex items-baseline gap-2 px-1">
              <span lang="ja" className="font-serif text-base font-semibold" style={{ color: PERSPECTIVE_COLOR[ALBUMS[k].who] }}>
                『{ALBUMS[k].ja}』
              </span>
              <span className="truncate text-[11px] text-mist">{ALBUMS[k].who === 'amy' ? '艾米视角' : '艾尔玛视角'}</span>
            </h3>
            <ul className="glass-panel divide-y divide-veil/[0.07] overflow-hidden">
              {items.map((s) => (
                <MobileSongRow key={s.id} song={s} />
              ))}
            </ul>
          </section>
        ) : null,
      )}
      {!total && <p className="py-10 text-center text-sm text-mist">没有匹配的曲目</p>}
    </div>
  )
}

function MobileSongRow({ song }: { song: Song }) {
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  const selectSong = useArchiveStore((s) => s.selectSong)
  const focusSong = useArchiveStore((s) => s.focusSong)
  const setView = useArchiveStore((s) => s.setView)
  const isPlaying = usePlayerStore((s) => s.playing && s.loadedSongId === song.id)
  const c = PERSPECTIVE_COLOR[song.perspective]
  const open = song.id === activeSongId
  const mentions = letters.filter((l) => l.relatedSongIds.includes(song.id))
  const inter = intertextsBySong(song.id)

  return (
    <li className={open ? 'bg-veil/[0.04]' : ''}>
      <div className="flex items-center gap-1 pr-2">
        <button onClick={() => selectSong(open ? null : song.id)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-3.5 text-left">
          <span className="w-5 shrink-0 text-center font-mono text-xs" style={{ color: c }}>
            {String(song.trackNumber).padStart(2, '0')}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline gap-2">
              <span lang="ja" className="truncate font-serif text-[15px] font-semibold text-foam">{song.titleJa}</span>
              {song.isInstrumental && <span className="shrink-0 rounded bg-veil/5 px-1 text-[10px] text-mist">Inst.</span>}
            </span>
            <span className="block truncate text-xs text-mist">{song.titleZh}</span>
          </span>
          <ChevronDown className={`size-4 shrink-0 text-mist transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        <button
          onClick={() => playSongOnMobile(song.id)}
          aria-label={isPlaying ? `暂停 ${song.titleJa}` : `播放 ${song.titleJa}`}
          className="grid size-10 shrink-0 place-items-center rounded-full transition active:scale-95"
          style={{ background: alpha(c, 0.12), color: c }}
        >
          {isPlaying ? <Pause className="size-4 fill-current" /> : <Play className="size-4 translate-x-px fill-current" />}
        </button>
      </div>
      {open && (
        <div className="space-y-2.5 px-3.5 pb-4 pl-[46px] text-xs">
          <p className="text-[13px] leading-relaxed text-foam/80">{song.storySummaryZh}</p>
          <div className="flex flex-wrap gap-1.5">
            {song.motifIds.map((id) => (
              <span lang="ja" key={id} className="rounded border border-veil/15 px-1.5 py-px font-serif text-[11px] text-foam/80">
                # {motifById.get(id)!.labelJa}
              </span>
            ))}
          </div>
          <p className="flex items-start gap-1.5 text-foam/70">
            <MapPin className="mt-px size-3.5 shrink-0" style={{ color: c }} />
            {song.locationIds.map((id) => locationById.get(id)!.nameZh).join(' · ')}
          </p>
          {inter.length > 0 && (
            <p className="text-foam/70">
              <span className="text-amy">互文</span>：{inter.map((i) => i.titleZh.split('：')[0]).join(' / ')}
            </p>
          )}
          {mentions.length > 0 && (
            <button
              onClick={() => {
                focusSong(song.id)
                setView('letters')
                window.scrollTo({ top: 0 })
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-veil/15 px-3 text-foam/85 active:bg-veil/5"
            >
              <Mail className="size-3.5" /> 在时空书信中查看（{mentions.length}）
            </button>
          )}
        </div>
      )}
    </li>
  )
}
