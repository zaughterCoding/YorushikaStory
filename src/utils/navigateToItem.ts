// 跨展厅导航：从任意位置（全馆检索、播放器、互文卡片）精确落到某篇章里的某首曲目 / 某本书 / 某个地标 / 某个意象。
// 先把目标篇章的 store 对准目标，再进入展厅——进入时 useArcLifecycle 看到「当前曲目」已属于该篇章，便不会再改写焦点。
import { allSongById, gentouSongById, gentouLiteraryWorkById, locationById, nininLetterBySong } from '../data'
import { useArchiveStore } from '../store/useArchiveStore'
import { useExtrasStore } from '../store/useExtrasStore'
import { useGentouStore } from '../store/useGentouStore'
import { useNatsuStore } from '../store/useNatsuStore'
import { useNininStore } from '../store/useNininStore'
import { usePlagiarismStore } from '../store/usePlagiarismStore'
import { usePlayerStore } from '../store/usePlayerStore'
import { useRouteStore } from '../store/useRouteStore'
import { useTourStore } from '../store/useTourStore'

/** 进入篇章：收起该篇章正在进行的导览（全屏导览会挡住落点）；已在该篇章时不重复进入 */
function enter(arcId: string) {
  const route = useRouteStore.getState().route
  const already = route.name === 'arc' && route.arcId === arcId
  if (arcId === 'amy-elma') {
    const tour = useTourStore.getState()
    if (tour.active) tour.exit()
    // 序章卡片只在「首次进入」时自动弹出；经检索 / 跳转直达时视为已读，避免挡住落点
    if (tour.welcomeOpen || !already) tour.dismissWelcome()
  } else if (arcId === 'natsukusa') useNatsuStore.getState().endTour()
  else if (arcId === 'plagiarism') usePlagiarismStore.getState().endTour()
  else if (arcId === 'gentou') useGentouStore.getState().endTour()
  else if (arcId === 'nininshou') useNininStore.getState().endTour()
  else if (arcId === 'extras') useExtrasStore.getState().endTour()

  if (!already) useRouteStore.getState().enterArc(arcId)
}

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * 等目标视图挂载（子视图切换有约 0.3s 的淡入淡出）后，把带 data-anchor 的元素滚到视口中央并短暂描一道光。
 * 最多等待约 2 秒；找不到（如被视图内的本地筛选挡住）则静默放弃。
 */
export function revealAnchor(anchor: string) {
  if (typeof window === 'undefined') return
  const selector = `[data-anchor="${CSS.escape(anchor)}"]`
  const started = performance.now()
  const tick = () => {
    const el = document.querySelector<HTMLElement>(selector)
    if (el) {
      el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' })
      el.classList.remove('search-flash')
      // 强制重排，保证重复定位同一条目时动画能重新播放
      void el.offsetWidth
      el.classList.add('search-flash')
      window.setTimeout(() => el.classList.remove('search-flash'), 2000)
      return
    }
    if (performance.now() - started < 2000) requestAnimationFrame(tick)
  }
  // 等一帧：让 store 变更先触发渲染
  requestAnimationFrame(tick)
}

export interface JumpToSongOptions {
  /** 落地后立即播放 */
  play?: boolean
  /** 播放时跳到的秒数（互文卡片时间戳） */
  seekSec?: number | null
}

/** 前往曲目所在展厅并聚焦它；opts.play 时从 R2 播放（可指定起播秒数） */
export function jumpToSong(songId: string, opts?: JumpToSongOptions) {
  const song = allSongById.get(songId)
  if (!song) return
  const arcId = song.arc

  if (arcId === 'natsukusa') {
    useNatsuStore.getState().showInProjector(songId)
  } else if (arcId === 'amy-elma') {
    const archive = useArchiveStore.getState()
    archive.setView('letters')
    // focusSong：若有书信提及该曲，时间轴同步跳到那封信，再把当前曲目对准它
    archive.focusSong(songId)
    if (useArchiveStore.getState().activeSongId !== songId) archive.selectSong(songId)
  } else if (arcId === 'plagiarism') {
    const plag = usePlagiarismStore.getState()
    plag.setView('tape')
    plag.focusSong(songId)
  } else if (arcId === 'gentou') {
    useGentouStore.getState().showInGallery(songId)
  } else if (arcId === 'nininshou') {
    const ninin = useNininStore.getState()
    const letter = nininLetterBySong(songId)
    if (letter) ninin.showLetter(letter.id)
    else ninin.setView('letters')
    // showLetter 会把当前曲目设为书简的第一首；focusSong 再精确对准目标曲目
    ninin.focusSong(songId)
  } else if (arcId === 'extras') {
    useExtrasStore.getState().showOnTurntable(songId)
  } else {
    useArchiveStore.setState({ activeSongId: songId })
  }

  enter(arcId)
  if (opts?.play) void usePlayerStore.getState().playSongAt(songId, opts.seekSec ?? null)
}

