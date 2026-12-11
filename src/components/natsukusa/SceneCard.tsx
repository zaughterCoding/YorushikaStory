// 夏日切片档案：当前帧所属的 scenes.json 胶片场景（时间戳 / 日中标题 / 歌词摘录 / 故事 / 同场景帧 / 未来伏笔）。
import { natsuScenes, natsuSongById } from '../../data'
import { useNatsuStore } from '../../store/useNatsuStore'
import type { NatsuScene } from '../../types'
import { FutureEchoPortal } from './FutureEchoPortal'
import { FilmImage } from './FilmImage'
import { ROLL_COLOR } from './meta'

export function SceneCard({ scene, activeSongId }: { scene: NatsuScene; activeSongId: string }) {
  const focusSong = useNatsuStore((s) => s.focusSong)
  const color = ROLL_COLOR[scene.roll]
  return (
    <article aria-label="夏日切片档案" className="glass-panel overflow-hidden p-0">
      {/* 档案袋标签：场景序号 + 时间戳 */}
      <header className="flex items-center gap-3 border-b border-veil/10 px-4 py-2.5 lg:px-5">
        <span className="font-mono text-[10px] tracking-[0.3em]" style={{ color }}>
          SCENE {String(scene.order).padStart(2, '0')}/{natsuScenes.length}
        </span>
        <span className="h-3 w-px bg-veil/15" />
        <span className="truncate font-mono text-[11px] tracking-wider text-mist">{scene.timeStampLabel}</span>
      </header>
      <div className="space-y-3 p-4 lg:p-5">
        <div>
          <h3 lang="ja" className="font-serif text-lg font-semibold leading-snug text-foam">
            {scene.titleJa}
          </h3>
          <p className="mt-0.5 text-[13px] text-mist">{scene.titleZh}</p>
        </div>
        {scene.excerptJa && (
          <blockquote className="border-l-2 pl-3" style={{ borderColor: color }}>
            <p lang="ja" className="font-serif text-[14.5px] leading-relaxed text-foam/90">
              「{scene.excerptJa}」
            </p>
            {scene.excerptZh && <p className="mt-0.5 text-xs text-mist">{scene.excerptZh}</p>}
          </blockquote>
        )}
        <p className="text-[13.5px] leading-[1.95] text-foam/80">{scene.summaryZh}</p>

        {/* 同一场景里的帧：小型接触印相 */}
        <div className="flex flex-wrap gap-2">
          {scene.relatedSongIds.map((id) => {
            const s = natsuSongById.get(id)
            if (!s) return null
            const on = id === activeSongId
            return (
              <button
                key={id}
                onClick={() => focusSong(id)}
                aria-current={on ? 'true' : undefined}
                className={`flex items-center gap-2 rounded-lg border py-1 pl-1 pr-2.5 text-left transition ${on ? 'border-transparent bg-veil/[0.06]' : 'border-veil/10 hover:bg-veil/5'}`}
                style={on ? { boxShadow: `inset 0 0 0 1px ${ROLL_COLOR[s.roll]}` } : undefined}
              >
                <span className="relative aspect-[3/2] w-10 shrink-0 overflow-hidden rounded-[2px]">
                  <FilmImage song={s} size="sm" decorative />
                </span>
                <span className="font-mono text-[10px] text-mist">{s.frameCode}</span>
                <span lang="ja" className="font-serif text-[12.5px] text-foam">
                  {s.titleJa}
                </span>
              </button>
            )
          })}
        </div>

        {scene.futureEcho && (
          <div className="pt-1">
            <FutureEchoPortal targetSongId={scene.futureEcho.targetSongId} noteZh={scene.futureEcho.noteZh} />
          </div>
        )}
      </div>
    </article>
  )
}
