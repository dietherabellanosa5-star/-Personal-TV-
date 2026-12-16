import { supabase } from './supabase'

export function cloudErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object') {
    const value = error as { message?: unknown; details?: unknown; hint?: unknown; code?: unknown }
    const message = typeof value.message === 'string' ? value.message : ''
    const details = typeof value.details === 'string' ? value.details : ''
    const hint = typeof value.hint === 'string' ? value.hint : ''
    const code = typeof value.code === 'string' ? value.code : ''
    const combined = [message, details, hint].filter(Boolean).join(' — ')
    if (combined) return code ? combined + ' (code ' + code + ')' : combined
  }
  if (error instanceof Error && error.message) return error.message
  return fallback
}

export type CloudProject = {
  id: string; title: string; prompt: string; format: string; duration: string;
  createdAt: number; status: 'Draft' | 'Queued'
}
export type CloudMedia = {
  id: string; name: string; type: string; size: number; createdAt: number;
  deletedAt: number | null; storagePath: string
}
export type BrandKit = {
  name: string; tagline: string; bio: string; voice: string; primary: string;
  accent: string; visualDirection: string
}
export type SocialDraft = { id: string; platform: string; caption: string; status: 'Draft'; createdAt: number }

function client() {
  if (!supabase) throw new Error('Cloud storage is not configured. Add the Supabase environment variables first.')
  return supabase
}

export async function loadProjects(): Promise<CloudProject[]> {
  const { data, error } = await client().from('projects').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return (data || []).map((row: any) => ({
    id: row.id, title: row.title, prompt: row.prompt, format: row.format, duration: row.duration,
    createdAt: new Date(row.created_at).getTime(), status: row.status
  }))
}
export async function saveProject(project: CloudProject): Promise<void> {
  const { data: auth, error: authError } = await client().auth.getUser()
  if (authError) throw authError
  if (!auth.user) throw new Error('Your session has expired. Sign in again, then retry saving.')
  const { error } = await client().from('projects').upsert({
    id: project.id, user_id: auth.user.id, title: project.title, prompt: project.prompt,
    format: project.format, duration: project.duration, status: project.status,
    created_at: new Date(project.createdAt).toISOString()
  })
  if (error) throw error
}
export async function listCloudMedia(): Promise<CloudMedia[]> {
  const { data, error } = await client().from('media_files').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return (data || []).map((row: any) => ({
    id: row.id, name: row.name, type: row.mime_type, size: row.size_bytes,
    createdAt: new Date(row.created_at).getTime(),
    deletedAt: row.deleted_at ? new Date(row.deleted_at).getTime() : null,
    storagePath: row.storage_path
  }))
}
export async function uploadCloudMedia(file: File): Promise<CloudMedia> {
  const db = client()
  const { data: auth, error: authError } = await db.auth.getUser()
  if (authError) throw authError
  if (!auth.user) throw new Error('Your session has expired. Sign in again before uploading.')
  const id = crypto.randomUUID()
  const storagePath = auth.user.id + '/' + id + '-' + file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const upload = await db.storage.from('xtension-files').upload(storagePath, file, {
    contentType: file.type || 'application/octet-stream', upsert: false
  })
  if (upload.error) throw upload.error
  const { data, error } = await db.from('media_files').insert({
    id, user_id: auth.user.id, name: file.name, mime_type: file.type || 'application/octet-stream',
    size_bytes: file.size, storage_path: storagePath
  }).select().single()
  if (error) {
    await db.storage.from('xtension-files').remove([storagePath])
    throw error
  }
  return {
    id: data.id, name: data.name, type: data.mime_type, size: data.size_bytes,
    createdAt: new Date(data.created_at).getTime(), deletedAt: null, storagePath: data.storage_path
  }
}
export async function downloadCloudMedia(storagePath: string): Promise<Blob> {
  const { data, error } = await client().storage.from('xtension-files').download(storagePath)
  if (error) throw error
  return data
}
export async function setCloudMediaDeleted(item: CloudMedia, deleted: boolean): Promise<void> {
  const { error } = await client().from('media_files').update({
    deleted_at: deleted ? new Date().toISOString() : null
  }).eq('id', item.id)
  if (error) throw error
}
export async function permanentlyDeleteCloudMedia(item: CloudMedia): Promise<void> {
  const db = client()
  const removed = await db.storage.from('xtension-files').remove([item.storagePath])
  if (removed.error) throw removed.error
  const { error } = await db.from('media_files').delete().eq('id', item.id)
  if (error) throw error
}
export async function loadSocialWorkspace(): Promise<{ brand: BrandKit | null; drafts: SocialDraft[] }> {
  const { data, error } = await client().from('social_workspaces').select('brand,drafts').maybeSingle()
  if (error) throw error
  return { brand: (data?.brand as BrandKit) || null, drafts: (data?.drafts as SocialDraft[]) || [] }
}
export async function saveSocialWorkspace(brand: BrandKit, drafts: SocialDraft[]): Promise<void> {
  const { data: auth, error: authError } = await client().auth.getUser()
  if (authError) throw authError
  if (!auth.user) throw new Error('Your session has expired. Sign in again, then retry saving Social Studio.')
  const { error } = await client().from('social_workspaces').upsert({
    user_id: auth.user.id, brand, drafts, updated_at: new Date().toISOString()
  })
  if (error) throw error
}
