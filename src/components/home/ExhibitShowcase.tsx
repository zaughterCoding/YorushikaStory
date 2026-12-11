// Home 展厅卡片顶部的「实体专辑与载体陈列橱窗」：每间展厅陈列它的官方专辑封面或标志性载体。
// 封面来自 public/images/covers/（scripts/fetch-album-covers.mjs）与 public/images/extras/（Part 6 单曲）；
// 任何一张图缺失或加载失败，都无感回退为该篇章配色的印刷风占位封套，绝不出现破图图标。
// 悬停 / 键盘聚焦卡片时（lit: 变体，见 index.css）各展品做各自的微动效。
import type { CSSProperties, ReactNode } from "react";
import { extraSongs } from "../../data";
import {
  asset,
  markImageBroken,
  useImageStatus,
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
  nininshou: { file: "nininshou", titleJa: "二人称", year: 2026 },
} satisfies Record<string, CoverSpec>;

/** 展品通用的过渡：位移 / 旋转 / 缩放 / 投影同时缓动 */
const MOVE =
  "transition-[translate,rotate,scale,box-shadow,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";
/** 纸质封套的柔和投影（静止 / 舒展时加深） */
const PAPER =
  "shadow-[0_1px_1px_rgb(0_0_0/0.08),0_10px_16px_-8px_rgb(0_0_0/0.35),0_22px_28px_-18px_rgb(0_0_0/0.3)]";
/** 纯白纸封套（《創作》）：实体边 + 多层环境阴影，避免边缘融进浅色展台 */
const WHITE_PAPER =
  "border border-[rgb(42_39_36/0.14)] shadow-[0_1px_1px_rgb(42_39_36/0.12),0_3px_6px_-2px_rgb(42_39_36/0.14),0_12px_18px_-8px_rgb(0_0_0/0.3),0_24px_30px_-18px_rgb(0_0_0/0.26)]";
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
      data-stage={arcId}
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
  // Part 3：暗黑《盗作》前置放大作视觉重心，纯白《創作》微倾承接在侧后方（展台压深一档，见 index.css）
  // → 两张轻微错开上浮
  plagiarism: () => (
    <>
      <EmbossInkFilter />
      <AlbumSleeve
        cover={C.sousaku}
        white
        className={`absolute rotate-[6deg] ${WHITE_PAPER} ${PAPER_LIT} lit:translate-x-3 lit:-translate-y-1.5 lit:rotate-[8deg]`}
        style={at(104, 44, 5)}
      />
      <AlbumSleeve
        cover={C.tousaku}
        className={`absolute rotate-[-3deg] ${PAPER} ${PAPER_LIT} lit:-translate-x-2.5 lit:-translate-y-3`}
        style={at(112, -32, -3)}
      />
    </>
  ),
  // Part 4：装裱成精装美术画集 → 微微放大，浮现暖色射灯光晕
  gentou: () => <ArtBook />,
  // Part 5：《二人称》官方封面里的牛皮纸蓝扣档案袋 + 身后半截旧原稿纸 → 原稿纸再滑出一点
  nininshou: () => <ArchiveEnvelope />,
  // Part 6：前三张单曲封面小扇形排开 + 右侧露出 7 寸黑胶 → 黑胶再滑出 12px
  extras: () => <SinglesFan />,
};

// ---------------------------------------------------------------- 专辑封套
function AlbumSleeve({
  cover,
  white = false,
  className = "",
  style,
}: {
  cover: CoverSpec;
  /** 纯白封面：压暖一点、拉出原图的盲压字，叠棉纸纹与内阴影（不改动原图内容） */
  white?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const src = asset(`images/covers/${cover.file}.webp`);
  const state = useImageStatus(src);
  return (
    <div
      className={`overflow-hidden rounded-[2px] ${MOVE} ${className}`}
      style={style}
    >
      {state === "loading" ? (
        <CoverSkeleton />
      ) : state === "ok" ? (
        <img
          src={src}
          alt=""
          draggable={false}
          decoding="async"
          className={`cover-fade size-full object-cover ${white ? "[filter:url(#emboss-ink)_sepia(0.08)]" : ""}`}
          onError={() => markImageBroken(src)}
        />
      ) : (
        <PrintedSleeve cover={cover} />
      )}
      {white ? (
        /* 美术馆棉纸白：暖灰纸纹 + 四周极淡内阴影（纸板厚度）+ 左上折光 */
        <span className="paper-grain pointer-events-none absolute inset-0 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.55),inset_0_0_10px_rgb(42_39_36/0.1),inset_0_-8px_12px_-8px_rgb(42_39_36/0.14)]" />
      ) : (
        /* 纸面：左上微光 + 细边线 */
        <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgb(255_255_255/0.16),transparent_45%,rgb(0_0_0/0.08))] ring-1 ring-inset ring-black/10" />
      )}
    </div>
  );
}

