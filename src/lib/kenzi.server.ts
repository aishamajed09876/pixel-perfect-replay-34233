import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { itemSchema, periodKey, todayKey, type Angle, type ChildState, type ContentItem } from './kenzi';

export const BUCKET = 'piggy-photos';
type ChildRow = { id: string; name: string; avatar: string; link_code: string; guardian_id: string | null; daily_allowance: number; ai_enabled: boolean; user_id: string | null };
const CHILD_COLS = 'id,name,avatar,link_code,guardian_id,daily_allowance,ai_enabled,user_id';

export function parseItems(rows: unknown[]): ContentItem[] {
  return rows.flatMap(r => { const p = itemSchema.safeParse(r); return p.success ? [p.data] : []; });
}
export async function childOfUser(userId: string): Promise<ChildRow | null> {
  const { data, error } = await supabaseAdmin.from('children').select(CHILD_COLS).eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data;
}
export async function requireChild(userId: string): Promise<ChildRow> {
  const child = await childOfUser(userId);
  if (!child) throw new Error('هذا الإجراء متاح لحساب الطفل فقط.');
  return child;
}
export async function requireGuardianChild(userId: string, childId: string): Promise<ChildRow> {
  const { data, error } = await supabaseAdmin.from('children').select(CHILD_COLS).eq('id', childId).eq('guardian_id', userId).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('غير مسموح.');
  return data;
}
type Totals = { points: number; saved: number; deposits: number; goals: Record<string, number>; done: Record<string, number> };
export async function childTotals(childId: string): Promise<Totals> {
  const { data, error } = await supabaseAdmin.rpc('kenzi_child_totals', { p_child: childId });
  if (error) throw error;
  const t = (data ?? {}) as Partial<Totals>;
  return { points: Number(t.points ?? 0), saved: Number(t.saved ?? 0), deposits: Number(t.deposits ?? 0), goals: t.goals ?? {}, done: t.done ?? {} };
}
async function signedUrls(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const { data } = await supabaseAdmin.storage.from(BUCKET).createSignedUrls(paths, 3600);
  const out: Record<string, string> = {};
  for (const d of data ?? []) if (d.path && d.signedUrl) out[d.path] = d.signedUrl;
  return out;
}
export async function loadGoals(childId: string, totals: Totals) {
  const { data, error } = await supabaseAdmin.from('savings_goals').select('id,name,target,image_path').eq('child_id', childId).order('created_at').limit(50);
  if (error) throw error;
  const urls = await signedUrls((data ?? []).flatMap(g => (g.image_path ? [g.image_path] : [])));
  return (data ?? []).map(g => ({ id: g.id, name: g.name, target: Number(g.target), saved: Number(totals.goals[g.id] ?? 0), imageUrl: g.image_path ? urls[g.image_path] ?? null : null }));
}
export async function buildChildState(child: ChildRow): Promise<ChildState> {
  const keys = ['', periodKey('daily'), periodKey('weekly')];
  const [totals, progress, deposits, purchases, photos] = await Promise.all([
    childTotals(child.id),
    supabaseAdmin.from('content_progress').select('item_id,period_key').eq('child_id', child.id).in('period_key', keys).limit(500),
    supabaseAdmin.from('piggy_deposits').select('id,amount,note,goal_id,created_at').eq('child_id', child.id).order('created_at', { ascending: false }).limit(50),
    supabaseAdmin.from('market_purchases').select('id,product_id,price').eq('child_id', child.id).eq('day', todayKey()).order('created_at').limit(200),
    supabaseAdmin.from('piggy_photos').select('angle,storage_path').eq('child_id', child.id),
  ]);
  const failed = progress.error ?? deposits.error ?? purchases.error ?? photos.error;
  if (failed) throw failed;
  const [goals, urls] = await Promise.all([loadGoals(child.id, totals), signedUrls((photos.data ?? []).map(p => p.storage_path))]);
  const photoMap: Partial<Record<Angle, string>> = {};
  for (const p of photos.data ?? []) { const u = urls[p.storage_path]; if (u) photoMap[p.angle as Angle] = u; }
  return {
    id: child.id, name: child.name, avatar: child.avatar, linkCode: child.link_code, guardianLinked: !!child.guardian_id,
    allowance: child.daily_allowance, aiEnabled: child.ai_enabled, points: totals.points,
    done: (progress.data ?? []).map(p => `${p.item_id}@${p.period_key}`),
    doneCounts: { lesson: Number(totals.done['lesson'] ?? 0), book: Number(totals.done['book'] ?? 0), challenge: Number(totals.done['challenge'] ?? 0) },
    saved: totals.saved, depositCount: totals.deposits, goals,
    deposits: (deposits.data ?? []).map(d => ({ id: d.id, amount: Number(d.amount), note: d.note, goalId: d.goal_id, createdAt: d.created_at })),
    purchases: (purchases.data ?? []).map(p => ({ id: p.id, productId: p.product_id, price: p.price })),
    photos: photoMap,
  };
}
/** The sign-in email behind a username, or the email itself. Never returned to the browser. */
export async function emailFor(identifier: string): Promise<string | null> {
  const value = identifier.trim().toLowerCase();
  if (value.includes('@')) return value;
  const { data } = await supabaseAdmin.from('profiles').select('id').eq('username', value).maybeSingle();
  if (!data) return null;
  const { data: found } = await supabaseAdmin.auth.admin.getUserById(data.id);
  return found.user?.email ?? null;
}
export async function authApi(path: string, body: unknown) {
  const res = await fetch(`${process.env['SUPABASE_URL']}/auth/v1/${path}`, {
    method: 'POST', headers: { apikey: process.env['SUPABASE_PUBLISHABLE_KEY'] ?? '', 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, json };
}
