// 氛围背景层：位于所有毛玻璃面板之下（fixed inset-0 -z-10 pointer-events-none）。
//
// v1.0：根据视角 / 曲目 / 意象，用数团高斯模糊光斑呈现平滑的氛围渐变。
//   亮色「夏日白昼」= 晴空、日光与水波的淡彩光晕；深色「八月月光」= 深海暗色光晕 + 暗角。
// v2.0 扩展插槽：保持 props 契约不变，把 renderer 切到 'canvas' | 'webgl'，
//   在 <SceneSlot /> 中挂载生成式夏日风景（海面、云、蝉鸣粒子等）即可，
//   上层面板与 Store 无需任何改动。
import { motion } from 'framer-motion'
import { useMemo } from 'react'
import { allSongById } from '../data'
import { useTheme, type Theme } from '../theme'
import type { Perspective } from '../types'

export interface AmbientBackdropProps {
  activeSongId: string | null
  activeMotifIds: string[]
  perspective: Perspective
  /** v2.0 预留：渲染后端。v1.0 仅实现 'gradient' */
  renderer?: 'gradient' | 'canvas' | 'webgl'
  /**
   * v2.0 篇章氛围覆盖（Home 大厅悬停展厅卡片时）：直接指定四团光晕颜色，忽略视角 / 意象推导。
   * colors = [主色, a, b, c]；intensity 为整体强度倍率；transition 为过渡秒数。
   */
  mood?: { colors: [string, string, string, string]; intensity?: number; transition?: number } | null
  /**
   * 底色基调：'summer'（Part 2 / 大厅：晴空白昼 + 水波 / 深海暗角）；
   * 'tape'（Part 3：泛黄旧书纸 + 横向磁带纹 / 黑胶夜色暗角）；
   * 'gallery'（Part 4：象牙展墙 + 顶部射灯 / 暗室底色 + 幻灯机光束）；
   * 'manuscript'（Part 5：原稿纸米白 + 极淡稿纸方格 / 深夜书房墨色 + 台灯暗角）；
   * 'film'（Part 1：七月透光看片台的晴空雾白 + 顶部灯箱天光 / 夏夜放映室的蓝黑 + 放映光束暗角）；
   * 'vinyl'（Part 6：午后唱片行的石膏亚麻灰白 + 橱窗斜光 / 深夜试听室的炭黑 + 琥珀台灯暗角）
   */
  tone?: 'summer' | 'tape' | 'gallery' | 'manuscript' | 'film' | 'vinyl'
  /** 呼吸光晕：缓慢明暗起伏的一团光（Part 5 红笔批注开启时的朱红） */
  breath?: string | null
}

const PERSPECTIVE_TINT: Record<Theme, Record<Perspective, string>> = {
  light: { amy: '#7fb6d8', elma: '#f0b48e' },
  dark: { amy: '#E5B869', elma: '#6BC5D2' },
}

/** 意象 → 氛围色（低饱和、偏暗，只做光晕不抢内容） */
const MOTIF_TINT: Record<string, string> = {
  'motif-summer': '#c98f4a',
  'motif-blue': '#2f6fa8',
  'motif-rain': '#55708f',
  'motif-sea': '#1f7a95',
  'motif-moonlight': '#a9b8d6',
  'motif-coffee': '#8a6142',
  'motif-letter': '#c7a978',
  'motif-music': '#7a6bc2',
  'motif-art': '#a3608a',
  'motif-voice': '#6aa7b8',
  'motif-imitation': '#5f8f84',
  'motif-journey': '#4f8a6a',
  'motif-memory': '#8076a8',
  'motif-loss': '#3a4a6e',
}

const FALLBACK: Record<Theme, string[]> = {
  light: ['#a9d3ee', '#f6dfb0', '#a8dcd5'], // 晴空 · 日光 · 浅海
  dark: ['#1f3b63', '#22405e', '#2a3558'],
}
/** 亮色模式整体光晕强度（浅底上同样的不透明度会显得更重） */
const LIGHT_SCALE = 0.85
const EASE = { duration: 2.4, ease: [0.22, 1, 0.36, 1] as const }

const PAPER_GRADIENT = 'linear-gradient(170deg, #f6f2ea 0%, #f3ede2 55%, #efe7d8 100%)'
const GALLERY_WALL = 'linear-gradient(180deg, #f8f7f4 0%, #f5f3ee 60%, #f2f0ea 100%)'
const MANUSCRIPT_DESK = 'linear-gradient(170deg, #faf8f2 0%, #f7f4ec 55%, #f3efe4 100%)'
const LIGHTBOX = 'linear-gradient(170deg, #f3f9fc 0%, #eef6fb 55%, #eaf4fa 100%)'
const RECORD_SHOP = 'linear-gradient(170deg, #f6f5f1 0%, #f4f3ef 50%, #eae8e2 100%)'

