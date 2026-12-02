import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export const BUCKET = 'cantinho'
const MAX_BYTES = 5 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }

/** Valida e envia uma imagem para <user_id>/<pasta>/<uuid>.ext. Devolve o caminho. */
export async function uploadImage(userId, file, folder = 'geral') {
  if (!TYPES.includes(file.type)) throw new Error('Formato inválido. Use JPG, PNG, WEBP ou GIF.')
  if (file.size > MAX_BYTES) throw new Error('A imagem passa de 5 MB.')
  const path = `${userId}/${folder}/${crypto.randomUUID()}.${EXT[file.type]}`
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type })
  if (error) throw error
  return path
}

export async function removeFiles(paths) {
  const list = (Array.isArray(paths) ? paths : [paths]).filter((p) => p && !p.startsWith('http'))
  if (list.length) await supabase.storage.from(BUCKET).remove(list)
}

const cache = new Map() // caminho -> { url, exp }
export async function signedUrl(path) {
  if (!path) return null
  if (path.startsWith('http')) return path
  const hit = cache.get(path)
  if (hit && hit.exp > Date.now()) return hit.url
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600)
  if (error) return null
  cache.set(path, { url: data.signedUrl, exp: Date.now() + 50 * 60 * 1000 })
  return data.signedUrl
}

export function useSignedUrl(path) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    let alive = true
    setUrl(null)
    signedUrl(path).then((u) => alive && setUrl(u))
    return () => { alive = false }
  }, [path])
  return url
}

export function SignedImg({ path, alt = '', ...rest }) {
  const url = useSignedUrl(path)
  if (!path) return null
  if (!url) return <div className="img-skeleton" {...rest} />
  return <img src={url} alt={alt} loading="lazy" {...rest} />
}
