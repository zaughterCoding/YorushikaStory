// Part 3 展示用的小工具：视角徽章、卡带面文案
import type { ChapterPerspective, TapeSide } from '../../types'

export const PERSPECTIVE_LABEL: Record<ChapterPerspective, string> = {
  thief: '音乐小偷',
  boy: '少年',
  narrator: '旁白',
}

export const SIDE_META: Record<TapeSide, { ja: string; zh: string; year: number; en: string }> = {
  A: { ja: '盗作', zh: '盗作', year: 2020, en: 'Plagiarism' },
  B: { ja: '創作', zh: '创作', year: 2021, en: 'Creation' },
}

/** 章节中文标题常带副题（「幼年期：旧唱片与夏日的憧憬」），列表里只取冒号后的部分 */
export const shortTitleZh = (titleZh: string) => titleZh.split(/[：:]/).pop() ?? titleZh
