import { supabase } from './supabaseClient'

export async function uploadFoto(file, userId, folder) {
  const ext = file.name.split('.').pop()
  const path = `${userId}/${folder}/${Date.now()}.${ext}`

  const { error } = await supabase.storage.from('bukti').upload(path, file)
  if (error) throw error

  const { data } = supabase.storage.from('bukti').getPublicUrl(path)
  return data.publicUrl
}
