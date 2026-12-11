/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Cloudflare R2 音频根地址：音频为 `${VITE_AUDIO_BASE_URL}/${song.id}.m4a` */
  readonly VITE_AUDIO_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
