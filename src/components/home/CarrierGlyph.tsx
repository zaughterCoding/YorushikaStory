// 六展厅的「载体」线描：胶片、木箱书信、卡带、画框、邮筒、黑胶。只用 currentColor 描线，随主题与篇章强调色变色。
const COMMON = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.4,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

export function CarrierGlyph({ arcId, className = 'size-16' }: { arcId: string; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden {...COMMON}>
      {GLYPHS[arcId] ?? GLYPHS.singles}
    </svg>
  )
}

const GLYPHS: Record<string, React.ReactNode> = {
  // 夏日胶片：一段胶片 + 片格里的夏草
  natsukusa: (
    <>
      <rect x="8" y="14" width="48" height="36" rx="2" />
      {[13, 22, 31, 40, 49].map((x) => (
        <g key={x}>
          <rect x={x - 1.5} y="17" width="3" height="3" rx="0.6" />
          <rect x={x - 1.5} y="44" width="3" height="3" rx="0.6" />
        </g>
      ))}
      <rect x="12" y="23" width="18" height="18" />
      <rect x="34" y="23" width="18" height="18" />
      <path d="M16 41c1-5 2-8 4-10M21 41c0-4 1-7 3-9M25 41c0-3 1-5 2-6" />
      <path d="M38 41c1-4 3-7 5-8M44 41c0-3 2-6 4-7" />
    </>
  ),
  // 木箱书信：木箱 + 露出一角的信封
  'amy-elma': (
    <>
      <path d="M10 30h44v22H10z" />
      <path d="M10 30l4-8h36l4 8" />
      <path d="M10 38h44M10 45h44" opacity=".45" />
      <path d="M22 26l-2-14h24l-2 14" />
      <path d="M20 12l12 9 12-9" />
    </>
  ),
  // 双面旧卡带
  plagiarism: (
    <>
      <rect x="8" y="16" width="48" height="32" rx="3" />
      <rect x="16" y="22" width="32" height="12" rx="2" />
      <circle cx="24" cy="28" r="3.2" />
      <circle cx="40" cy="28" r="3.2" />
      <path d="M27 28h10" opacity=".45" />
      <path d="M18 48l3-7h22l3 7" />
      <text x="11.5" y="21" fontSize="4" stroke="none" fill="currentColor" fontFamily="monospace">
        A
      </text>
    </>
  ),
  // 画廊：挂绳 + 画框 + 远山
  gentou: (
    <>
      <path d="M32 8l-12 10M32 8l12 10" />
      <rect x="12" y="18" width="40" height="32" rx="1" />
      <rect x="17" y="23" width="30" height="22" />
      <path d="M17 41l8-8 6 6 5-4 11 8" />
      <circle cx="40" cy="29" r="2.4" />
    </>
  ),
  // 邮筒：圆顶 + 投信口 + 一封半露的信
  nininshou: (
    <>
      <path d="M20 54V24a12 12 0 0 1 24 0v30" />
      <path d="M16 54h32" />
      <rect x="25" y="26" width="14" height="3" rx="1.5" />
      <path d="M28 20l4-10 9 3-3 8" />
      <path d="M26 38h12M26 43h12" opacity=".45" />
    </>
  ),
  // 黑胶：唱片 + 唱臂
  singles: (
    <>
      <circle cx="28" cy="34" r="20" />
      <circle cx="28" cy="34" r="14" opacity=".45" />
      <circle cx="28" cy="34" r="6" />
      <circle cx="28" cy="34" r="1" />
      <path d="M54 10v12l-10 16" />
      <circle cx="54" cy="10" r="2.4" />
    </>
  ),
}
