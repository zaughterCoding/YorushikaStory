// 「考証図鑑」：双专辑逐轨对照图鉴（第 N 轨 艾米 ↔ 第 N 轨 艾尔玛），可搜索 / 按意象筛选，展开查看考据详情。
import { Headphones, MapPin, Mail, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Panel } from '../components/layout/Panel'
import { PERSPECTIVE_COLOR } from '../components/map/geo'
import { intertextsBySong, intertextualities, letters, locationById, locations, motifById, motifGraph, songs } from '../data'
import { useArchiveStore } from '../store/useArchiveStore'
import type { Song } from '../types'
import { Chip } from '../components/ui/Chip'
import { alpha } from '../theme'

const ALBUMS = {
  dakaboku: { ja: 'だから僕は音楽を辞めた', zh: '所以我放弃了音乐', who: 'amy' as const },
  elma: { ja: 'エルマ', zh: '艾尔玛', who: 'elma' as const },
}

export function ArchiveView() {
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
            <p className="font-serif text-base font-semibold" style={{ color: PERSPECTIVE_COLOR[ALBUMS[k].who] }}>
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
  const setPlayerOpen = useArchiveStore((s) => s.setPlayerOpen)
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
          <h3 className="font-serif text-base font-semibold text-foam">{song.titleJa}</h3>
          <span className="text-xs text-mist">{song.titleZh}</span>
          {song.isInstrumental && <span className="ml-auto rounded bg-veil/5 px-1.5 py-px text-[10px] text-mist">Inst.</span>}
        </div>
        <p className={`mt-1.5 text-xs leading-relaxed text-foam/70 ${open ? '' : 'line-clamp-2'}`}>{song.storySummaryZh}</p>
      </button>

      {open && (
        <div className="mt-3 space-y-2.5 border-t border-veil/10 pt-3 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {song.motifIds.map((id) => (
              <span key={id} className="rounded border border-veil/15 px-1.5 py-px font-serif text-[11px] text-foam/80">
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
              onClick={() => setPlayerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition hover:brightness-110"
              style={{ background: `${alpha(c, 0.13)}`, color: c }}
            >
              <Headphones className="size-3.5" /> 收听
            </button>
          </div>
        </div>
      )}
    </article>
  )
}