/**
 * 《創作》盲压字加墨：原图纸面约 96% 亮、压字阴影只在 60–92% 之间，缩成展品后几乎看不见。
 * 以纸面亮度为支点做陡峭线性映射（斜率 3.2）：纸面保持白，压字与圆弧小字整体压深，图像内容不变。
 */
function EmbossInkFilter() {
  return (
    <svg className="absolute size-0" aria-hidden focusable="false">
      <filter id="emboss-ink" colorInterpolationFilters="sRGB">
        <feComponentTransfer>
          <feFuncR type="linear" slope="3.2" intercept="-2.102" />
          <feFuncG type="linear" slope="3.2" intercept="-2.102" />
          <feFuncB type="linear" slope="3.2" intercept="-2.102" />
        </feComponentTransfer>
      </filter>
    </svg>
  );
}

/** 冷加载骨架：暖色纸面底 + 极缓的呼吸，封面解码后由 .cover-fade 淡入替换，不闪白块 */
function CoverSkeleton() {
  return <span className="cover-skeleton block size-full" />;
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

// ---------------------------------------------------------------- Part 5 档案袋与原稿纸
/**
 * 官方封面是一张「浅灰底上的牛皮纸蓝扣档案袋」实物照片：不改原图，只用 CSS 裁出档案袋本身
 * （原图 600×600 中 x 170–426、y 182–432 的区域），让它在展台上成为一件真实物件。
 */
const ENVELOPE_CROP: CSSProperties = {
  position: "absolute",
  maxWidth: "none",
  width: `${(600 / 256) * 100}%`,
  height: `${(600 / 250) * 100}%`,
  left: `${(-170 / 256) * 100}%`,
  top: `${(-182 / 250) * 100}%`,
};

function ArchiveEnvelope() {
  const src = asset(`images/covers/${C.nininshou.file}.webp`);
  const state = useImageStatus(src);
  return (
    <>
      {/* 身后的旧原稿纸：从档案袋右侧露出半截，悬停时再滑出 14px */}
      <div
        className={`absolute rotate-[4deg] lit:translate-x-3.5 ${MOVE}`}
        style={{
          width: 92,
          height: 114,
          left: "calc(50% - 4px)",
          top: "calc(50% - 60px)",
        }}
      >
        <ManuscriptSheet />
      </div>
      <div
        className={`absolute overflow-hidden rounded-[1.5px] rotate-[-3deg] ${PAPER} ${PAPER_LIT} lit:-translate-y-1 ${MOVE}`}
        style={{
          width: 124,
          height: 121,
          left: "calc(50% - 86px)",
          top: "calc(50% - 60px)",
        }}
      >
        {state === "loading" ? (
          <CoverSkeleton />
        ) : state === "ok" ? (
          <img
            src={src}
            alt=""
            draggable={false}
            decoding="async"
            className="cover-fade"
            style={ENVELOPE_CROP}
            onError={() => markImageBroken(src)}
          />
        ) : (
          <PrintedSleeve cover={C.nininshou} />
        )}
        {/* 牛皮纸的边缘暗角与左上折光 */}
        <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgb(255_255_255/0.12),transparent_45%,rgb(60_35_10/0.1))] shadow-[inset_0_0_8px_rgb(60_35_10/0.16)] ring-1 ring-inset ring-black/10" />
      </div>
    </>
  );
}

