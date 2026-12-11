// Home 展厅卡片顶部的「实体专辑与载体陈列橱窗」：每间展厅陈列它的官方专辑封面或标志性载体。
// 封面来自 public/images/covers/（scripts/fetch-album-covers.mjs）与 public/images/extras/（Part 6 单曲）；
// 任何一张图缺失或加载失败，都无感回退为该篇章配色的印刷风占位封套，绝不出现破图图标。
// 悬停 / 键盘聚焦卡片时（lit: 变体，见 index.css）各展品做各自的微动效。
import type { CSSProperties, ReactNode } from "react";
import { extraSongs } from "../../data";
import {
  asset,
  markImageBroken,
  useLoadedImage,
} from "../../hooks/useLoadedImage";
import { SleeveCover } from "../extras/SleeveCover";
import { labelColor } from "../extras/meta";

interface CoverSpec {
  file: string;
  titleJa: string;
  year: number;
}

const C = {
  natsukusa: { file: "natsukusa", titleJa: "夏草が邪魔をする", year: 2017 },
  makeinu: {
    file: "makeinu",
    titleJa: "負け犬にアンコールはいらない",
    year: 2018,
  },
  dakaboku: { file: "dakaboku", titleJa: "だから僕は音楽を辞めた", year: 2019 },
  elma: { file: "elma", titleJa: "エルマ", year: 2019 },
  tousaku: { file: "tousaku", titleJa: "盗作", year: 2020 },
  sousaku: { file: "sousaku", titleJa: "創作", year: 2021 },
  gentou: { file: "gentou", titleJa: "幻燈", year: 2023 },
} satisfies Record<string, CoverSpec>;

/** 展品通用的过渡：位移 / 旋转 / 缩放 / 投影同时缓动 */
const MOVE =
  "transition-[translate,rotate,scale,box-shadow,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";
/** 纸质封套的柔和投影（静止 / 舒展时加深） */
const PAPER =
  "shadow-[0_1px_1px_rgb(0_0_0/0.08),0_10px_16px_-8px_rgb(0_0_0/0.35),0_22px_28px_-18px_rgb(0_0_0/0.3)]";
const PAPER_LIT =
  "lit:shadow-[0_1px_1px_rgb(0_0_0/0.1),0_16px_22px_-10px_rgb(0_0_0/0.42),0_30px_36px_-20px_rgb(0_0_0/0.38)]";

/** 以橱窗中心为原点摆放一件边长 size 的展品：dx / dy 为展品中心相对橱窗中心的偏移 */
const at = (size: number, dx: number, dy: number): CSSProperties => ({
  width: size,
  height: size,
  left: `calc(50% - ${size / 2}px + ${dx}px)`,
  top: `calc(50% - ${size / 2}px + ${dy}px)`,
});

export function ExhibitShowcase({ arcId }: { arcId: string }) {
  return (
    <div
      className="exhibit-showcase relative h-[180px] overflow-hidden sm:h-[190px]"
      aria-hidden
    >
      <div className="absolute inset-0 top-6">{STAGES[arcId]?.() ?? null}</div>
    </div>
  );
}

