// 交互式黑胶唱机：拟物极简唱盘底座（45 RPM 转速标识 + 微光电源指示灯）+ 旋转黑胶 + 动态金属唱臂。
// 联动全局播放状态：当前单曲正在播放 → 唱臂落针、唱片匀速旋转，唱臂随播放进度缓缓内移；
// 暂停 / 未播放 → 唱臂退回停靠架、盘面停在当前角度。点击唱盘或下方按钮一键播放 / 暂停。
import { AnimatePresence, motion } from 'framer-motion'
import { LoaderCircle, Pause, Play } from 'lucide-react'
import { extraSongById } from '../../data'
import { toggleExtraSong, useExtraPlaying, useExtrasActiveSongId } from '../../store/useExtrasStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import { VinylDisc, VinylSheen } from './VinylDisc'
import { catalogNo } from './meta'

// 底座坐标系 400 × 300：唱盘圆心 (150,150)，唱片半径 118；唱臂支点 (340,55)，臂长 175
const PIVOT = { x: 340, y: 55 }
/** 唱臂角度：停靠 0°；落针于最外圈约 31°，随进度内移到约 40°（内圈） */
const ARM_REST = 0
const ARM_START = 31
const ARM_END = 40

export function VinylTurntable() {
  const id = useExtrasActiveSongId()
  const song = extraSongById.get(id)!
  const playing = useExtraPlaying(id)
  const loading = usePlayerStore((s) => s.loading && s.loadedSongId === id)
  const error = usePlayerStore((s) => (s.loadedSongId === id ? s.error : null))
  // 进度只取到 1%，避免 timeupdate 高频重渲染
  const progress = usePlayerStore((s) => (s.loadedSongId === id && s.duration ? Math.round((s.time / s.duration) * 100) / 100 : 0))
  const angle = playing ? ARM_START + (ARM_END - ARM_START) * progress : ARM_REST
  const action = playing ? '抬针暂停' : '落针试听'

  return (
    <section aria-label="黑胶唱机" className="glass-panel overflow-hidden p-3 md:p-4 lg:p-5">
      <div
        className="relative mx-auto aspect-[4/3] w-full max-w-[560px] rounded-2xl"
        style={{
          background: 'linear-gradient(160deg, color-mix(in oklab, var(--plinth) 100%, white 12%), var(--plinth) 55%, color-mix(in oklab, var(--plinth) 100%, black 6%))',
          boxShadow: '0 1px 0 rgba(255,255,255,0.35) inset, 0 0 0 1px var(--plinth-edge), 0 24px 40px -26px rgba(0,0,0,0.6)',
        }}
      >
        {/* 底座静态层：唱盘、转速标识、指示灯、铭牌 */}
        <svg viewBox="0 0 400 300" className="absolute inset-0 size-full" aria-hidden>
          <defs>
            <radialGradient id="tt-platter" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0.9" stopColor="var(--platter)" />
              <stop offset="1" stopColor="var(--metal-lo)" />
            </radialGradient>
            <linearGradient id="tt-metal" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="var(--metal-hi)" />
              <stop offset="0.55" stopColor="var(--metal)" />
              <stop offset="1" stopColor="var(--metal-lo)" />
            </linearGradient>
          </defs>
          <circle cx="150" cy="150" r="128" fill="url(#tt-platter)" />
          <circle cx="150" cy="150" r="128.5" fill="none" stroke="url(#tt-metal)" strokeWidth="1.2" />
          {/* 停靠架 */}
          <rect x="346" y="196" width="14" height="22" rx="3" fill="url(#tt-metal)" opacity="0.85" />
          {/* 支点底座 */}
          <circle cx={PIVOT.x} cy={PIVOT.y} r="22" fill="none" stroke="var(--plinth-edge)" strokeWidth="1.5" />
          {/* 转速标识 */}
          <g fontFamily="ui-monospace, monospace" fontSize="9" letterSpacing="1.2">
            <text x="304" y="262" fill="var(--color-mist)" opacity="0.55">
              33
            </text>
            <text x="330" y="262" fill="var(--color-foam)" fontWeight="700">
              45
            </text>
            <text x="352" y="262" fill="var(--color-mist)">
              RPM
            </text>
            <rect x="329" y="267" width="14" height="1.6" fill={playing ? 'var(--lamp)' : 'var(--color-mist)'} />
          </g>
          {/* 电源指示灯 */}
          <circle cx="26" cy="272" r="7" fill={playing ? 'var(--lamp)' : 'var(--lamp-off)'} opacity={playing ? 0.22 : 0} />
          <circle cx="26" cy="272" r="3.2" className={`turntable-lamp ${playing ? 'is-on' : ''}`} fill={playing ? 'var(--lamp)' : 'var(--lamp-off)'} />
          <text x="38" y="275" fill="var(--color-mist)" fontFamily="ui-monospace, monospace" fontSize="7.5" letterSpacing="1.4">
            {playing ? 'PLAYING' : 'STANDBY'}
          </text>
          <text x="26" y="30" fill="var(--color-mist)" fontFamily="ui-monospace, monospace" fontSize="7.5" letterSpacing="2" opacity="0.8">
            YORUSHIKA EXTRAS · TT-06
          </text>
        </svg>

        {/* 旋转黑胶：点击唱盘一键播放 / 暂停 */}
        <button
          onClick={() => toggleExtraSong(id)}
          aria-label={`${action}：${song.titleJa}`}
          className="absolute left-[8%] top-[10.67%] aspect-square w-[59%] rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={id}
              className="absolute inset-0"
              initial={{ opacity: 0, scale: 0.92, x: '-8%' }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.96, x: '8%' }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className={`size-full vinyl-spin ${playing ? 'is-spinning' : ''}`}>
                <VinylDisc song={song} detailed className="drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)]" />
              </div>
            </motion.div>
          </AnimatePresence>
          <VinylSheen className="absolute inset-0" />
        </button>

        {/* 金属唱臂：绕支点旋转落针 / 回停靠架 */}
        <svg viewBox="0 0 400 300" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
          <defs>
            <linearGradient id="tt-arm" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="var(--metal-hi)" />
              <stop offset="0.5" stopColor="var(--metal)" />
              <stop offset="1" stopColor="var(--metal-lo)" />
            </linearGradient>
          </defs>
          <g
            style={{
              transformBox: 'view-box',
              transformOrigin: `${PIVOT.x}px ${PIVOT.y}px`,
              transform: `rotate(${angle}deg)`,
              transition: 'transform 1.1s cubic-bezier(0.45, 0, 0.2, 1)',
            }}
          >
            {/* 配重 */}
            <rect x={PIVOT.x - 9} y={PIVOT.y - 42} width="18" height="20" rx="3" fill="url(#tt-arm)" />
            <rect x={PIVOT.x - 2} y={PIVOT.y - 24} width="4" height="16" fill="url(#tt-arm)" />
            {/* 臂杆 + 唱头 */}
            <path d={`M${PIVOT.x} ${PIVOT.y} L${PIVOT.x} ${PIVOT.y + 158} L${PIVOT.x - 7} ${PIVOT.y + 172}`} fill="none" stroke="url(#tt-arm)" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x={PIVOT.x - 15} y={PIVOT.y + 168} width="14" height="10" rx="1.6" fill="var(--metal-lo)" transform={`rotate(25 ${PIVOT.x - 8} ${PIVOT.y + 173})`} />
            <rect x={PIVOT.x + 2} y={PIVOT.y + 150} width="8" height="2" rx="1" fill="var(--metal)" />
          </g>
          {/* 支点轴承 */}
          <circle cx={PIVOT.x} cy={PIVOT.y} r="12" fill="url(#tt-arm)" />
          <circle cx={PIVOT.x} cy={PIVOT.y} r="4.5" fill="var(--metal-lo)" />
        </svg>
      </div>

      {/* 控制条 */}
      <div className="mx-auto mt-3 flex max-w-[560px] items-center gap-3">
        <button
          onClick={() => toggleExtraSong(id)}
          className="flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-[var(--vinyl)] px-5 text-sm font-medium text-[#f4f3ef] shadow-md transition ring-1 ring-white/10 hover:brightness-125"
          style={{ boxShadow: playing ? '0 0 0 1px var(--lamp), 0 8px 22px -10px var(--lamp)' : undefined }}
        >
          {loading ? <LoaderCircle className="size-4 animate-spin" /> : playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          {action}
        </button>
        <div className="min-w-0 text-[11px] leading-tight text-mist">
          <p className="font-mono tracking-wider">
            {catalogNo(song)} · 7″ · 45 RPM
          </p>
          <p className="truncate" role="status">{error ? `${error}，唱针已抬起` : loading ? '正在从归档调取音源…' : playing ? '唱针已落下，正在播放' : '点击唱盘或按钮落针'}</p>
        </div>
      </div>
    </section>
  )
}
