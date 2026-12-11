// Home 档案总大厅（#/）：日本当代美术馆入口式的策展总览。
// 六间展厅以「平面图」式的发丝线网格陈列：卡片上半部是陈列官方专辑封面 / 标志性载体的橱窗（ExhibitShowcase），
// 悬停 / 聚焦时橱窗展品做各自的微动效，氛围背景换成该展厅的色调；
// 可探索的篇章直接进入，其余打开「展厅预告浮层」。手机端为单栏卡片流，Part 2 置顶并标注「推荐先看」。
import { motion } from "framer-motion";
import { ArrowDown, ArrowRight, MailPlus, Ticket } from "lucide-react";
import { useState } from "react";
import { ExhibitShowcase } from "../components/home/ExhibitShowcase";
import { UniverseConstellation } from "../components/home/UniverseConstellation";
import { useArcAccent } from "../components/layout/ArcSwitcher";
import { Footer } from "../components/layout/Footer";
import { LogoMark, ThemeToggle } from "../components/layout/TopNav";
import { REPO_URL } from "../components/photo/photo";
import { PlayerCapsule } from "../components/player/PlayerCapsule";
import { RerecordingShelf } from "../components/player/RerecordingCompare";
import { SearchButton } from "../components/search/SearchButton";
import {
  ARCS,
  DEFAULT_ARC_ID,
  partLabel,
  STATUS_LABEL_ZH,
  type ArcMeta,
} from "../config/arcs";
import { allSongs } from "../data";
import { usePassportStore } from "../store/usePassportStore";
import { useRouteStore } from "../store/useRouteStore";

const count = (s: ArcMeta["status"]) =>
  ARCS.filter((a) => a.status === s).length;
/** 六间展厅全部开放：Hero 计数与 Colophon 改为常设展的归档摘要 */
const ALL_OPEN = ARCS.every((a) => a.status === "available");

export function HomeView() {
  return (
    <>
      <HomeHeader />
      <main className="mx-auto w-full max-w-[1240px] flex-1 px-5 sm:px-8 lg:px-12">
        <Hero />
        <ExhibitGrid />
        <UniverseConstellation />
        <RerecordingShelf />
        <Colophon />
      </main>
      <Footer />
    </>
  );
}

function HomeHeader() {
  return (
    <header className="relative z-30 pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-[1240px] items-center gap-3 px-5 py-3 sm:px-8 lg:px-12 lg:py-4">
        <LogoMark />
        <div className="leading-tight">
          <p className="whitespace-nowrap font-display text-[17px] font-semibold tracking-wide text-foam sm:text-xl">
            YORUSHIKA ARCHIVE
          </p>
          <p className="whitespace-nowrap font-serif text-[11px] text-foam/65 sm:text-xs">
            ヨルシカ文学・音楽アーカイブ
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <SearchButton wide />
          <ThemeToggle />
          {/* 全局迷你播放器：在大厅与展厅之间切换时音乐不中断（手机端为吸底播放条） */}
          <div className="max-md:hidden">
            <PlayerCapsule />
          </div>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="pb-10 pt-10 sm:pt-16 lg:pb-14 lg:pt-24">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      >
        <p className="flex items-center gap-3 text-[11px] uppercase tracking-[0.32em] text-mist">
          <span className="h-px w-8 bg-mist/50" aria-hidden />
          The Archive · 档案总大厅
        </p>
        <h1
          className="mt-6 font-serif text-[34px] font-medium leading-tight tracking-[0.06em] text-foam sm:text-5xl lg:text-[56px]"
          lang="ja"
        >
          六つの展示室
        </h1>
        <p className="mt-3 font-serif text-lg text-foam/75 sm:text-xl">
          六间展厅，一座为夜鹿而设的文学档案馆
        </p>
        <p className="mt-6 max-w-xl text-[14px] leading-[1.95] text-foam/70 sm:text-[15px]">
          以发行年份为序，把 ヨルシカ
          的作品陈列为六间展厅。每一间都换一种「载体」重述它的故事——胶片、木箱、卡带、画廊、邮筒与唱片架。
        </p>
        <p className="mt-6 font-mono text-[11px] tracking-wider text-mist">
          {ALL_OPEN ? (
            <>
              {count("available")} 间常设展厅 · {allSongs.length} 曲归档 ·
              2017–2026
            </>
          ) : (
            <>
              {count("available")} 间开放 · {count("in_progress")} 间筹备中 ·{" "}
              {count("coming_soon")} 间敬请期待
            </>
          )}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          {/* 哈希路由下不能用 href="#…"：改为按钮平滑滚动到星图 */}
          <button
            type="button"
            onClick={() =>
              document.getElementById("universe-constellation")?.scrollIntoView({
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                block: "start",
              })
            }
            className="group inline-flex items-center gap-1.5 rounded-full border border-veil/15 px-3.5 py-1.5 text-[12px] text-foam/75 transition-colors hover:border-foam/30 hover:text-foam"
          >
            探索全宇宙意象星图
            <ArrowDown className="size-3.5 transition-transform group-hover:translate-y-0.5" />
          </button>
          <TicketPill />
        </div>
        <NightWhisper />
      </motion.div>
    </section>
  );
}

