import { nativeImage } from 'electron'
import { randomUUID } from 'node:crypto'
import { extname } from 'node:path'
import { cloud } from './cloud/client'

export const MEDIA_BUCKET = 'b2b-media'
const MAX_EDGE = { vitrin: 1600, urun: 900 } as const

/** Downscales the picked photo and stores it in the public media bucket; returns its public URL. */
export async function uploadMedia(folder: keyof typeof MAX_EDGE, file: string): Promise<string> {
  let image = nativeImage.createFromPath(file)
  if (image.isEmpty()) throw new Error('Fotoğraf okunamadı. JPG veya PNG dosyası seçin.')
  const { width, height } = image.getSize()
  const scale = MAX_EDGE[folder] / Math.max(width, height)
  if (scale < 1) image = image.resize({ width: Math.round(width * scale), height: Math.round(height * scale), quality: 'best' })
  const png = extname(file).toLowerCase() === '.png'
  const body = png ? image.toPNG() : image.toJPEG(88)
  const path = `${folder}/${randomUUID()}.${png ? 'png' : 'jpg'}`
  const bucket = cloud().storage.from(MEDIA_BUCKET)
  const { error } = await bucket.upload(path, body, { contentType: png ? 'image/png' : 'image/jpeg', cacheControl: '31536000' })
  if (error) throw new Error(`Fotoğraf yüklenemedi: ${error.message}`)
  return bucket.getPublicUrl(path).data.publicUrl
}
