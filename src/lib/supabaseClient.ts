import { createClient, type Session, type SupabaseClient, type User } from '@supabase/supabase-js';
import type { ChatMessage, LeaderboardEntry, PlayerProfile, WeaponId } from '../types/game';

export interface CloudSavePayload {
  userId: string;
  playerName: string;
  profileData: Partial<PlayerProfile>;
  chatHistory: ChatMessage[];
  updatedAt: string;
}

const SUPABASE_URL = String(import.meta.env.VITE_SUPABASE_URL || '').trim();
const SUPABASE_ANON_KEY = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false, // Safer inside Itch.io iframe
      },
    });
  }
  return cachedClient;
}

export async function getCurrentCloudUser(): Promise<User | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data, error } = await client.auth.getSession();
  if (error) return null;
  return data.session?.user ?? null;
}

export function onCloudAuthChange(cb: (user: User | null, session: Session | null) => void): () => void {
  const client = getSupabaseClient();
  if (!client) return () => {};
  const { data } = client.auth.onAuthStateChange((_event, session) => {
    cb(session?.user ?? null, session);
  });
  return () => data.subscription.unsubscribe();
}

export async function signInCloudWithPassword(
  email: string,
  password: string
): Promise<{ user: User | null; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { user: null, error: 'Supabase غير مُعد في ملف البيئة (.env).' };
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) return { user: null, error: error.message };
  return { user: data.user ?? null };
}

export async function signUpCloudWithPassword(
  email: string,
  password: string
): Promise<{ user: User | null; needsConfirm?: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { user: null, error: 'Supabase غير مُعد في ملف البيئة (.env).' };
  const { data, error } = await client.auth.signUp({
    email: email.trim(),
    password,
  });
  if (error) return { user: null, error: error.message };
  return {
    user: data.user ?? null,
    needsConfirm: Boolean(data.user && !data.session),
  };
}

export async function signInCloudAnonymously(): Promise<{ user: User | null; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { user: null, error: 'Supabase غير مُعد في ملف البيئة (.env).' };
  const { data, error } = await client.auth.signInAnonymously();
  if (error) return { user: null, error: error.message };
  return { user: data.user ?? null };
}

export async function signOutCloud(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  await client.auth.signOut().catch(() => undefined);
}

export async function loadCloudGameSave(): Promise<{ save: CloudSavePayload | null; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { save: null, error: 'Supabase غير مُعد.' };
  const { data: sessionData } = await client.auth.getSession();
  const user = sessionData.session?.user;
  if (!user) return { save: null, error: 'يرجى تسجيل الدخول السحابي أولاً.' };

  const { data, error } = await client
    .from('game_saves')
    .select('user_id, player_name, profile_data, chat_history, updated_at')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) return { save: null, error: error.message };
  if (!data) return { save: null };

  return {
    save: {
      userId: String(data.user_id),
      playerName: String(data.player_name || 'بطل'),
      profileData: (data.profile_data || {}) as Partial<PlayerProfile>,
      chatHistory: Array.isArray(data.chat_history)
        ? (data.chat_history as ChatMessage[]).slice(-150)
        : [],
      updatedAt: String(data.updated_at || new Date().toISOString()),
    },
  };
}

export async function saveCloudGameSave(
  profile: PlayerProfile,
  chatHistory: ChatMessage[]
): Promise<{ ok: boolean; updatedAt?: string; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'Supabase غير مُعد.' };
  const { data: sessionData } = await client.auth.getSession();
  const user = sessionData.session?.user;
  if (!user) return { ok: false, error: 'يرجى تسجيل الدخول السحابي أولاً.' };

  const safeName = String(profile.avatar?.name || 'بطل').trim().slice(0, 24) || 'بطل';
  const trimmedChat = Array.isArray(chatHistory) ? chatHistory.slice(-150) : [];
  const updatedAt = new Date().toISOString();

  const { error } = await client.from('game_saves').upsert(
    {
      user_id: user.id,
      player_name: safeName,
      profile_data: profile,
      chat_history: trimmedChat,
      updated_at: updatedAt,
    },
    { onConflict: 'user_id' }
  );

  if (error) return { ok: false, error: error.message };
  return { ok: true, updatedAt };
}

export async function fetchCloudLeaderboard(): Promise<LeaderboardEntry[]> {
  const client = getSupabaseClient();
  if (!client) return [];
  const { data, error } = await client
    .from('leaderboard')
    .select('user_id, name, rating, wins, weapon_id, rank_title')
    .order('rating', { ascending: false })
    .limit(30);

  if (error || !Array.isArray(data)) return [];
  return data.map((row) => ({
    id: String(row.user_id),
    name: String(row.name || 'مقاتل'),
    rating: Number(row.rating) || 1000,
    wins: Number(row.wins) || 0,
    weaponId: (row.weapon_id || 'vanguard_sword') as WeaponId,
    rankTitle: String(row.rank_title || 'البرونزي'),
    isLiveUser: true,
  }));
}

export async function upsertCloudLeaderboard(entry: {
  name: string;
  rating: number;
  wins: number;
  weaponId: WeaponId;
  rankTitle?: string;
}): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;
  const { data: sessionData } = await client.auth.getSession();
  const user = sessionData.session?.user;
  if (!user) return false;

  const cleanName = String(entry.name || 'مقاتل').trim().slice(0, 24) || 'مقاتل';
  const safeRating = Math.max(800, Math.min(4000, Math.round(Number(entry.rating) || 1000)));
  const safeWins = Math.max(0, Math.min(100000, Math.round(Number(entry.wins) || 0)));

  const { error } = await client.from('leaderboard').upsert(
    {
      user_id: user.id,
      name: cleanName,
      rating: safeRating,
      wins: safeWins,
      weapon_id: entry.weaponId,
      rank_title: String(entry.rankTitle || 'البرونزي').slice(0, 22),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );

  return !error;
}