const STAGES: Record<string, () => ReactNode> = {
  // Part 1：两张迷你专辑微斜错落叠放 → 向两侧舒展、上浮
  natsukusa: () => (
    <>
      <AlbumSleeve
        cover={C.natsukusa}
        className={`absolute rotate-[-7deg] ${PAPER} ${PAPER_LIT} lit:-translate-x-3.5 lit:-translate-y-2 lit:rotate-[-10deg]`}
        style={at(108, -36, 4)}
      />
      <AlbumSleeve
        cover={C.makeinu}
        className={`absolute rotate-[6deg] ${PAPER} ${PAPER_LIT} lit:translate-x-3.5 lit:-translate-y-2 lit:rotate-[9deg]`}
        style={at(108, 36, -2)}
      />
    </>
  ),
  // Part 2：两张专辑左右交叠、双专呼应 → 轻微展开、投影加深
  "amy-elma": () => (
    <>
      <AlbumSleeve
        cover={C.dakaboku}
        className={`absolute rotate-[-2deg] ${PAPER} ${PAPER_LIT} lit:-translate-x-3 lit:rotate-[-4deg]`}
        style={at(110, -32, 0)}
      />
      <AlbumSleeve
        cover={C.elma}
        className={`absolute rotate-[2deg] ${PAPER} ${PAPER_LIT} lit:translate-x-3 lit:rotate-[4deg]`}
        style={at(110, 32, 2)}
      />
    </>
  ),
  // Part 3：暗黑《盗作》与纯白《創作》上下错落的镜像 → 轻微错开上浮
  plagiarism: () => (
    <>
      <AlbumSleeve
        cover={C.tousaku}
        className={`absolute rotate-[-3deg] ${PAPER} ${PAPER_LIT} lit:-translate-x-2.5 lit:-translate-y-3`}
        style={at(106, -30, -8)}
      />
      <AlbumSleeve
        cover={C.sousaku}
        className={`absolute rotate-[3deg] ${PAPER} ${PAPER_LIT} lit:translate-x-2.5 lit:-translate-y-1`}
        style={at(106, 32, 8)}
      />
    </>
  ),
  // Part 4：装裱成精装美术画集 → 微微放大，浮现暖色射灯光晕
  gentou: () => <ArtBook />,
  // Part 5：系麻绳的牛皮纸茶封筒 + 半截日式原稿纸 → 原稿纸再滑出一点
  nininshou: () => <EnvelopeAndManuscript />,
  // Part 6：前三张单曲封面小扇形排开 + 右侧露出 7 寸黑胶 → 黑胶再滑出 12px
  extras: () => <SinglesFan />,
};

// ---------------------------------------------------------------- 专辑封套
function AlbumSleeve({
  cover,
  className = "",
  style,
}: {
  cover: CoverSpec;
  className?: string;
  style?: CSSProperties;
}) {
  const src = asset(`images/covers/${cover.file}.webp`);
  const ok = useLoadedImage(src);
  return (
    <div
      className={`overflow-hidden rounded-[2px] ${MOVE} ${className}`}
      style={style}
    >
      {ok ? (
        <img
          src={ok}
          alt=""
          draggable={false}
          decoding="async"
          className="cover-fade size-full object-cover"
          onError={() => markImageBroken(src)}
        />
      ) : (
        <PrintedSleeve cover={cover} />
      )}
      {/* 纸面：左上微光 + 细边线 */}
      <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgb(255_255_255/0.16),transparent_45%,rgb(0_0_0/0.08))] ring-1 ring-inset ring-black/10" />
    </div>
  );
}

/** 缺图兜底：篇章配色的印刷风占位封套（--arc 由展厅卡片提供） */
function PrintedSleeve({ cover }: { cover: CoverSpec }) {
  return (
    <div className="flex size-full flex-col justify-between bg-[color-mix(in_oklab,var(--arc)_20%,#f5f2ea)] p-2.5 text-[color-mix(in_oklab,var(--arc)_70%,#1b1b1b)]">
      <span className="font-mono text-[7px] tracking-[0.3em] opacity-70">
        YORUSHIKA
      </span>
      <span>
        <span className="block h-px w-6 bg-current opacity-40" />
        <span
          lang="ja"
          className="mt-1.5 line-clamp-3 block font-serif text-[11px] font-semibold leading-snug"
        >
          {cover.titleJa}
        </span>
        <span className="mt-1 block font-mono text-[8px] tracking-wider opacity-70">
          {cover.year}
        </span>
      </span>
    </div>
  );
}

