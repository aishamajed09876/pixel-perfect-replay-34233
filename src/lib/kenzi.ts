import { z } from 'zod';

/* ---------- Worlds ---------- */
export const worlds = [
  { id: 'school', to: '/school', name: 'مدرستي', sub: 'مدرسة المال', description: 'فصول قصيرة ممتعة تتعلّم فيها كيف تحافظ على مالك وتدّخره وتتسوق بذكاء.', color: 'peach' },
  { id: 'neighborhood', to: '/neighborhood', name: 'حيّي', sub: 'المدينة التفاعلية', description: 'تجوّل في الحي: تسوّق بمصروفك الافتراضي، اقرأ في المكتبة، واكبر مع حديقتك.', color: 'mint' },
  { id: 'dreams', to: '/dreams', name: 'عالمي الصغير', sub: 'أحلامي وأهدافي', description: 'اكتب أمنياتك، أضف صورتها وسعرها، وتابع كم بقي لتحقيقها.', color: 'purple' },
  { id: 'piggy', to: '/piggy', name: 'كنزي وتحدياتي', sub: 'حصّالتي', description: 'حصّالتك الرقمية، سجل مدخراتك الحقيقية، وتحدياتك اليومية مع فِلّو.', color: 'yellow' },
] as const;

/* ---------- Learning content ---------- */
export const questionSchema = z.object({
  q: z.string().trim().min(1).max(300),
  options: z.array(z.string().trim().min(1).max(120)).min(2).max(4),
  answer: z.number().int().min(0).max(3),
  explanation: z.string().trim().max(300),
});
export const itemSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{2,40}$/),
  kind: z.enum(['lesson', 'book', 'challenge']),
  title: z.string().trim().min(1).max(80),
  emoji: z.string().trim().min(1).max(8),
  summary: z.string().trim().max(200),
  topic: z.string().trim().max(40),
  slides: z.array(z.string().trim().min(1).max(400)).max(8),
  questions: z.array(questionSchema).min(1).max(5),
  reward: z.number().int().min(0).max(500),
  badge: z.string().trim().max(40).nullable(),
  period: z.enum(['daily', 'weekly']).nullable(),
  sort: z.number().int().min(0).max(999),
  published: z.boolean(),
});
export type Question = z.infer<typeof questionSchema>;
export type ContentItem = z.infer<typeof itemSchema>;
export const bookTopics = ['المال', 'الادخار', 'التسوق', 'العطاء'] as const;

/** Saudi time: the day and the week (starting Sunday) a challenge belongs to. */
export function periodKey(period: ContentItem['period'], now: Date = new Date()): string {
  if (!period) return '';
  const local = new Date(now.getTime() + 3 * 3600_000);
  if (period === 'weekly') local.setUTCDate(local.getUTCDate() - local.getUTCDay());
  return (period === 'weekly' ? 'w' : '') + local.toISOString().slice(0, 10);
}
export function todayKey(now: Date = new Date()) { return periodKey('daily', now); }
export function doneKey(item: Pick<ContentItem, 'id' | 'period'>, now: Date = new Date()) { return `${item.id}@${periodKey(item.period, now)}`; }
export function isDone(item: Pick<ContentItem, 'id' | 'period'>, done: readonly string[], now: Date = new Date()) { return done.includes(doneKey(item, now)); }
/** All answers must be right; points are given once per item, or once per day/week for challenges. */
export function gradeItem(item: Pick<ContentItem, 'id' | 'period' | 'questions' | 'reward'>, answers: readonly number[], done: readonly string[], now: Date = new Date()) {
  const correct = item.questions.length > 0 && answers.length === item.questions.length && item.questions.every((q, i) => q.answer === answers[i]);
  return { correct, reward: correct && !isDone(item, done, now) ? item.reward : 0 };
}
export function level(points: number) { return Math.floor(points / 100) + 1; }

/* ---------- Real savings ---------- */
export type Goal = { id: string; name: string; target: number; saved: number; imageUrl: string | null };
export type Deposit = { id: string; amount: number; note: string; goalId: string | null; createdAt: string };
export function savingsProgress(saved: number, target: number) { return target > 0 ? Math.min(100, Math.max(0, Math.round((saved / target) * 100))) : 0; }
export function remainingToGoal(saved: number, target: number) { return Math.max(0, target - saved); }