/** 写实旧原稿纸：微黄纸纤维 + 边缘做旧 + 极细浅绿格线与中缝 + 几行铅色字迹 + 两笔红笔批注 */
function ManuscriptSheet() {
  const x0 = 9;
  const y0 = 12;
  const cell = 7.6;
  const cols = 10;
  const rows = 12;
  const gx = Array.from({ length: cols + 1 }, (_, i) => x0 + i * cell);
  const gy = Array.from({ length: rows + 1 }, (_, i) => y0 + i * cell);
  // 竖排草书字迹：从右往左几列，每列一笔连续的行草曲线（远看是手写稿，不做成假字）
  const columns = [
    { c: 9, n: 10 },
    { c: 8, n: 7 },
    { c: 6, n: 4 },
  ].map(({ c, n }, ci) => {
    const cx = x0 + c * cell + cell / 2;
    let d = `M${cx} ${y0 + 1.6}`;
    for (let r = 0; r < n; r++) {
      const top = y0 + r * cell;
      const w = 1.4 + ((r * 5 + ci * 3) % 4) * 0.35;
      const lean = r % 2 === 0 ? 1 : -1;
      d += ` C${cx + w * lean} ${top + 2.2}, ${cx - w * lean} ${top + 4.2}, ${cx + 0.4 * lean} ${top + 5.2}`;
      d += ` q${-w * lean} 0.8 ${0.2 * lean} ${cell - 5.2 + 1.6}`;
    }
    return d;
  });
  return (
    <svg
      viewBox="0 0 92 114"
      className="size-full drop-shadow-[0_8px_10px_rgb(0_0_0/0.26)]"
    >
      <defs>
        <linearGradient id="ms-paper" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6eed9" />
          <stop offset="1" stopColor="#ecdfc1" />
        </linearGradient>
        <radialGradient id="ms-age" cx="0.5" cy="0.5" r="0.75">
          <stop offset="0.6" stopColor="#a07a3c" stopOpacity="0" />
          <stop offset="1" stopColor="#a07a3c" stopOpacity="0.22" />
        </radialGradient>
        <filter id="ms-fiber" x="0" y="0" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="1.1"
            numOctaves="3"
            seed="11"
          />
          <feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.25  0 0 0 0 0.1  0 0 0 0.16 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <filter id="ms-ink" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.9"
            numOctaves="2"
            seed="3"
            result="n"
          />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="0.8" />
          <feGaussianBlur stdDeviation="0.15" />
        </filter>
      </defs>
      <rect width="92" height="114" rx="1" fill="url(#ms-paper)" />
      <rect width="92" height="114" rx="1" filter="url(#ms-fiber)" />
      <rect width="92" height="114" rx="1" fill="url(#ms-age)" />
      {/* 极细浅绿格线 + 外框 */}
      <g fill="none" stroke="#7f9e82" strokeOpacity="0.5" strokeWidth="0.25">
        {gx.map((x) => (
          <line key={`x${x}`} x1={x} y1={y0} x2={x} y2={y0 + rows * cell} />
        ))}
        {gy.map((y) => (
          <line key={`y${y}`} x1={x0} y1={y} x2={x0 + cols * cell} y2={y} />
        ))}
        <rect
          x={x0 - 1.2}
          y={y0 - 1.2}
          width={cols * cell + 2.4}
          height={rows * cell + 2.4}
          strokeWidth="0.45"
        />
      </g>
      {/* 铅色钢笔字迹：行草连笔，带轻微墨水晕染 */}
      <g
        stroke="#3a3631"
        strokeOpacity="0.42"
        strokeWidth="0.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        filter="url(#ms-ink)"
      >
        {columns.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      {/* 红笔批注：圈出一个词 + 旁边一笔勾 */}
      <g
        stroke="#b5463b"
        strokeOpacity="0.78"
        strokeWidth="0.6"
        strokeLinecap="round"
        fill="none"
        filter="url(#ms-ink)"
      >
        <ellipse
          cx={x0 + 8 * cell + cell / 2}
          cy={y0 + 3.5 * cell}
          rx="4.6"
          ry="9"
          transform={`rotate(-4 ${x0 + 8.5 * cell} ${y0 + 3.5 * cell})`}
        />
        <path
          d={`M${x0 + 4.2 * cell} ${y0 + 5.4 * cell} q3 1.4 5.4 -2.4 M${x0 + 4.4 * cell} ${y0 + 6.6 * cell} q4 -0.6 7 0.2`}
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
      <circle
        cx="50"
        cy="50"
        r="49.2"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.14"
        strokeWidth="0.6"
      />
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
