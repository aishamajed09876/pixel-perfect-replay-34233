import { createFileRoute, Link, ClientOnly } from '@tanstack/react-router';
import { lazy, Suspense, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, Camera, Check, Coins, History, PiggyBank, Star, Target, Trophy } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { contentQuery } from '@/lib/kenzi.queries';
import { DemoNotice, PageIntro, flooUrl } from '@/components/kenzi/common';
import { useKenzi } from '@/components/kenzi/provider';
import { angleNames, angles, isDone, level, riyal, savingsProgress, type Angle } from '@/lib/kenzi';

const PiggyViewer = lazy(() => import('@/game/PiggyViewer'));
export const Route = createFileRoute('/piggy')({
  head: () => ({ meta: [{ title: 'كنزي وتحدياتي — حصّالتي | كنزي' }, { name: 'description', content: 'حصّالة رقمية شخصية من صور حصّالة الطفل، مع إجمالي المدخرات وسجل العمليات والأهداف والتحديات.' }, { property: 'og:title', content: 'كنزي وتحدياتي — حصّالتي | كنزي' }, { property: 'og:description', content: 'حصّالتك الرقمية وسجل مدخراتك وتحدياتك اليومية.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: Piggy,
});
function Piggy() {
  const { child, addDeposit, savePhoto, user, isDemo, profile } = useKenzi();
  const { data: content } = useQuery(contentQuery);
  const [amount, setAmount] = useState(''), [goalId, setGoalId] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [burst, setBurst] = useState(0), [uploading, setUploading] = useState<Angle | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const value = Number(amount);
    if (!(value > 0) || value > 100000) { toast.error('اكتب مبلغًا صحيحًا.'); return; }
    setBusy(true);
    const ok = await addDeposit({ amount: value, goalId: goalId || null, note: note.trim() });
    setBusy(false);
    if (ok) { setAmount(''); setNote(''); setBurst(b => b + 1); toast.success(`أضفت ${riyal(value)} إلى حصّالتك ✨`); }
  }
  async function pick(angle: Angle, file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 12_000_000) { toast.error('اختر صورة أصغر من 12 ميغابايت.'); return; }
    setUploading(angle);
    const ok = await savePhoto(angle, file);
    setUploading(null);
    if (ok) toast.success(`أضفنا صورة ${angleNames[angle]} إلى حصّالتك الرقمية`);
  }
  const challenges = (content ?? []).filter(i => i.kind === 'challenge');
  const badges = (content ?? []).filter(i => i.badge && isDone(i, child.done));
  const photoCount = angles.filter(a => child.photos[a]).length;
  return <main className="page-shell">
    <DemoNotice />
    <PageIntro eyebrow="حصّالتي" title="كنزي وتحدياتي" description="هنا تسجّل ما تضعه في حصّالتك الحقيقية، وتتابع أهدافك وتحدياتك." />
    <div className="stats-grid">
      <div className="stat yellow"><PiggyBank size={24} /><b data-testid="total-saved">{riyal(child.saved)}</b><span>إجمالي مدخراتي</span></div>
      <div className="stat mint"><History size={24} /><b>{child.depositCount}</b><span>مرة أضفت إلى الحصّالة</span></div>
      <div className="stat purple"><Target size={24} /><b>{child.goals.length}</b><span>أهدافي</span></div>
      <div className="stat blue"><Star size={24} /><b>{child.points}</b><span>نقاطي · المستوى {level(child.points)}</span></div>
    </div>
    <div className="dashboard-columns">
      <section className="panel"><h2>حصّالتي الرقمية</h2>
        <div className="model-preview"><ClientOnly fallback={<div className="scene-loading">نجهّز حصّالتك…</div>}><Suspense fallback={<div className="scene-loading">نجهّز حصّالتك…</div>}><PiggyViewer photos={child.photos} burst={burst} /></Suspense></ClientOnly>
          <span className="model-amount"><Coins size={16} />{riyal(child.saved)}</span></div>
        <p className="model-caption">اسحب لتدوير الحصّالة. هذا مجسّم مبدئي تظهر صورك على جوانبه، وليس نسخة مطابقة تمامًا لشكل حصّالتك.</p>
        <h3 className="sub-title"><Camera size={17} />صوّر حصّالتك ({photoCount} من 5)</h3>
        <div className="upload-grid five">{angles.map(a => <label key={a} className="upload-slot">
          {child.photos[a] ? <img src={child.photos[a]} alt={`صورة ${angleNames[a]}`} /> : <Camera size={26} />}
          <b>{angleNames[a]}</b><small>{uploading === a ? 'جارٍ الرفع…' : child.photos[a] ? 'اضغط للتغيير' : 'اضغط للتصوير أو الرفع'}</small>
          <input type="file" accept="image/*" capture="environment" aria-label={`صورة الحصّالة من ${angleNames[a]}`} disabled={uploading !== null} onChange={e => { void pick(a, e.target.files?.[0]); e.target.value = ''; }} />
        </label>)}</div>
        <p className="hint">صوّر الحصّالة فقط، بدون وجوه أو معلومات شخصية. {isDemo ? 'في التجربة الاستكشافية تبقى الصور على جهازك لهذه الزيارة فقط.' : 'صورك محفوظة في حسابك ولا يراها غيرك.'}</p>
      </section>
      <div>
        <form className="panel" onSubmit={submit}><h2>أضف إلى حصّالتي</h2><p>سجّل المبلغ الذي وضعته في حصّالتك الحقيقية.</p>
          <label className="form-field" style={{ marginTop: 16 }}>المبلغ بالريال<input value={amount} inputMode="decimal" onChange={e => setAmount(e.target.value)} placeholder="مثال: 5" /></label>
          <label className="form-field">لأي هدف؟<select value={goalId} onChange={e => setGoalId(e.target.value)}><option value="">مدخرات عامة</option>{child.goals.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
          <label className="form-field">ملاحظة (اختياري)<input value={note} maxLength={80} onChange={e => setNote(e.target.value)} placeholder="مثال: من مصروف الأسبوع" /></label>
          <button className="button" disabled={busy}><Coins size={18} />أضف إلى الحصّالة</button></form>
        <section className="panel" style={{ marginTop: 20 }}><h2>سجل الادخار</h2>
          {child.deposits.length === 0 ? <p>لا توجد عمليات بعد. أضف أول مبلغ!</p> : <ul className="receipt">{child.deposits.slice(0, 12).map(d => <li key={d.id}><span>{new Date(d.createdAt).toLocaleDateString('ar-SA-u-nu-latn', { day: 'numeric', month: 'short' })} · {d.note || child.goals.find(g => g.id === d.goalId)?.name || 'مدخرات عامة'}</span><b>+{riyal(d.amount)}</b></li>)}</ul>}</section>
      </div>
    </div>
    <div className="dashboard-columns" style={{ marginTop: 22 }}>
      <section className="panel"><h2>أهدافي المالية</h2>
        {child.goals.length === 0 ? <p>لم تضف هدفًا بعد.</p> : child.goals.map(g => <div key={g.id} className="mini-goal"><div className="goal-meta"><span>{g.name}</span><b>{riyal(g.saved)} من {riyal(g.target)}</b></div><div className="progress-track"><div className="progress-fill" style={{ width: `${savingsProgress(g.saved, g.target)}%` }} /></div></div>)}
        <Link to="/dreams" className="button secondary small">إلى أمنياتي <ArrowLeft size={16} /></Link></section>
      <section className="panel"><h2>تحدياتي</h2>
        {challenges.length === 0 ? <p>لا توجد تحديات الآن.</p> : <ul className="receipt">{challenges.map(c => <li key={c.id}><span>{c.emoji} {c.title} <small>({c.period === 'daily' ? 'يومي' : 'أسبوعي'})</small></span>{isDone(c, child.done) ? <b><Check size={14} /> أُنجز</b> : <b>{c.reward} نقطة</b>}</li>)}</ul>}
        <Link to="/neighborhood/challenges" className="button secondary small" style={{ marginTop: 14 }}>إلى شارع التحديات <ArrowLeft size={16} /></Link></section>
    </div>
    <div className="dashboard-columns" style={{ marginTop: 22 }}>
      <section className="panel"><h2><Trophy size={20} style={{ display: 'inline' }} /> إنجازاتي ومكافآتي</h2>
        <p>أكملت {child.doneCounts.lesson} فصول، وقرأت {child.doneCounts.book} كتب، وأنجزت {child.doneCounts.challenge} تحديات.</p>
        <div className="chip-row">{badges.length === 0 ? <span className="hint">أكمل فصلًا في مدرستي لتحصل على أول وسام.</span> : badges.map(b => <span key={b.id} className="tag need">{b.emoji} {b.badge}</span>)}</div>
        <Link to="/dreams" className="button secondary small" style={{ marginTop: 14 }}>أوسمتي وشهاداتي <ArrowLeft size={16} /></Link></section>
      <div className="world-floo" style={{ marginTop: 0 }}><img src={flooUrl} alt="" /><p><b>فِلّو يقول:</b> {child.saved === 0 ? 'ضع أول عملة في حصّالتك اليوم، وسجّلها هنا!' : `رائع! في حصّالتك ${riyal(child.saved)}. كل إضافة صغيرة تقرّبك من حلمك.`}</p><Link to="/floo" className="button small">تحدث مع فِلّو</Link></div>
    </div>
    {user && !isDemo && child.linkCode && <section className="panel link-panel"><h2>ربط حسابي بولي أمري</h2>{child.guardianLinked ? <p>حسابك مرتبط بولي أمرك. يستطيع متابعة تقدمك ومدخراتك.</p> : <p>أعطِ هذا الرمز لولي أمرك ليكتبه في مساحته: <b className="link-code" data-testid="link-code">{child.linkCode}</b></p>}</section>}
    {!user && <section className="panel link-panel"><h2>احفظ حصّالتك</h2><p>أنشئ حسابًا لتبقى حصّالتك وصورك ومدخراتك محفوظة حتى بعد الخروج.</p><Link to="/auth" className="button">إنشاء حساب</Link></section>}
    {user && isDemo && profile?.accountType === 'parent' && <section className="panel link-panel"><h2>هذه حصّالة تجريبية</h2><p>حصّالة طفلك الحقيقية تظهر في حسابه، وتتابعها أنت من مساحة ولي الأمر.</p><Link to="/parent" className="button">مساحة ولي الأمر</Link></section>}
  </main>;
}
