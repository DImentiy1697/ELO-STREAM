import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase = url && key ? createClient(url, key) : null;
export const configured = Boolean(supabase);

export type Player = {
  id: string; nickname: string; game_id: string | null; guild_id: string | null;
  elo: number; wins: number; losses: number; created_at: string;
  guild?: { name: string } | null;
};
export type Guild = { id: string; name: string; tag: string | null; elo: number; created_at: string };
export type Match = {
  id: string; player1_id: string; player2_id: string; winner_id: string;
  score1: number; score2: number; elo_change: number; created_at: string;
  p1?: { nickname: string } | null; p2?: { nickname: string } | null;
  winner?: { nickname: string } | null;
};

export function initials(s: string) {
  return s.trim().split(/\s+/).slice(0, 2).map(x => x[0]?.toUpperCase() ?? "").join("") || "A";
}
export function dateLabel(s: string) {
  return new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(s));
}
