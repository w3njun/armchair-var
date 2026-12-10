import { createClient } from '@supabase/supabase-js';
import type { VarRuling, VarRulingRequest, VoteType } from '../types/var';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
  {
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  }
);

export const VAR_FRAMES_BUCKET = 'var-frames';

export async function uploadVarFrame(blob: Blob, extension = 'jpg'): Promise<string> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase environment variables are not configured.');
  }

  const randomId =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  const filePath = `frames/${Date.now()}-${randomId}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from(VAR_FRAMES_BUCKET)
    .upload(filePath, blob, {
      contentType: blob.type || 'image/jpeg',
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Storage upload failed: ${uploadError.message}`);
  }

  const { data } = supabase.storage.from(VAR_FRAMES_BUCKET).getPublicUrl(filePath);
  if (!data?.publicUrl) {
    throw new Error('Failed to generate public URL for uploaded VAR frame.');
  }

  return data.publicUrl;
}

export async function requestVarRuling(payload: VarRulingRequest): Promise<VarRuling> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase environment variables are not configured.');
  }

  const { data, error } = await supabase.functions.invoke<VarRuling>('var-ruling', {
    body: payload,
  });

  if (error) {
    throw new Error(error.message || 'Stockley Park Edge Function failed to respond.');
  }

  if (!data || !data.id) {
    throw new Error('Invalid VAR ruling payload returned from Stockley Park.');
  }

  return data;
}

export async function voteVarRuling(
  rulingId: string,
  voteType: VoteType
): Promise<VarRuling | null> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase environment variables are not configured.');
  }

  const { data, error } = await supabase.rpc('vote_var_ruling', {
    ruling_id: rulingId,
    vote_type: voteType,
  });

  if (error) {
    throw new Error(`Vote failed: ${error.message}`);
  }

  if (Array.isArray(data)) {
    return (data[0] as VarRuling) ?? null;
  }

  return (data as VarRuling) ?? null;
}

export async function fetchVarRulings(limit = 40): Promise<VarRuling[]> {
  if (!isSupabaseConfigured) {
    return [];
  }

  const { data, error } = await supabase
    .from('var_rulings')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Failed to fetch rulings: ${error.message}`);
  }

  return (data as VarRuling[]) ?? [];
}
