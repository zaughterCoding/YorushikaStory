// 全站音频引擎：单例 <audio>（Cloudflare R2 直链）+ Web Audio AnalyserNode 驱动频谱动画。
// R2 与站点不同源：<audio> 必须带 crossOrigin="anonymous"，且 R2 桶需放行 GET / HEAD 与 Range 跨域头，
// 否则 createMediaElementSource 会把输出静音。

const AUDIO_BASE_URL = (import.meta.env.VITE_AUDIO_BASE_URL ?? '').trim().replace(/\/+$/, '')

/** 是否已配置 VITE_AUDIO_BASE_URL */
export const audioBaseConfigured = AUDIO_BASE_URL !== ''

/** 曲目的 R2 音频地址：`${baseUrl}/${song.id}.m4a`；未配置根地址时返回 null */
export function audioUrl(songId: string): string | null {
  return audioBaseConfigured ? `${AUDIO_BASE_URL}/${encodeURIComponent(songId)}.m4a` : null
}

class AudioEngine {
  readonly audio = new Audio()
  private ctx: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private bins: Uint8Array<ArrayBuffer> | null = null

  constructor() {
    // 只拉元数据：页面打开时不会并发下载音频本体
    this.audio.preload = 'metadata'
    this.audio.crossOrigin = 'anonymous'
  }

  /** AudioContext 必须在用户手势后创建 / 恢复；不支持 Web Audio 时退化为纯 <audio> 播放（无频谱） */
  private ensureGraph() {
    if (this.ctx) return
    try {
      this.ctx = new AudioContext()
      const source = this.ctx.createMediaElementSource(this.audio)
      this.analyser = this.ctx.createAnalyser()
      this.analyser.fftSize = 128
      this.analyser.smoothingTimeConstant = 0.82
      this.bins = new Uint8Array(this.analyser.frequencyBinCount)
      source.connect(this.analyser)
      this.analyser.connect(this.ctx.destination)
    } catch {
      this.analyser = null
      this.bins = null
    }
  }

  /** 加载地址；同一地址上次加载失败时强制重新请求（便于重试） */
  load(url: string) {
    if (this.audio.src !== url || this.audio.error) this.audio.src = url
  }

  async play() {
    this.ensureGraph()
    if (this.ctx?.state === 'suspended') await this.ctx.resume().catch(() => undefined)
    await this.audio.play()
  }

  pause() {
    this.audio.pause()
  }

  seek(sec: number) {
    if (Number.isFinite(sec)) this.audio.currentTime = sec
  }

  setVolume(volume: number, muted: boolean) {
    this.audio.volume = volume
    this.audio.muted = muted
  }

  /** 频谱（0~255），未播放时返回 null */
  frequencies(): Uint8Array | null {
    if (!this.analyser || !this.bins || this.audio.paused) return null
    this.analyser.getByteFrequencyData(this.bins)
    return this.bins
  }
}

export const audioEngine = new AudioEngine()
