export type Lang = "uk" | "en";

export interface BilingualText {
  uk: string;
  en: string;
}

export interface AudioPrayer {
  id: string;
  category: string;
  duration_sec: number;
  title: BilingualText;
  speaker: BilingualText;
  audio_url: { uk: string | null; en: string | null };
  text: BilingualText;
  updated_at: string;
}

export interface DailyReading {
  id: string;
  reading_date: string;
  feast: BilingualText;
  fast_level: "none" | "no_meat" | "strict";
  epistle_ref: BilingualText;
  gospel_ref: BilingualText;
  reflection: BilingualText;
  audio_reflection_url: string | null;
}

export interface ParishEvent {
  id: string;
  title: BilingualText;
  description: BilingualText;
  start_time: string;
  end_time: string | null;
  category: string;
  liturgical_language: string;
  location: string;
  is_feast: boolean;
}

export interface NewsPost {
  id: string;
  title: BilingualText;
  body: BilingualText;
  category: string;
  pinned: boolean;
  pdf_url: string | null;
  author_name: string;
  created_at: string;
}

export interface LivestreamArchiveItem {
  id: string;
  title: BilingualText;
  youtube_url: string;
  youtube_embed_id: string | null;
  recorded_at: string;
}

export interface LivestreamState {
  is_live: boolean;
  youtube_url: string;
  youtube_embed_id: string | null;
  channel_url: string;
  title: BilingualText;
  updated_at: string;
  archive: LivestreamArchiveItem[];
}

export interface ParishInfo {
  name: BilingualText;
  eparchy: BilingualText;
  address: string;
  phone: string;
  email: string;
  website: string;
  office_hours: BilingualText;
  donation_url: string;
  sacraments: { title: BilingualText; details: BilingualText }[];
}

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  full_name: string;
  role: "admin" | "priest" | "member";
}

export interface NotificationLog {
  id: string;
  title: BilingualText;
  body: BilingualText;
  target_topic: string;
  sent_by: string;
  recipient_count: number;
  created_at: string;
}

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

export function apiUrl(path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${API_BASE}${path}`;
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers || {});
  headers.set("X-Requested-With", "XMLHttpRequest");

  const res = await fetch(apiUrl(path), {
    ...init,
    headers,
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      if (data?.detail) detail = typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail);
    } catch {
      // ignore parse errors
    }
    throw new Error(detail);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}
