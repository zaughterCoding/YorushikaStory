// 播放器浮窗：B 站 iframe 迷你播放 / 本地音频（File API，纯本地不上传）+ Web Audio 音波。
import { AnimatePresence, motion } from 'framer-motion'
import { ExternalLink, FileAudio, Pause, Play, Search, ShieldCheck, SkipBack, SkipForward, Trash2, Upload, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { songById, songs } from '../../data'
import { useIsMobile } from '../../hooks/useMediaQuery'
import { useArchiveStore } from '../../store/useArchiveStore'
import { formatTime, usePlayerStore } from '../../store/usePlayerStore'
import type { Song } from '../../types'
import { PERSPECTIVE_COLOR } from '../map/geo'
import { Visualizer } from './Visualizer'
import { alpha } from '../../theme'

export function PlayerPopover() {
  const open = useArchiveStore((s) => s.playerOpen)
  const setOpen = useArchiveStore((s) => s.setPlayerOpen)
  const mode = useArchiveStore((s) => s.playerMode)
  const setMode = useArchiveStore((s) => s.setPlayerMode)
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  const song = activeSongId ? songById.get(activeSongId) : null
  const ref = useRef<HTMLDivElement>(null)
  const isMobile = useIsMobile()
  const selectSong = useArchiveStore((s) => s.selectSong)
  // 手机抽屉里的上一首 / 下一首：按两张专辑的曲序循环
  const step = (d: number) => {
    const i = songs.findIndex((s) => s.id === activeSongId)
    selectSong(songs[(i + d + songs.length) % songs.length].id)
  }

  // Esc 关闭；点击浮窗与胶囊以外区域关闭
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element
      if (!ref.current?.contains(t) && !t.closest('[aria-label="展开播放器"]')) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [open, setOpen])

  return (
    <AnimatePresence>
      {open && isMobile && (
        // 手机端抽屉的遮罩：点按即关闭（由 pointerdown 外部点击逻辑处理）
        <motion.div
          key="player-scrim"
          aria-hidden
          className="fixed inset-0 z-50 bg-black/30"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        />
      )}
      {open && (
        <motion.div
          key="player-panel"
          ref={ref}
          role="dialog"
          aria-label="播放器"
          initial={isMobile ? { y: '100%' } : { opacity: 0, y: -8, scale: 0.98 }}
          animate={isMobile ? { y: 0 } : { opacity: 1, y: 0, scale: 1 }}
          exit={isMobile ? { y: '100%' } : { opacity: 0, y: -8, scale: 0.98 }}
          transition={isMobile ? { type: 'spring', stiffness: 380, damping: 38 } : { duration: 0.2 }}
          className="glass-panel fixed z-50 overflow-hidden !bg-abyss/90 max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[85dvh] max-md:overflow-y-auto max-md:!rounded-b-none max-md:!rounded-t-3xl max-md:pb-[env(safe-area-inset-bottom)] md:right-3 md:top-[132px] md:w-[min(400px,calc(100vw-1.5rem))] lg:right-8 lg:top-[84px]"
        >
          <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-veil/20 md:hidden" aria-hidden />
          <header className="flex items-start gap-3 border-b border-veil/10 px-4 py-3">
            <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: song ? PERSPECTIVE_COLOR[song.perspective] : '#888' }} />
            <div className="min-w-0 flex-1">
              <p lang="ja" className="truncate font-serif text-base font-semibold text-foam">{song?.titleJa ?? '未选择曲目'}</p>
              <p className="truncate text-xs text-mist">
                {song ? `${song.titleZh} · ${song.album === 'elma' ? '『エルマ』' : '『だから僕は音楽を辞めた』'} #${song.trackNumber}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-1 md:hidden">
              <button onClick={() => step(-1)} className="grid size-10 place-items-center rounded-lg text-foam/80 active:bg-veil/10" aria-label="上一首">
                <SkipBack className="size-4 fill-current" />
              </button>
              <button onClick={() => step(1)} className="grid size-10 place-items-center rounded-lg text-foam/80 active:bg-veil/10" aria-label="下一首">
                <SkipForward className="size-4 fill-current" />
              </button>
            </div>
            <button onClick={() => setOpen(false)} className="text-mist hover:text-foam max-md:grid max-md:size-10 max-md:place-items-center" aria-label="关闭播放器">
              <X className="size-4" />
            </button>
          </header>

          <div className="flex gap-1 px-4 pt-3 text-xs" role="tablist">
            {(
              [
                ['bilibili', 'B 站播放'],
                ['local', '本地音频'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={mode === id}
                onClick={() => setMode(id)}
                className={`rounded-md px-3 py-1 transition max-md:px-4 max-md:py-2.5 max-md:text-sm ${mode === id ? 'bg-veil/10 text-foam' : 'text-mist hover:text-foam'}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="p-4">{song ? mode === 'bilibili' ? <BilibiliPane song={song} /> : <LocalPane song={song} /> : null}</div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function BilibiliPane({ song }: { song: Song }) {
  const keyword = encodeURIComponent(`ヨルシカ ${song.titleJa}`)
  const page = song.bilibiliPage ?? 1
  return (
    <div className="space-y-3">
      {song.bilibiliBvid ? (
        <div className="aspect-video overflow-hidden rounded-lg border border-veil/10 bg-black">
          <iframe
            key={`${song.bilibiliBvid}-${page}`}
            title={`B 站：${song.titleJa}`}
            src={`https://player.bilibili.com/player.html?isOutside=true&bvid=${song.bilibiliBvid}&p=${page}&autoplay=0&danmaku=0&high_quality=1`}
            className="size-full"
            allow="autoplay; fullscreen; encrypted-media"
            allowFullScreen
            sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-veil/15 p-4 text-center">
          <p className="text-sm text-foam/80">本曲暂未收录 B 站视频号</p>
          <a
            href={`https://search.bilibili.com/all?keyword=${keyword}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#fb7299]/15 px-3 py-1.5 text-sm text-[#fb7299] transition hover:bg-[#fb7299]/25"
          >
            <Search className="size-4" /> 去 B 站搜索「{song.titleJa}」
          </a>
        </div>
      )}
      <div className="flex flex-wrap gap-3 text-xs text-mist">
        {song.bilibiliBvid && (
          <a className="inline-flex items-center gap-1 hover:text-foam" href={`https://www.bilibili.com/video/${song.bilibiliBvid}${page > 1 ? `?p=${page}` : ''}`} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="size-3" /> 在 B 站打开
          </a>
        )}
        {song.youtubeId && (
          <a className="inline-flex items-center gap-1 hover:text-foam" href={`https://www.youtube.com/watch?v=${song.youtubeId}`} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="size-3" /> YouTube 官方
          </a>
        )}
        <span className="ml-auto">切到「本地音频」可驱动音波动画</span>
      </div>
    </div>
  )
}

function LocalPane({ song }: { song: Song }) {
  const { tracks, loadedSongId, playing, time, duration, error, mountFiles, unmount, playSong, toggle, seek } = usePlayerStore()
  const inputRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const track = tracks[song.id]
  const isLoaded = loadedSongId === song.id
  const mountedIds = songs.filter((s) => tracks[s.id]).map((s) => s.id)

  const handleFiles = (list: FileList | null) => {
    const files = [...(list ?? [])].filter((f) => f.type.startsWith('audio/') || /\.(mp3|flac|m4a|aac|wav|ogg|opus)$/i.test(f.name))
    if (!files.length) return setMsg('未发现音频文件')
    const r = mountFiles(files, song.id)
    const parts = []
    if (r.matched.length) parts.push(`按文件名匹配 ${r.matched.length} 首`)
    if (r.fallback) parts.push(`已挂载到当前曲目`)
    if (r.skipped.length) parts.push(`${r.skipped.length} 个文件未识别：${r.skipped.slice(0, 2).join('、')}${r.skipped.length > 2 ? '…' : ''}`)
    setMsg(parts.join('；'))
    // 挂上了当前曲目就直接播放
    const mountedCurrent = r.matched.includes(song.id) || r.fallback === song.id
    if (mountedCurrent) void playSong(song.id)
  }

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-veil/10 bg-veil/5 px-3 py-2">
        <Visualizer className="h-16" />
      </div>

      {track ? (
        <div className="flex items-center gap-3">
          <button
            onClick={() => (isLoaded ? toggle() : playSong(song.id))}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-elma/90 text-on-accent transition hover:bg-elma"
            aria-label={isLoaded && playing ? '暂停' : '播放'}
          >
            {isLoaded && playing ? <Pause className="size-4 fill-current" /> : <Play className="size-4 translate-x-px fill-current" />}
          </button>
          <div className="min-w-0 flex-1">
            <input
              type="range"
              min={0}
              max={isLoaded && duration ? duration : 1}
              step={0.1}
              value={isLoaded ? time : 0}
              disabled={!isLoaded}
              onChange={(e) => seek(Number(e.target.value))}
              className="w-full accent-elma"
              aria-label="播放进度"
            />
            <div className="flex justify-between text-[11px] text-mist">
              <span className="truncate pr-2" title={track.fileName}>
                <FileAudio className="mr-1 inline size-3" />
                {track.fileName}
              </span>
              <span className="shrink-0 font-mono">
                {formatTime(isLoaded ? time : 0)} / {formatTime(isLoaded ? duration : 0)}
              </span>
            </div>
          </div>
          <button onClick={() => unmount(song.id)} className="text-mist hover:text-red-300" aria-label="移除本地文件" title="移除本地文件">
            <Trash2 className="size-4" />
          </button>
        </div>
      ) : (
        <button
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragOver(false)
            handleFiles(e.dataTransfer.files)
          }}
          className={`flex w-full flex-col items-center gap-1.5 rounded-lg border border-dashed px-4 py-4 text-sm transition ${
            dragOver ? 'border-elma bg-elma/10 text-elma' : 'border-veil/15 text-foam/80 hover:border-veil/30'
          }`}
        >
          <Upload className="size-5" />
          选择或拖入你自己的音频文件
          <span className="text-[11px] text-mist">可多选：按文件名自动匹配曲目；单个未识别文件挂到「{song.titleJa}」</span>
        </button>
      )}

      <input ref={inputRef} type="file" accept="audio/*,.flac,.m4a" multiple hidden onChange={(e) => (handleFiles(e.target.files), (e.target.value = ''))} />

      {(msg || error) && <p className={`text-xs ${error ? 'text-red-300' : 'text-elma'}`}>{error ?? msg}</p>}

      {mountedIds.length > 0 && (
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-mist">
            <span>已挂载 {mountedIds.length} 首（播完自动续播）</span>
            <button onClick={() => inputRef.current?.click()} className="hover:text-foam">
              + 添加
            </button>
          </div>
          <div lang="ja" className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
            {mountedIds.map((id) => {
              const s = songById.get(id)!
              const c = PERSPECTIVE_COLOR[s.perspective]
              const now = id === loadedSongId && playing
              return (
                <button
                  key={id}
                  onClick={() => playSong(id)}
                  className="rounded border px-1.5 py-px font-serif text-[11px] transition hover:bg-veil/5"
                  style={{ borderColor: `${alpha(c, now ? 0.8 : 0.27)}`, color: c, background: now ? `${alpha(c, 0.1)}` : undefined }}
                >
                  {now && '♪ '}
                  {s.titleJa}
                </button>
              )
            })}
          </div>
        </div>
      )}

      <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-mist/80">
        <ShieldCheck className="mt-px size-3.5 shrink-0 text-emerald-300/80" />
        文件仅在本页内存中解码播放，不会上传到任何服务器；刷新页面后需重新挂载。请使用你合法拥有的音源。
      </p>
    </div>
  )
}
