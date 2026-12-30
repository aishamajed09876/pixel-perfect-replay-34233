import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import type { User } from '@supabase/supabase-js';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { loadKenzi, completeItem, saveGoal, deposit, buyProduct, savePiggyPhoto } from '@/lib/kenzi.functions';
import { canBuy, demoChild, doneKey, gradeItem, type Angle, type ChildState, type ContentItem, type Product } from '@/lib/kenzi';
import { shrinkImage } from '@/lib/image';

const BUCKET = 'piggy-photos';
function useKenziState() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [demo, setDemo] = useState<ChildState>(demoChild);
  const qc = useQueryClient();
  const router = useRouter();
  useEffect(() => {
    let live = true;
    supabase.auth.getSession().then(({ data }) => { if (live) { setUser(data.session?.user ?? null); setReady(true); } });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null); setReady(true);
      if (event !== 'SIGNED_IN' && event !== 'SIGNED_OUT' && event !== 'USER_UPDATED') return;
      void router.invalidate();
      if (event !== 'SIGNED_OUT') void qc.invalidateQueries({ queryKey: ['kenzi'] });
    });
    return () => { live = false; data.subscription.unsubscribe(); };
  }, [qc, router]);

  const load = useServerFn(loadKenzi);
  const query = useQuery({ queryKey: ['kenzi', user?.id], queryFn: () => load(), enabled: !!user, staleTime: 10_000 });
  const saved = user ? query.data?.child ?? null : null;
  const child = saved ?? demo;
  const isDemo = !saved;
  const complete = useServerFn(completeItem), goalFn = useServerFn(saveGoal), depositFn = useServerFn(deposit), buyFn = useServerFn(buyProduct), photoFn = useServerFn(savePiggyPhoto);
  const refresh = () => qc.invalidateQueries({ queryKey: ['kenzi'] });
  async function attempt<T>(message: string, work: () => Promise<T>): Promise<T | null> {
    try { return await work(); } catch (error) { console.error(error); toast.error(message); return null; }
  }
  async function upload(folder: 'goals' | 'piggy', name: string, file: File) {
    if (!user) throw new Error('no user');
    const path = `${user.id}/${folder}/${name}.jpg`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, await shrinkImage(file), { contentType: 'image/jpeg', upsert: true });
    if (error) throw error;
    return path;
  }
  const finishItem = (item: ContentItem, answers: number[]) => attempt('تعذر حفظ النشاط. حاول مرة أخرى.', async () => {
    if (isDemo) {
      const r = gradeItem(item, answers, demo.done);
      if (r.reward) setDemo(c => ({ ...c, points: c.points + r.reward, done: [...c.done, doneKey(item)], doneCounts: { ...c.doneCounts, [item.kind]: c.doneCounts[item.kind] + 1 } }));
      return r;
    }
    const r = await complete({ data: { itemId: item.id, answers } }); await refresh(); return r;
  });
  const addGoal = (input: { name: string; target: number; file: File | null }) => attempt('تعذر حفظ الهدف.', async () => {
    if (isDemo) { setDemo(c => ({ ...c, goals: [...c.goals, { id: crypto.randomUUID(), name: input.name, target: input.target, saved: 0, imageUrl: input.file ? URL.createObjectURL(input.file) : null }] })); return true; }
    const imagePath = input.file ? await upload('goals', crypto.randomUUID(), input.file) : null;
    await goalFn({ data: { name: input.name, target: input.target, imagePath } }); await refresh(); return true;
  });
  const addDeposit = (input: { amount: number; goalId: string | null; note: string }) => attempt('تعذر حفظ المبلغ.', async () => {
    if (isDemo) {
      setDemo(c => ({ ...c, saved: c.saved + input.amount, depositCount: c.depositCount + 1,
        deposits: [{ id: crypto.randomUUID(), amount: input.amount, note: input.note, goalId: input.goalId, createdAt: new Date().toISOString() }, ...c.deposits],
        goals: c.goals.map(g => (g.id === input.goalId ? { ...g, saved: g.saved + input.amount } : g)) }));
      return true;
    }
    await depositFn({ data: input }); await refresh(); return true;
  });
  const buy = (product: Product) => attempt('تعذر إتمام الشراء.', async () => {
    if (isDemo) {
      if (!canBuy(product.price, demo.allowance, demo.purchases)) return false;
      setDemo(c => ({ ...c, purchases: [...c.purchases, { id: crypto.randomUUID(), productId: product.id, price: product.price }] })); return true;
    }
    const r = await buyFn({ data: { productId: product.id } }); await refresh(); return r.ok;
  });
  const savePhoto = (angle: Angle, file: File) => attempt('تعذر رفع الصورة.', async () => {
    if (isDemo) { setDemo(c => ({ ...c, photos: { ...c.photos, [angle]: URL.createObjectURL(file) } })); return true; }
    const path = await upload('piggy', `${angle}-${Date.now()}`, file);
    await photoFn({ data: { angle, path } }); await refresh(); return true;
  });
  async function signOut() {
    await qc.cancelQueries(); qc.clear();
    await supabase.auth.signOut();
    await router.navigate({ to: '/auth', replace: true });
  }
  return { user, ready, child, isDemo, profile: query.data?.profile ?? null, isAdmin: query.data?.isAdmin ?? false, loading: !!user && query.isLoading, error: query.error, finishItem, addGoal, addDeposit, buy, savePhoto, refresh, signOut };
}
type Value = ReturnType<typeof useKenziState>;
const Ctx = createContext<Value | null>(null);
export function KenziProvider({ children }: { children: ReactNode }) { const state = useKenziState(); return <Ctx.Provider value={state}>{children}</Ctx.Provider>; }
export function useKenzi() { const ctx = useContext(Ctx); if (!ctx) throw new Error('KenziProvider missing'); return ctx; }