// ---------------------------------------------------------------- Part 4 精装画集
function ArtBook() {
  return (
    <>
      {/* 美术馆射灯：自上而下的暖色光锥，悬停时亮起 */}
      <span
        className={`pointer-events-none absolute -top-6 left-1/2 h-[190px] w-[230px] -translate-x-1/2 bg-[radial-gradient(50%_60%_at_50%_42%,rgb(255_214_150/0.55),rgb(255_214_150/0.14)_55%,transparent_75%)] opacity-0 lit:opacity-100 ${MOVE}`}
      />
      <div
        className={`absolute rotate-[-2deg] lit:scale-[1.06] ${MOVE}`}
        style={at(124, 0, 0)}
      >
        {/* 书脊与书页厚度：向左下方层叠的纸边 */}
        <div className="relative size-full rounded-[3px] bg-[#f7f1e6] p-[9px] shadow-[-1px_1px_0_#ebe2d2,-2px_2px_0_#e2d8c6,-3px_3px_0_#d9cdb9,-4px_4px_0_#cfc2ac,-5px_5px_0_#bcae96,-6px_12px_20px_-6px_rgb(0_0_0/0.45)]">
          <AlbumSleeve
            cover={C.gentou}
            className="relative size-full rounded-[1px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]"
          />
          {/* 精装书脊压痕 */}
          <span className="pointer-events-none absolute inset-y-0 left-0 w-[10px] rounded-l-[3px] bg-[linear-gradient(90deg,rgb(0_0_0/0.18),rgb(0_0_0/0.04)_55%,rgb(255_255_255/0.35)_70%,transparent)]" />
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- Part 5 茶封筒与原稿纸
function EnvelopeAndManuscript() {
  return (
    <>
      <div
        className={`absolute rotate-[3deg] lit:translate-x-3.5 ${MOVE}`}
        style={{
          width: 132,
          height: 96,
          left: "calc(50% - 30px)",
          top: "calc(50% - 50px)",
        }}
      >
        <ManuscriptPaper />
      </div>
      <div
        className="absolute rotate-[-3deg] drop-shadow-[0_12px_14px_rgb(0_0_0/0.3)]"
        style={{
          width: 160,
          height: 104,
          left: "calc(50% - 104px)",
          top: "calc(50% - 50px)",
        }}
      >
        <KraftEnvelope />
      </div>
    </>
  );
}

function ManuscriptPaper() {
  const cols = Array.from({ length: 11 }, (_, i) => 8 + i * 10.4);
  const rows = Array.from({ length: 7 }, (_, i) => 10 + i * 11);
  return (
    <svg
      viewBox="0 0 132 96"
      className="size-full drop-shadow-[0_6px_8px_rgb(0_0_0/0.22)]"
    >
      <rect width="132" height="96" rx="1.5" fill="#fbf7ee" />
      {/* 原稿用纸的方格暗纹 */}
      <g fill="none" stroke="#c26a5a" strokeOpacity="0.32" strokeWidth="0.45">
        <rect x="8" y="10" width="114.4" height="77" />
        {cols.map((x) => (
          <line key={x} x1={x} y1="10" x2={x} y2="87" />
        ))}
        {rows.map((y) => (
          <line key={y} x1="8" y1={y} x2="122.4" y2={y} />
        ))}
      </g>
      {/* 竖排写了一行字的痕迹 */}
      <g fill="#3b3a36" opacity="0.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <rect
            key={i}
            x="112.6"
            y={12.5 + i * 11}
            width="5"
            height="5.5"
            rx="1"
          />
        ))}
        {[0, 1, 2].map((i) => (
          <rect
            key={i}
            x="102.2"
            y={12.5 + i * 11}
            width="5"
            height="5.5"
            rx="1"
          />
        ))}
      </g>
      {/* 一枚小朱砂印 */}
      <g transform="translate(108 70) rotate(-6)">
        <rect
          x="-6.5"
          y="-6.5"
          width="13"
          height="13"
          rx="1.8"
          fill="#c0392b"
          opacity="0.88"
        />
        <text
          y="3.6"
          fontSize="9"
          textAnchor="middle"
          fill="#fbf7ee"
          fontFamily="'Noto Serif JP', serif"
          fontWeight="700"
        >
          夜
        </text>
      </g>
    </svg>
  );
}