/** Part 4 文学书架：前往并定位到某部原著的藏书票 */
export function jumpToLiteraryWork(workId: string) {
  if (!gentouLiteraryWorkById.has(workId)) return
  useGentouStore.setState({ view: 'library' })
  enter('gentou')
  revealAnchor(`lit-${workId}`)
}

/**
 * 前往某篇章的互文 / 出处视图并定位到某条考据（arcId 为该条目所在的数据文件篇章，跨篇章条目亦然）。
 * Part 4 的文学条目落到书架上的原著；其余落到画廊中引用它的第一幅画。
 */
export function jumpToIntertext(arcId: string, intertextId: string, opts?: { literaryWorkId?: string; songIds?: string[] }) {
  if (arcId === 'amy-elma') {
    const archive = useArchiveStore.getState()
    archive.setView('intertext')
    archive.selectIntertext(intertextId)
    enter(arcId)
    return
  }
  if (arcId === 'gentou') {
    if (opts?.literaryWorkId && gentouLiteraryWorkById.has(opts.literaryWorkId)) return jumpToLiteraryWork(opts.literaryWorkId)
    const own = opts?.songIds?.find((id) => gentouSongById.has(id))
    if (own) return jumpToSong(own)
    useGentouStore.setState({ view: 'library' })
    return enter(arcId)
  }
  if (arcId === 'plagiarism') usePlagiarismStore.setState({ view: 'sources' })
  else if (arcId === 'nininshou') useNininStore.setState({ view: 'quotes', quoteFilter: 'all' })
  else if (arcId === 'natsukusa') useNatsuStore.setState({ view: 'origins', originFilter: 'all' })
  else if (arcId === 'extras') useExtrasStore.setState({ view: 'origins', originFilter: 'all' })
  else return
  enter(arcId)
  revealAnchor(`inter-${intertextId}`)
}

/** Part 2 聖地巡礼：前往地图并聚焦某个地标（时间轴同步到该地点的书信） */
export function jumpToLocation(locationId: string) {
  if (!locationById.has(locationId)) return
  const archive = useArchiveStore.getState()
  archive.setView('pilgrimage')
  archive.selectLocation(locationId)
  enter('amy-elma')
}

/** 前往某篇章的意象星图并选中某个意象（星图抽屉 / 面板默认收起的篇章会自动展开） */
export function jumpToMotif(arcId: string, motifId: string) {
  if (arcId === 'amy-elma') {
    useArchiveStore.setState({ view: 'letters', selectedMotifId: motifId, hoveredMotifId: null })
  } else if (arcId === 'natsukusa') {
    useNatsuStore.setState({ view: 'projector', motifDrawerOpen: true, selectedMotifId: motifId, hoveredMotifId: null })
  } else if (arcId === 'plagiarism') {
    usePlagiarismStore.setState({ view: 'tape', selectedMotifId: motifId, hoveredMotifId: null })
    usePlagiarismStore.getState().setMotifOpen(true)
  } else if (arcId === 'gentou') {
    useGentouStore.setState({ view: 'gallery', motifDrawerOpen: true, selectedMotifId: motifId, hoveredMotifId: null })
  } else if (arcId === 'nininshou') {
    useNininStore.setState({ view: 'letters', mobilePane: 'read', motifPanelOpen: true, selectedMotifId: motifId, hoveredMotifId: null })
  } else if (arcId === 'extras') {
    useExtrasStore.setState({ view: 'listening', motifDrawerOpen: true, selectedMotifId: motifId, hoveredMotifId: null })
  } else return
  enter(arcId)
}
