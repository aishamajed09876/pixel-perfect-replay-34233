import { createFileRoute, Link } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Award, ImagePlus, Plus, ScrollText, Target } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { contentQuery } from '@/lib/kenzi.queries';
import { DemoNotice, PageIntro, PointsBar, worldImages } from '@/components/kenzi/common';
import { useKenzi } from '@/components/kenzi/provider';
import { isDone, remainingToGoal, riyal, savingsProgress, type Goal } from '@/lib/kenzi';

export const Route = createFileRoute('/dreams')({
  head: () => ({ meta: [{ title: 'عالمي الصغير — أحلامي وأهدافي | كنزي' }, { name: 'description', content: 'قائمة أمنيات الطفل: صورة الهدف وسعره وما ادّخره وما بقي له، مع أوسمة وشهادات رقمية.' }, { property: 'og:title', content: 'عالمي الصغير — أحلامي وأهدافي | كنزي' }, { property: 'og:description', content: 'اكتب أمنياتك وتابع تقدّم ادخارك نحوها.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: Dreams,
});
function GoalCard({ goal }: { goal: Goal }) {
  const { addDeposit } = useKenzi();
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const pct = savingsProgress(goal.saved, goal.target), left = remainingToGoal(goal.saved, goal.target);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const value = Number(amount);
    if (!(value > 0) || value > 100000) { toast.error('اكتب مبلغًا صحيحًا.'); return; }
    setBusy(true);
    const ok = await addDeposit({ amount: value, goalId: goal.id, note: '' });
    setBusy(false);
    if (ok) { setAmount(''); toast.success(`أضفت ${riyal(value)} إلى «${goal.name}»`); }
  }
  return <article className="panel wish-card">
    <div className="wish-image">{goal.imageUrl ? <img src={goal.imageUrl} alt={goal.name} loading="lazy" /> : <Target size={44} />}</div>
    <div className="wish-body"><h3>{goal.name}</h3>
      <div className="wish-ring" style={{ background: `conic-gradient(var(--primary) ${pct * 3.6}deg, var(--muted) 0)` }} role="img" aria-label={`اكتمل ${pct}%`}><span>{pct}%</span></div>
      <dl className="wish-facts"><div><dt>السعر</dt><dd>{riyal(goal.target)}</dd></div><div><dt>ادّخرت</dt><dd>{riyal(goal.saved)}</dd></div><div><dt>المتبقي</dt><dd>{riyal(left)}</dd></div></dl>
      <div className="progress-track"><div className="progress-fill" style={{ width: `${pct}%` }} /></div>
      {left === 0 ? <p className="badge-line"><Award size={18} /> مبروك! حققت هدفك 🎉</p>
        : <form className="inline-form" onSubmit={submit}><label className="sr-only" htmlFor={`add-${goal.id}`}>مبلغ ادّخرته لهدف {goal.name}</label><input id={`add-${goal.id}`} inputMode="decimal" placeholder="مبلغ ادّخرته" value={amount} onChange={e => setAmount(e.target.value)} /><button className="button small" disabled={busy}><Plus size={16} />أضف</button></form>}
    </div>
  </article>;
}
function Dreams() {
  const { child, addGoal } = useKenzi();
  const { data: content } = useQuery(contentQuery);
  const [name, setName] = useState(''), [target, setTarget] = useState(''), [file, setFile] = useState<File | null>(null), [busy, setBusy] = useState(false), [fileKey, setFileKey] = useState(0);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const price = Number(target);
    if (!name.trim() || !(price > 0) || price > 1000000) { toast.error('اكتب اسم الأمنية وسعرها.'); return; }
    setBusy(true);
    const ok = await addGoal({ name: name.trim(), target: price, file });
    setBusy(false);
    if (ok) { setName(''); setTarget(''); setFile(null); setFileKey(k => k + 1); toast.success('أضفنا أمنيتك إلى القائمة!'); }
  }
  const badges = (content ?? []).filter(i => i.badge);
  const reached = child.goals.filter(g => g.saved >= g.target);
  return <main className="page-shell">
    <DemoNotice />
    <div className="world-hero purple"><img src={worldImages.dreams} alt="عالم الأحلام في كنزي" width={1472} height={1104} fetchPriority="high" />
      <PageIntro eyebrow="أحلامي وأهدافي" title="عالمي الصغير" description="اكتب ما تتمنى شراءه، أضف صورته وسعره، وسجّل ما تدّخره حتى تصل." /></div>
    <PointsBar />
    <h2 className="section-title"><Target size={20} />قائمة أمنياتي</h2>
    <div className="goals-grid">{child.goals.map(g => <GoalCard key={g.id} goal={g} />)}
      <form className="panel wish-form" onSubmit={submit}><h3><Plus size={18} />أمنية جديدة</h3>
        <label className="form-field">ماذا تريد أن تشتري؟<input value={name} maxLength={80} onChange={e => setName(e.target.value)} placeholder="مثال: كرة قدم" /></label>
        <label className="form-field">كم سعرها بالريال؟<input value={target} inputMode="decimal" onChange={e => setTarget(e.target.value)} placeholder="مثال: 45" /></label>
        <label className="form-field file-field"><span><ImagePlus size={16} /> صورة الأمنية (اختياري)</span><input key={fileKey} type="file" accept="image/*" onChange={e => setFile(e.target.files?.[0] ?? null)} /></label>
        <button className="button" disabled={busy}>أضف إلى أمنياتي</button></form></div>
    <h2 className="section-title"><Award size={20} />أوسمتي</h2>
    <div className="badge-grid">{badges.map(b => { const earned = isDone(b, child.done); return <div key={b.id} className={`badge-card${earned ? '' : ' locked'}`}><div className="badge-seal"><span>{b.emoji}</span></div><h3>{b.badge}</h3><p>{earned ? 'حصلت عليه!' : `أكمل فصل «${b.title}»`}</p>{!earned && <Link to="/school">إلى مدرستي</Link>}</div>; })}</div>
    <h2 className="section-title"><ScrollText size={20} />شهاداتي</h2>
    {reached.length === 0 ? <div className="panel center-panel"><p>عندما تكمل ادخار هدف من أهدافك، تظهر شهادتك هنا.</p></div>
      : <div className="goals-grid">{reached.map(g => <div key={g.id} className="certificate"><small>شهادة بطل الادخار</small><b>{child.name}</b><p>ادّخر {riyal(g.target)} وحقق هدفه</p><h3>«{g.name}»</h3><span>✦ كنزي ✦</span></div>)}</div>}
  </main>;
}