/* ---------- Small market: play money only, never mixed with real savings ---------- */
export const products = [
  { id: 'water', name: 'ماء', emoji: '💧', price: 2, kind: 'need' },
  { id: 'sandwich', name: 'شطيرة', emoji: '🥪', price: 5, kind: 'need' },
  { id: 'apple', name: 'تفاحة', emoji: '🍎', price: 2, kind: 'need' },
  { id: 'milk', name: 'حليب', emoji: '🥛', price: 3, kind: 'need' },
  { id: 'notebook', name: 'دفتر', emoji: '📒', price: 4, kind: 'need' },
  { id: 'pencil', name: 'قلم رصاص', emoji: '✏️', price: 2, kind: 'need' },
  { id: 'candy', name: 'حلوى', emoji: '🍬', price: 3, kind: 'want' },
  { id: 'icecream', name: 'آيس كريم', emoji: '🍦', price: 5, kind: 'want' },
  { id: 'balloon', name: 'بالون', emoji: '🎈', price: 2, kind: 'want' },
  { id: 'stickers', name: 'ملصقات', emoji: '🌟', price: 4, kind: 'want' },
  { id: 'toy', name: 'لعبة صغيرة', emoji: '🧸', price: 12, kind: 'want' },
  { id: 'ball', name: 'كرة', emoji: '⚽', price: 15, kind: 'want' },
] as const;
export type Product = typeof products[number];
export type Purchase = { id: string; productId: string; price: number };
export const DEFAULT_ALLOWANCE = 20;
export function marketSpent(purchases: readonly Purchase[]) { return purchases.reduce((a, p) => a + p.price, 0); }
export function marketRemaining(allowance: number, purchases: readonly Purchase[]) { return Math.max(0, allowance - marketSpent(purchases)); }
export function canBuy(price: number, allowance: number, purchases: readonly Purchase[]) { return price <= marketRemaining(allowance, purchases); }
export function spentByKind(purchases: readonly Purchase[]) {
  let need = 0, want = 0;
  for (const p of purchases) { if (products.find(x => x.id === p.productId)?.kind === 'need') need += p.price; else want += p.price; }
  return { need, want };
}

/* ---------- Garden grows with points ---------- */
export const gardenItems = [
  { id: 'tree', name: 'شجرة الظل', emoji: '🌳', points: 0, x: 14, y: 30 },
  { id: 'flowers', name: 'حوض الزهور', emoji: '🌷', points: 50, x: 36, y: 62 },
  { id: 'bench', name: 'مقعد الاستراحة', emoji: '🪑', points: 100, x: 60, y: 66 },
  { id: 'tree2', name: 'شجرة التفاح', emoji: '🍎', points: 150, x: 82, y: 28 },
  { id: 'fountain', name: 'النافورة', emoji: '⛲', points: 200, x: 50, y: 36 },
  { id: 'slide', name: 'ملعب الزحليقة', emoji: '🛝', points: 300, x: 24, y: 70 },
  { id: 'birds', name: 'بيت العصافير', emoji: '🐦', points: 400, x: 70, y: 22 },
  { id: 'rainbow', name: 'قوس قزح', emoji: '🌈', points: 500, x: 40, y: 12 },
] as const;
export function gardenUnlocked(points: number) { return gardenItems.filter(g => points >= g.points); }
export function nextGardenItem(points: number) { return gardenItems.find(g => points < g.points) ?? null; }

/* ---------- Child state ---------- */
export const angles = ['front', 'back', 'right', 'left', 'top'] as const;
export type Angle = typeof angles[number];
export const angleNames: Record<Angle, string> = { front: 'الأمام', back: 'الخلف', right: 'الجانب الأيمن', left: 'الجانب الأيسر', top: 'الأعلى (اختياري)' };
export const avatars = ['🧑‍🚀', '🦸', '🧑‍🎨', '🧑‍🔬', '🦊', '🐼', '🦁', '🐬'] as const;
export type ChildState = {
  id: string; name: string; avatar: string; linkCode: string | null; guardianLinked: boolean;
  allowance: number; aiEnabled: boolean; points: number; done: string[]; doneCounts: { lesson: number; book: number; challenge: number };
  saved: number; depositCount: number; goals: Goal[]; deposits: Deposit[]; purchases: Purchase[]; photos: Partial<Record<Angle, string>>;
};
export const demoChild: ChildState = {
  id: 'demo', name: 'نورا', avatar: '🧑‍🚀', linkCode: null, guardianLinked: false, allowance: DEFAULT_ALLOWANCE, aiEnabled: false,
  points: 0, done: [], doneCounts: { lesson: 0, book: 0, challenge: 0 }, saved: 60, depositCount: 1,
  goals: [{ id: 'demo-bike', name: 'دراجتي الجديدة', target: 100, saved: 60, imageUrl: null }],
  deposits: [{ id: 'demo-d1', amount: 60, note: 'مدخرات الشهر الماضي', goalId: 'demo-bike', createdAt: '2026-12-01T09:00:00.000Z' }],
  purchases: [], photos: {},
};

/* ---------- Accounts ---------- */
export const USERNAME_RE = /^[a-z0-9_\u0621-\u064A]{3,20}$/;
export function normalizeUsername(v: string) { return v.trim().toLowerCase(); }
export const supportKinds = { problem: 'مشكلة أو ملاحظة', suggestion: 'اقتراح', help: 'طلب مساعدة' } as const;
export const supportStatuses = { new: 'جديدة', in_progress: 'قيد المتابعة', resolved: 'تم الحل' } as const;
export type SupportKind = keyof typeof supportKinds;
export type SupportStatus = keyof typeof supportStatuses;
export function riyal(n: number) { return `${Number.isInteger(n) ? n : n.toFixed(2)} ريال`; }