/** 观展票根入口：随时查看已集的展厅印章 */
function TicketPill() {
  const stamped = usePassportStore((s) => s.visitedArcs.length);
  const openTicket = usePassportStore((s) => s.openTicket);
  return (
    <button
      type="button"
      onClick={openTicket}
      aria-haspopup="dialog"
      aria-label={`观展票根：已集印章 ${stamped} / ${ARCS.length}`}
      className="group inline-flex items-center gap-1.5 rounded-full border border-dashed border-veil/20 px-3.5 py-1.5 text-[12px] text-foam/70 transition-colors hover:border-foam/30 hover:text-foam"
    >
      <Ticket className="size-3.5 -rotate-12 transition-transform group-hover:rotate-0 motion-reduce:transition-none" />
      观展票根 · <span className="font-mono tabular-nums">{stamped}/{ARCS.length}</span>
    </button>
  );
}

/**
 * 彩蛋：8 月 31 日（夏天的最后一天）与深夜 0–5 点入馆时，Hero 里多出一行很轻的低语；
 * 平日白天什么也不渲染。
 */
function NightWhisper() {
  const [line] = useState(() => {
    const now = new Date();
    if (now.getMonth() === 7 && now.getDate() === 31)
      return "8/31 · 八月、某、月明かり — 夏の終わり、木箱を閉じる日";
    const h = now.getHours();
    if (h >= 0 && h < 5) return "深夜開館 · 夜はもうすぐ明けるから";
    return null;
  });
  if (!line) return null;
  return (
    <p
      lang="ja"
      className="mt-5 flex items-center gap-2.5 font-serif text-[12.5px] italic tracking-wide text-mist/90"
    >
      <span className="h-px w-5 bg-mist/40" aria-hidden />
      {line}
    </p>
  );
}

function ExhibitGrid() {
  return (
    <motion.ul
      aria-label="六展厅"
      className="grid gap-px overflow-hidden rounded-2xl border border-veil/10 bg-veil/10 shadow-[0_24px_60px_-40px_rgb(15_23_42/0.45)] md:grid-cols-2 lg:grid-cols-3"
      initial="hidden"
      animate="show"
      variants={{
        show: { transition: { staggerChildren: 0.07, delayChildren: 0.25 } },
      }}
    >
      {ARCS.map((a) => (
        <ExhibitCard key={a.id} arc={a} />
      ))}
    </motion.ul>
  );
}