export function AmbientBackdrop({
  activeSongId,
  activeMotifIds,
  perspective,
  renderer = 'gradient',
  mood = null,
  tone = 'summer',
  breath = null,
}: AmbientBackdropProps) {
  const tape = tone === 'tape'
  const gallery = tone === 'gallery'
  const manuscript = tone === 'manuscript'
  const film = tone === 'film'
  const vinyl = tone === 'vinyl'
  const theme = useTheme()
  const light = theme === 'light'
  const palette = useMemo(() => {
    // 亮色：首个光斑固定为晴空 / 日光底色，意象色只做点缀
    const tints = activeMotifIds.map((id) => MOTIF_TINT[id]).filter(Boolean)
    const [a, b, c] = light ? [FALLBACK.light[0], tints[0] ?? FALLBACK.light[1], tints[1] ?? FALLBACK.light[2]] : [...tints, ...FALLBACK.dark]
    return { main: PERSPECTIVE_TINT[theme][perspective], a, b, c }
  }, [activeMotifIds, perspective, theme, light])

  // 器乐曲氛围更静：整体光晕更弱
  const baseIntensity = (activeSongId && allSongById.get(activeSongId)?.isInstrumental ? 0.75 : 1) * (light ? LIGHT_SCALE : 1)
  const intensity = mood ? (mood.intensity ?? 1) * (light ? LIGHT_SCALE : 1) : baseIntensity
  const colors = mood ? { main: mood.colors[0], a: mood.colors[1], b: mood.colors[2], c: mood.colors[3] } : palette
  const ease = mood?.transition ? { ...EASE, duration: mood.transition } : EASE

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-abyss"
      style={light ? { backgroundImage: vinyl ? RECORD_SHOP : film ? LIGHTBOX : manuscript ? MANUSCRIPT_DESK : gallery ? GALLERY_WALL : tape ? PAPER_GRADIENT : 'linear-gradient(170deg, #f4f7fa 0%, #f6f7f4 55%, #f8f6f0 100%)' } : undefined}
    >
      {/* Part 5：桌面端两侧胡桃木书桌 + 中间亚麻衬纸 */}
      {manuscript && <div className="ninin-desk" />}
      {renderer === 'gradient' && (
        <>
          <Blob color={colors.main} opacity={0.16 * intensity} ease={ease} className="-left-[15%] -top-[25%] h-[70vh] w-[60vw]" />
          <Blob color={colors.a} opacity={0.2 * intensity} ease={ease} className="right-[-10%] top-[10%] h-[65vh] w-[45vw]" />
          <Blob color={colors.b} opacity={0.16 * intensity} ease={ease} className="bottom-[-25%] left-[20%] h-[60vh] w-[55vw]" />
          <Blob color={colors.c} opacity={0.12 * intensity} ease={ease} className="bottom-[5%] right-[25%] h-[40vh] w-[30vw]" />
        </>
      )}
      {/* 呼吸光晕：缓慢起伏，切换时淡入淡出 */}
      <motion.div
        className="absolute left-[30%] top-[18%] h-[60vh] w-[50vw] rounded-full blur-[120px]"
        style={{ backgroundColor: breath ?? 'transparent' }}
        initial={false}
        animate={breath ? { opacity: [0.1 * intensity, 0.2 * intensity, 0.1 * intensity] } : { opacity: 0 }}
        transition={breath ? { duration: 6, repeat: Infinity, ease: 'easeInOut' } : { duration: 1.2 }}
      />
      {/* v2.0：Canvas / WebGL 生成式风景挂载点 */}
      {renderer !== 'gradient' && <SceneSlot />}
      {/* 深色：暗角压暗保证可读性；亮色：顶部一层淡淡天光 + 底部水波反光 */}
      {vinyl ? (
        light ? (
          // 午后唱片行：橱窗斜射进来的一片柔光 + 极淡的唱片架竖向隔板纹（四周淡出）
          <>
            <div className="absolute -left-[5%] top-0 h-[70vh] w-[70vw] bg-[linear-gradient(120deg,rgba(255,255,255,0.75),transparent_55%)]" />
            <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,rgba(26,27,30,0.028)_0px,rgba(26,27,30,0.028)_1px,transparent_1px,transparent_120px)] [mask-image:radial-gradient(ellipse_at_center,black_15%,transparent_75%)]" />
          </>
        ) : (
          // 深夜试听室：右下一盏琥珀台灯的暖光 + 四周压暗
          <>
            <div className="absolute bottom-[-20%] right-[-10%] h-[70vh] w-[55vw] rounded-full bg-[radial-gradient(circle,rgba(229,169,82,0.09),transparent_65%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_45%_40%,transparent_28%,rgba(4,5,7,0.88)_100%)]" />
          </>
        )
      ) : film ? (
        light ? (
          // 透光看片台：顶部一整块柔和灯箱白光 + 极淡的片夹横线
          <>
            <div className="absolute inset-x-0 top-0 h-[55vh] bg-[radial-gradient(ellipse_80%_100%_at_50%_0%,rgba(255,255,255,0.9),transparent_70%)]" />
            <div className="absolute inset-x-0 top-[38%] h-px bg-[rgba(30,136,181,0.06)]" />
          </>
        ) : (
          // 夏夜放映室：自左上投下的放映光束 + 四周压暗
          <>
            <div className="absolute -left-[10%] top-0 h-[90vh] w-[80vw] bg-[conic-gradient(from_115deg_at_0%_0%,transparent_0deg,rgba(88,196,232,0.06)_18deg,transparent_36deg)]" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_45%_35%,transparent_28%,rgba(4,8,14,0.88)_100%)]" />
          </>
        )
      ) : manuscript ? (
        light ? (
          // 清晨书桌：顶部窗光 + 极淡的青灰稿纸方格（中心清晰、四周淡出）
          <>
            <div className="absolute inset-x-0 top-0 h-[50vh] bg-[radial-gradient(ellipse_70%_100%_at_30%_0%,rgba(255,255,255,0.8),transparent_70%)]" />
            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(61,107,94,0.05)_1px,transparent_1px),linear-gradient(180deg,rgba(61,107,94,0.05)_1px,transparent_1px)] bg-[size:36px_36px] [mask-image:radial-gradient(ellipse_at_center,black_10%,transparent_70%)]" />
          </>
        ) : (
          // 深夜书房：极淡暖灰方格 + 台灯以外的四周压暗
          <>
            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(214,196,168,0.035)_1px,transparent_1px),linear-gradient(180deg,rgba(214,196,168,0.035)_1px,transparent_1px)] bg-[size:36px_36px] [mask-image:radial-gradient(ellipse_at_center,black_10%,transparent_70%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_35%_25%,transparent_25%,rgba(6,8,12,0.85)_100%)]" />
          </>
        )
      ) : gallery ? (
        light ? (
          // 美术馆射灯：顶部一圈柔和白光 + 踢脚线处的淡阴影
          <>
            <div className="absolute inset-x-0 top-0 h-[55vh] bg-[radial-gradient(ellipse_60%_100%_at_50%_0%,rgba(255,255,255,0.85),transparent_70%)]" />
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[rgba(43,48,54,0.05)] to-transparent" />
          </>
        ) : (
          // 暗室：幻灯机自上方投下的锥形光束 + 四周压暗
          <>
            <div className="absolute left-1/2 top-0 h-[80vh] w-[70vw] -translate-x-1/2 bg-[conic-gradient(from_160deg_at_50%_0%,transparent_0deg,rgba(226,172,107,0.07)_20deg,transparent_40deg)] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_28%,rgba(6,8,12,0.9)_100%)]" />
          </>
        )
      ) : tape ? (
        // 磁带纹：极淡的横向细线（亮色）/ 黑胶夜色暗角（深色）
        light ? (
          <div className="absolute inset-0 bg-[repeating-linear-gradient(180deg,rgba(90,60,35,0.035)_0px,rgba(90,60,35,0.035)_1px,transparent_1px,transparent_6px)] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_25%,rgba(10,6,7,0.88)_100%)]" />
        )
      ) : light ? (
        <>
          <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/70 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-[repeating-linear-gradient(180deg,rgba(120,170,200,0.05)_0px,rgba(120,170,200,0.05)_2px,transparent_2px,transparent_14px)] [mask-image:linear-gradient(to_top,black,transparent)]" />
        </>
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(5,9,16,0.85)_100%)]" />
      )}
      <div
        className={`absolute inset-0 ${light ? 'opacity-[0.035] mix-blend-multiply' : 'opacity-[0.05] mix-blend-overlay'}`}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
    </div>
  )
}

function Blob({ color, opacity, className, ease = EASE }: { color: string; opacity: number; className: string; ease?: typeof EASE }) {
  return (
    <motion.div
      className={`absolute rounded-full blur-[110px] ${className}`}
      initial={false}
      animate={{ backgroundColor: color, opacity }}
      transition={ease}
    />
  )
}

/** v2.0 占位：未来在此挂载 <canvas>（Three.js / OGL / 2D 生成式绘制） */
function SceneSlot() {
  return null
}
