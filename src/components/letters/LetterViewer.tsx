// 羊皮纸信笺阅读器：艾米的信 / 艾尔玛的日记，换页时带翻纸动画；可一键跳转另一视角的呼应篇。
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeftRight, Music2 } from 'lucide-react'
import { letterById, locationById, songById } from '../../data'
import { useArchiveStore } from '../../store/useArchiveStore'
import type { Letter } from '../../types'
import { PERSPECTIVE_COLOR } from '../map/geo'
import { alpha } from '../../theme'
import { PhotoClip } from '../photo/LocationPostcard'

const KANJI_NUM = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
const kanji = (n: number) => (n <= 10 ? KANJI_NUM[n] : n < 20 ? `十${KANJI_NUM[n - 10]}` : `${KANJI_NUM[Math.floor(n / 10)]}十${n % 10 ? KANJI_NUM[n % 10] : ''}`)

export function LetterViewer() {
  const activeLetterId = useArchiveStore((s) => s.activeLetterId)
  const letter = letterById.get(activeLetterId)!

  return (
    <div>
      <div className="[perspective:1400px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={letter.id}
            initial={{ opacity: 0, rotateY: -14, x: 24 }}
            animate={{ opacity: 1, rotateY: 0, x: 0 }}
            exit={{ opacity: 0, rotateY: 12, x: -24 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: 'left center' }}
          >
            <Parchment letter={letter} />
          </motion.div>
        </AnimatePresence>
      </div>
      <LetterLinks letter={letter} />
    </div>
  )
}

function Parchment({ letter }: { letter: Letter }) {
  const loc = letter.locationId ? locationById.get(letter.locationId) : null
  const isAmy = letter.author === 'amy'
  const seq = letter.order - (isAmy ? 0 : 8)
  const place = loc?.region ?? 'Japan'

  return (
    <article className="parchment relative overflow-hidden px-6 pb-5 pt-5 sm:px-7">
      {/* 信头与邮戳同排：邮戳占独立的一列，长日期（如「8月31日 / 封箱告别」）只会在左列内换行，不会压到邮戳上 */}
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] uppercase tracking-[0.2em] text-parchment-ink/55">
            {isAmy ? 'Letter' : 'Diary'} {String(seq).padStart(2, '0')} · {letter.dateLabel}
          </p>
          <h3 className="mt-1 font-display text-2xl font-semibold leading-tight">
            {isAmy ? `Letter ${seq}` : `Diary ${seq}`}: {loc?.region ?? 'Sekimachi'}
          </h3>
          <p lang="ja" className="font-serif text-sm font-semibold text-parchment-ink/80">
            （{isAmy ? `手紙${kanji(seq)}` : `日記${kanji(seq)}`}、{letter.titleJa.replace(/^.*?（|）$/g, '')}）
          </p>
        </div>
        <Postmark place={place} date={letter.dateLabel.split('/')[0].trim()} color={isAmy ? 'var(--postmark-amy)' : 'var(--postmark-elma)'} />
      </header>

      <p className="mt-4 font-hand text-lg leading-relaxed text-parchment-ink/85">{isAmy ? 'Dear Elma,' : 'Dear Amy,'}</p>
      {letter.excerptJa && <blockquote lang="ja" className="mt-1 font-serif text-[17px] leading-relaxed">「{letter.excerptJa}」</blockquote>}
      <p className="mt-3 text-[13px] leading-[1.85] text-parchment-ink/80">{letter.summaryZh}</p>

      <footer className="mt-4 flex items-end justify-between gap-4 border-t border-parchment-ink/15 pt-3">
        <span className="flex items-end gap-3">
          {/* 随信附照：点击唤起灯箱 */}
          {loc && <PhotoClip loc={loc} className="-mb-1 shrink-0" />}
          <span className="text-[11px] text-parchment-ink/55">{loc ? loc.nameZh : '日本 · 关町'}</span>
        </span>
        <span className="font-hand text-base text-parchment-ink/80">— {isAmy ? 'Amy' : 'Elma'}</span>
      </footer>
    </article>
  )
}

function Postmark({ place, date, color }: { place: string; date: string; color: string }) {
  return (
    <svg viewBox="0 0 100 100" className="-mr-2 -mt-1 size-[72px] shrink-0 -rotate-12 opacity-60" aria-hidden>
      <defs>
        <path id="pm-arc" d="M 50 50 m -34 0 a 34 34 0 1 1 68 0" />
      </defs>
      <circle cx="50" cy="50" r="44" fill="none" stroke={color} strokeWidth="2.5" />
      <circle cx="50" cy="50" r="30" fill="none" stroke={color} strokeWidth="1.2" />
      <text fill={color} fontSize="11" fontFamily="Cormorant Garamond, serif" letterSpacing="2">
        <textPath href="#pm-arc" startOffset="50%" textAnchor="middle">
          {place.toUpperCase()}
        </textPath>
      </text>
      <text x="50" y="56" textAnchor="middle" fill={color} fontSize="12" fontFamily="Noto Serif JP, serif">
        {date.length > 7 ? date.slice(0, 7) : date}
      </text>
      <path d="M 2 74 q 12 -6 24 0 t 24 0 t 24 0 t 24 0" fill="none" stroke={color} strokeWidth="1.4" />
      <path d="M 2 82 q 12 -6 24 0 t 24 0 t 24 0 t 24 0" fill="none" stroke={color} strokeWidth="1.4" />
    </svg>
  )
}

/** 呼应篇跳转 + 关联曲目 */
function LetterLinks({ letter }: { letter: Letter }) {
  const selectLetter = useArchiveStore((s) => s.selectLetter)
  const selectSong = useArchiveStore((s) => s.selectSong)
  const activeSongId = useArchiveStore((s) => s.activeSongId)

  return (
    <div className="mt-3 space-y-2.5">
      <div className="flex flex-wrap gap-2">
        {letter.echoLetterIds.map((id) => {
          const echo = letterById.get(id)!
          const c = PERSPECTIVE_COLOR[echo.author]
          return (
            <button
              key={id}
              onClick={() => selectLetter(id)}
              className="group flex min-w-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-left text-xs transition hover:bg-veil/5"
              style={{ borderColor: `${alpha(c, 0.33)}`, color: c }}
              title="跳转到另一视角的呼应篇"
            >
              <ArrowLeftRight className="size-3.5 shrink-0 transition group-hover:scale-110" />
              <span className="truncate">
                {echo.author === 'amy' ? '艾米的信' : '艾尔玛日记'} · {echo.dateLabel}
              </span>
            </button>
          )
        })}
      </div>
      <div lang="ja" className="flex flex-wrap items-center gap-1.5">
        <Music2 className="size-3.5 text-mist" />
        {letter.relatedSongIds.map((id) => {
          const s = songById.get(id)!
          const c = PERSPECTIVE_COLOR[s.perspective]
          const on = id === activeSongId
          return (
            <button
              key={id}
              onClick={() => selectSong(id)}
              className="rounded-md border px-2 py-0.5 font-serif text-xs transition hover:bg-veil/5"
              style={{ borderColor: `${alpha(c, on ? 0.8 : 0.25)}`, color: on ? c : `${alpha(c, 0.73)}`, background: on ? `${alpha(c, 0.09)}` : undefined }}
            >
              {s.titleJa}
            </button>
          )
        })}
      </div>
    </div>
  )
}