function ExhibitCard({ arc }: { arc: ArcMeta }) {
  const enterArc = useRouteStore((s) => s.enterArc);
  const setAmbient = useRouteStore((s) => s.setAmbientArc);
  const ambientArcId = useRouteStore((s) => s.ambientArcId);
  const accent = useArcAccent()(arc);
  const open = arc.status === "available";
  const featured = arc.id === DEFAULT_ARC_ID;
  const lit = ambientArcId === arc.id;

  return (
    <motion.li
      className={featured ? "max-md:order-first" : ""}
      variants={{
        hidden: { opacity: 0, y: 14 },
        show: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
        },
      }}
    >
      <button
        type="button"
        onClick={() => enterArc(arc.id)}
        onMouseEnter={() => setAmbient(arc.id)}
        onMouseLeave={() => setAmbient(null)}
        onFocus={() => setAmbient(arc.id)}
        onBlur={() => setAmbient(null)}
        aria-label={`${partLabel(arc)} ${arc.titleJa}（${arc.titleZh}）· ${open ? "进入展厅" : `${STATUS_LABEL_ZH[arc.status]}，查看展厅预告`}`}
        className="group relative flex h-full w-full flex-col bg-deep/80 text-left transition-colors duration-500 hover:bg-deep/55 focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--arc)] [[data-theme=dark]_&]:bg-deep/60 [[data-theme=dark]_&]:hover:bg-deep/35"
        style={{ "--arc": accent } as React.CSSProperties}
      >
        {/* 陈列橱窗：PART 编号与状态胶囊浮在橱窗上方两角 */}
        <div className="relative">
          <ExhibitShowcase arcId={arc.id} />
          <div className="absolute inset-x-0 top-0 flex items-center gap-2 px-6 pt-4 sm:px-7 lg:px-8">
            <span className="font-mono text-[11px] tracking-[0.2em] text-[var(--arc)]">
              {partLabel(arc)}
            </span>
            {featured && (
              <span className="rounded-full border border-[var(--arc)]/40 px-2 py-px text-[10px] text-[var(--arc)] md:hidden">
                推荐先看
              </span>
            )}
            <span className="ml-auto">
              <StatusBadge arc={arc} />
            </span>
          </div>
        </div>

        {/* 顶部强调线：悬停时从左向右展开 */}
        <span
          aria-hidden
          className={`absolute inset-x-0 top-0 z-10 h-0.5 origin-left bg-[var(--arc)] transition-transform duration-500 ${lit ? "scale-x-100" : "scale-x-0"} group-hover:scale-x-100`}
        />

        <div className="flex flex-1 flex-col p-6 pt-5 sm:p-7 sm:pt-6 lg:p-8 lg:pt-6">
          <div className="min-w-0">
            <h2
              lang="ja"
              className="font-serif text-[26px] font-medium leading-snug tracking-wide text-foam lg:text-[28px]"
            >
              {arc.titleJa}
            </h2>
            <p className="mt-1 text-sm text-foam/70">
              {arc.titleZh}
              <span className="text-mist"> · {arc.years}</span>
            </p>
          </div>

          <p className="mt-4 text-[13px] leading-relaxed text-mist">
            {arc.subtitleZh}
          </p>

          {arc.albums.length > 0 && (
            <ul className="mt-5 space-y-1 md:mt-auto md:pt-6">
              {arc.albums.map((al) => (
                <li
                  key={al.titleJa}
                  className="flex items-baseline gap-2 text-[12.5px]"
                >
                  <span
                    lang="ja"
                    className="min-w-0 truncate font-serif text-foam/85"
                  >
                    『{al.titleJa}』
                  </span>
                  <span className="ml-auto shrink-0 font-mono text-[11px] text-mist">
                    {al.year}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {arc.albums.length === 0 && (
            <p className="mt-5 text-[12.5px] text-foam/60 md:mt-auto md:pt-6">
              未收录单曲 · 影视联动作品
            </p>
          )}

          <div className="mt-5 flex items-center gap-3 border-t border-veil/10 pt-4">
            <span className="text-[12px] text-mist">
              <span className="mr-1.5 text-mist/70">载体</span>
              {arc.carrierLabelZh}
            </span>
            <span
              className={`ml-auto inline-flex shrink-0 items-center gap-1 text-[12px] transition-transform duration-300 ${open ? "font-medium text-[var(--arc)] group-hover:translate-x-0.5" : "text-mist group-hover:text-foam/80"}`}
            >
              {open ? (
                <>
                  进入展厅 <ArrowRight className="size-3.5" />
                </>
              ) : (
                "查看预告"
              )}
            </span>
          </div>
        </div>
      </button>
    </motion.li>
  );
}

function StatusBadge({ arc }: { arc: ArcMeta }) {
  if (arc.status === "available")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--arc)] px-2.5 py-0.5 text-[11px] font-medium text-on-accent">
        可探索 <ArrowRight className="size-3" />
      </span>
    );
  if (arc.status === "in_progress")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[var(--arc)]/50 px-2.5 py-0.5 text-[11px] text-[var(--arc)]">
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--arc)] opacity-60" />
          <span className="relative inline-flex size-1.5 rounded-full bg-[var(--arc)]" />
        </span>
        {STATUS_LABEL_ZH[arc.status]}
      </span>
    );
  return (
    <span className="rounded-full border border-veil/10 px-2.5 py-0.5 text-[11px] text-mist">
      {STATUS_LABEL_ZH[arc.status]}
    </span>
  );
}

/** 展馆说明：开源共创入口 */
function Colophon() {
  return (
    <section className="grid gap-6 py-12 text-[13px] leading-relaxed text-mist sm:grid-cols-[auto_1fr] sm:gap-10 lg:py-16">
      <p className="text-[11px] uppercase tracking-[0.3em]">Colophon</p>
      <div className="max-w-2xl space-y-2">
        <p>
          每间展厅的数据都是公开的 JSON
          文件：曲目、书信、互文与圣地坐标都可以逐条核对。
          {ALL_OPEN
            ? "六间常设展厅已全部开放，展品仍会随考据持续补订。"
            : "展厅按策展进度陆续开放，未开放的展厅可以点开查看预告。"}
        </p>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-foam/80 underline-offset-4 transition hover:text-foam hover:underline"
        >
          <MailPlus className="size-3.5" /> 欢迎在 GitHub 参与共创
        </a>
      </div>
    </section>
  );
}
