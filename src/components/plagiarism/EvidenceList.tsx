// 「磁带与档案」中栏下半：与当前章节 / 曲目关联的证物（当前曲目相关者优先，古典乐致敬其次）。
import { useMemo } from 'react'
import { plagChapterById, plagIntertexts } from '../../data'
import { usePlagActiveSongId, usePlagiarismStore } from '../../store/usePlagiarismStore'
import { EvidenceCard } from './EvidenceCard'

export function useChapterEvidence() {
  const chapterId = usePlagiarismStore((s) => s.activeChapterId)
  const songId = usePlagActiveSongId()
  const list = useMemo(() => {
    const songs = new Set(plagChapterById.get(chapterId)?.relatedSongIds ?? [])
    if (songId) songs.add(songId)
    const refs = (i: (typeof plagIntertexts)[number], id: string | null) => !!id && i.references.some((r) => r.songId === id)
    return plagIntertexts
      .filter((i) => i.references.some((r) => songs.has(r.songId)))
      .sort((a, b) => Number(refs(b, songId)) - Number(refs(a, songId)) || Number(!!b.classicalMusic) - Number(!!a.classicalMusic))
  }, [chapterId, songId])
  return { list, songId }
}

export function EvidenceList() {
  const { list, songId } = useChapterEvidence()
  if (!list.length) return <p className="px-1 py-6 text-center text-sm text-mist">本章暂无收录的互文证物。</p>
  return (
    <div className="space-y-3">
      {list.map((i) => (
        <EvidenceCard key={i.id} inter={i} activeSongId={songId} />
      ))}
    </div>
  )
}
