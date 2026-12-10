// Phase 1 临时占位：放映机预热中（Phase 2/3 替换为正式视图）。
import { NATSU_ROLL_LABEL, NATSU_ROLLS, natsuSongsByRoll } from '../../data'
import { playNatsuSong, useNatsuActiveSongId } from '../../store/useNatsuStore'

export function Warmup({ title }: { title: string }) {
  const active = useNatsuActiveSongId()
  return (
    <section className="glass-panel mx-auto max-w-3xl p-6">
      <p className="font-mono text-[11px] tracking-[0.3em] text-mist">KODAK · YORUSHIKA SUMMER · WARMING UP</p>
      <h1 className="mt-2 font-serif text-2xl text-foam">{title}</h1>
      <p className="mt-1 text-sm text-mist">放映机预热中——胶片轨与透光放映窗即将上片。</p>
      {NATSU_ROLLS.map((roll) => (
        <div key={roll} className="mt-5">
          <h2 className="text-xs tracking-wider" style={{ color: `var(--roll-0${NATSU_ROLL_LABEL[roll].no})` }}>
            Roll 0{NATSU_ROLL_LABEL[roll].no} · <span lang="ja">{NATSU_ROLL_LABEL[roll].ja}</span>
          </h2>
          <ol className="mt-2 grid gap-1 sm:grid-cols-2">
            {natsuSongsByRoll(roll).map((s) => (
              <li key={s.id}>
                <button
                  onClick={() => playNatsuSong(s.id)}
                  className={`flex w-full items-baseline gap-2 rounded-md px-2 py-1 text-left text-sm transition hover:bg-veil/5 ${s.id === active ? 'bg-veil/[0.06] text-foam' : 'text-foam/80'}`}
                >
                  <span className="font-mono text-[11px] text-mist">{s.frameCode}</span>
                  <span lang="ja">{s.titleJa}</span>
                  {s.isInstrumental && <span className="text-[10px] text-mist">Inst.</span>}
                </button>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  )
}
