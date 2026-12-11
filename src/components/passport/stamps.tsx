// 观展集章：六枚展厅专属印章（SVG）。颜色全部是具体色值而非 CSS 变量——
// 导出纪念票根时直接把页面上的 <svg> 序列化后画进 canvas，所见即所得。
import type { ReactNode } from 'react'

const SERIF = "'Noto Serif JP','Noto Serif SC',serif"
const MONO = 'ui-monospace,SFMono-Regular,Menlo,monospace'

interface StampProps {
  arcId: string
  /** 印泥色 */
  color: string
  /** 纸色（阴刻文字 / 唱片标签） */
  paper: string
}

export function PassportStamp({ arcId, color, paper }: StampProps) {
  const art = STAMP_ART[arcId]
  if (!art) return null
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" data-stamp={arcId} className="block size-full" aria-hidden>
      <defs>
        {/* 印泥的轻微晕染：分形噪声扰动笔画边缘 */}
        <filter id={`pp-ink-${arcId}`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={arcId.length * 7} />
          <feDisplacementMap in="SourceGraphic" scale="1.8" />
        </filter>
      </defs>
      <g filter={`url(#pp-ink-${arcId})`} opacity="0.9" fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round">
        {art(color, paper)}
      </g>
    </svg>
  )
}

const t = (x: number, y: number, size: number, fill: string, children: ReactNode, family = SERIF, extra?: object) => (
  <text x={x} y={y} fontSize={size} fill={fill} stroke="none" fontFamily={family} textAnchor="middle" {...extra}>
    {children}
  </text>
)

const STAMP_ART: Record<string, (c: string, paper: string) => ReactNode> = {
  // Part 01 · 35mm 胶片齿孔
  natsukusa: (c) => (
    <>
      <rect x="10" y="22" width="100" height="76" rx="4" strokeWidth="2.5" />
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i} fill={c} stroke="none">
          <rect x={14 + i * 12} y="27" width="6" height="7" rx="1.2" />
          <rect x={14 + i * 12} y="86" width="6" height="7" rx="1.2" />
        </g>
      ))}
      <rect x="18" y="39" width="84" height="42" rx="2" strokeWidth="1.2" />
      {t(60, 55, 10, c, '35mm', MONO, { letterSpacing: 2 })}
      {t(60, 75, 17, c, '夏草')}
    </>
  ),
  // Part 02 · 斯德哥尔摩圆形邮戳
  'amy-elma': (c) => (
    <>
      <circle cx="60" cy="60" r="50" strokeWidth="2.5" />
      <circle cx="60" cy="60" r="34" strokeWidth="1" />
      <path id="pp-post-top" d="M 20 60 A 40 40 0 0 1 100 60" stroke="none" />
      <path id="pp-post-bottom" d="M 16 60 A 44 44 0 0 0 104 60" stroke="none" />
      <text fontSize="9" fill={c} stroke="none" fontFamily={MONO} letterSpacing="2.5">
        <textPath href="#pp-post-top" startOffset="50%" textAnchor="middle">
          STOCKHOLM
        </textPath>
      </text>
      <text fontSize="7" fill={c} stroke="none" fontFamily={MONO} letterSpacing="2">
        <textPath href="#pp-post-bottom" startOffset="50%" textAnchor="middle">
          AMY · ELMA
        </textPath>
      </text>
      <line x1="34" y1="47" x2="86" y2="47" strokeWidth="1" />
      <line x1="34" y1="75" x2="86" y2="75" strokeWidth="1" />
      {t(60, 67, 18, c, '書信')}
    </>
  ),
  // Part 03 · 双面卡带卷轴
  plagiarism: (c) => (
    <>
      <rect x="8" y="22" width="104" height="70" rx="6" strokeWidth="2.5" />
      <rect x="16" y="29" width="88" height="21" rx="2" strokeWidth="1" />
      {t(60, 45, 13, c, '盗作')}
      <rect x="28" y="56" width="64" height="24" rx="12" strokeWidth="1.2" />
      {[44, 76].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="68" r="7.5" strokeWidth="1.5" />
          <circle cx={cx} cy="68" r="2" fill={c} stroke="none" />
          {[0, 120, 240].map((a) => {
            const r = (a * Math.PI) / 180
            return <line key={a} x1={cx + Math.cos(r) * 3} y1={68 + Math.sin(r) * 3} x2={cx + Math.cos(r) * 6} y2={68 + Math.sin(r) * 6} strokeWidth="1" />
          })}
        </g>
      ))}
      <path d="M 30 92 L 36 84 L 84 84 L 90 92" strokeWidth="1.2" />
      {t(60, 108, 8.5, c, 'SIDE A/B', MONO, { letterSpacing: 2.5 })}
    </>
  ),
  // Part 04 · 画廊画框方印
  gentou: (c) => (
    <>
      <rect x="12" y="12" width="96" height="96" strokeWidth="3" />
      <rect x="21" y="21" width="78" height="78" strokeWidth="1" />
      <path d="M 12 12 L 21 21 M 108 12 L 99 21 M 12 108 L 21 99 M 108 108 L 99 99" strokeWidth="1" />
      {t(60, 38, 8, c, 'GENTOU', MONO, { letterSpacing: 3 })}
      {t(60, 73, 25, c, '幻燈')}
      <line x1="46" y1="83" x2="74" y2="83" strokeWidth="1" />
      {t(60, 93, 6.5, c, 'PART 04', MONO, { letterSpacing: 2 })}
    </>
  ),
  // Part 05 · 先生的朱红添削印（阴刻）
  nininshou: (c, paper) => (
    <>
      <rect x="20" y="12" width="80" height="96" rx="10" fill={c} stroke="none" />
      <rect x="26" y="18" width="68" height="84" rx="6" stroke={paper} strokeWidth="1.2" />
      {t(60, 52, 26, paper, '添')}
      {t(60, 82, 26, paper, '削')}
      {t(60, 96, 7.5, paper, '二人称', SERIF, { letterSpacing: 2 })}
    </>
  ),
  // Part 06 · 7 吋黑胶标签
  extras: (c, paper) => (
    <>
      <circle cx="60" cy="60" r="50" fill={c} stroke="none" />
      {[45, 39, 33, 27].map((r) => (
        <circle key={r} cx="60" cy="60" r={r} stroke={paper} strokeOpacity="0.28" strokeWidth="0.6" />
      ))}
      <circle cx="60" cy="60" r="21" fill={paper} stroke="none" />
      {t(60, 51, 6.5, c, '45 RPM', MONO, { letterSpacing: 1.5 })}
      <circle cx="60" cy="60" r="2.4" fill={c} stroke="none" />
      {t(60, 75, 10, c, '拾遺')}
    </>
  ),
}