function KraftEnvelope() {
  return (
    <svg viewBox="0 0 160 104" className="size-full">
      <defs>
        <linearGradient id="kraft-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d8b789" />
          <stop offset="1" stopColor="#b98c59" />
        </linearGradient>
        <filter id="kraft-fiber" x="0" y="0" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.9"
            numOctaves="3"
            seed="4"
          />
          <feColorMatrix values="0 0 0 0 0.25  0 0 0 0 0.15  0 0 0 0 0.05  0 0 0 0.22 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
      </defs>
      <rect width="160" height="104" rx="2" fill="url(#kraft-fill)" />
      <rect width="160" height="104" rx="2" filter="url(#kraft-fiber)" />
      {/* 背面封口的折线 */}
      <path
        d="M0 0 L80 50 L160 0 M0 104 L64 46 M160 104 L96 46"
        fill="none"
        stroke="#7a5532"
        strokeOpacity="0.25"
        strokeWidth="0.7"
      />
      {/* 细麻绳：一横一竖十字捆扎，中间一个小结 */}
      <g stroke="#efe2c4" strokeWidth="1.6" strokeLinecap="round">
        <line x1="0" y1="62" x2="160" y2="58" />
        <line x1="52" y1="0" x2="56" y2="104" />
      </g>
      <g stroke="#8a6a44" strokeOpacity="0.35" strokeWidth="0.4">
        <line x1="0" y1="62.9" x2="160" y2="58.9" />
        <line x1="52.9" y1="0" x2="56.9" y2="104" />
      </g>
      <g fill="none" stroke="#efe2c4" strokeWidth="1.5" strokeLinecap="round">
        <path d="M54.5 60.5 C46 52 44 64 54.5 60.5 C63 52 65 64 54.5 60.5" />
        <path d="M54.5 60.5 L49 72 M54.5 60.5 L60 71" />
      </g>
      {/* 邮戳：双圈 + 日期 + 波浪消印 */}
      <g
        transform="translate(126 28) rotate(-10)"
        fill="none"
        stroke="#6b3f2e"
        strokeOpacity="0.62"
      >
        <circle r="15" strokeWidth="1" />
        <circle r="11.5" strokeWidth="0.5" />
        <text
          y="-3"
          fontSize="5"
          textAnchor="middle"
          fill="#6b3f2e"
          fillOpacity="0.7"
          stroke="none"
          fontFamily="'Noto Serif JP', serif"
        >
          二人称
        </text>
        <text
          y="5.5"
          fontSize="4.6"
          textAnchor="middle"
          fill="#6b3f2e"
          fillOpacity="0.7"
          stroke="none"
          fontFamily="ui-monospace, monospace"
        >
          26.3.4
        </text>
        <path
          d="M-50 -6 q5 -3 10 0 t10 0 t10 0 M-50 0 q5 -3 10 0 t10 0 t10 0 M-50 6 q5 -3 10 0 t10 0 t10 0"
          strokeWidth="0.7"
        />
      </g>
    </svg>
  );
}

// ---------------------------------------------------------------- Part 6 单曲扇形 + 7 寸黑胶
const FAN = [
  { dx: -58, dy: 8, rotate: "rotate-[-11deg]" },
  { dx: -12, dy: -2, rotate: "rotate-[-2deg]" },
  { dx: 34, dy: 6, rotate: "rotate-[8deg]" },
];

function SinglesFan() {
  const songs = extraSongs.slice(0, 3);
  const last = songs.at(-1);
  return (
    <>
      {last && (
        <div
          className={`absolute rotate-[8deg] lit:translate-x-3 ${MOVE}`}
          style={at(92, 34 + 40, 6)}
        >
          <MiniVinyl label={labelColor(last)} />
        </div>
      )}
      {songs.map((song, i) => (
        <div
          key={song.id}
          className={`absolute overflow-hidden rounded-[2px] ${FAN[i].rotate} ${PAPER}`}
          style={at(96, FAN[i].dx, FAN[i].dy)}
        >
          <SleeveCover song={song} mini />
        </div>
      ))}
    </>
  );
}

/** Home 没有 Part 6 的 --vinyl 色变量，这里用固定的哑光黑胶色 */
function MiniVinyl({ label }: { label: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className="size-full drop-shadow-[0_8px_10px_rgb(0_0_0/0.35)]"
    >
      <circle cx="50" cy="50" r="49.5" fill="#1a1b1e" />
      {/* 唱片外缘的细高光：深色展台上也能看清轮廓 */}
      <circle cx="50" cy="50" r="49.2" fill="none" stroke="#fff" strokeOpacity="0.14" strokeWidth="0.6" />
      {Array.from({ length: 14 }, (_, i) => 47 - i * 2).map((r, i) => (
        <circle
          key={r}
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="#33363d"
          strokeWidth={i % 4 === 0 ? 0.5 : 0.25}
        />
      ))}
      <path d="M50 50 L26 8 A49 49 0 0 1 38 2.5 Z" fill="#fff" opacity="0.06" />
      <circle cx="50" cy="50" r="17" fill={label} />
      <circle
        cx="50"
        cy="50"
        r="11"
        fill="none"
        stroke="#000"
        strokeOpacity="0.18"
        strokeWidth="0.5"
      />
      <circle cx="50" cy="50" r="3" fill="#0e1013" />
    </svg>
  );
}
