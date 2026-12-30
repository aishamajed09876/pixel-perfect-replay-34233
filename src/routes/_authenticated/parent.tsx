import { createFileRoute, Link } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { BookOpen, Link2, MessageSquare, PiggyBank, Star, Target } from 'lucide-react';
import { clearFloo, linkChild, loadParent, sendSupport, updateChildSettings } from '@/lib/kenzi.functions';
import { riyal, savingsProgress, supportKinds, supportStatuses, type SupportKind, type SupportStatus } from '@/lib/kenzi';
import { PageIntro } from '@/components/kenzi/common';
import { useKenzi } from '@/components/kenzi/provider';
import { Switch } from '@/components/ui/switch';

export const Route = createFileRoute('/_authenticated/parent')({
  head: () => ({ meta: [{ title: 'مساحة ولي الأمر | كنزي' }, { name: 'description', content: 'تابع مدخرات طفلك وأهدافه وتقدّمه، وحدّد مصروفه الافتراضي، وراسل إدارة كنزي.' }, { property: 'og:title', content: 'مساحة ولي الأمر | كنزي' }, { property: 'og:description', content: 'تابع رحلة طفلك المالية في كنزي.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: ParentSpace,
});
type ParentData = Awaited<ReturnType<typeof loadParent>>;
function ChildPanel({ kid, onSaved }: { kid: ParentData['children'][number]; onSaved: () => void }) {
  const save = useServerFn(updateChildSettings), clear = useServerFn(clearFloo);
  const [allowance, setAllowance] = useState(String(kid.allowance)), [ai, setAi] = useState(kid.aiEnabled), [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const value = Number(allowance);
    if (!Number.isInteger(value) || value < 0 || value > 200) { toast.error('المصروف الافتراضي رقم صحيح بين 0 و200.'); return; }
    setBusy(true);
    try { await save({ data: { childId: kid.id, allowance: value, aiEnabled: ai } }); toast.success('حفظنا الإعدادات.'); onSaved(); } catch { toast.error('تعذر حفظ الإعدادات.'); }
    setBusy(false);
  }
  return <section className="panel"><div className="dashboard-greeting"><span className="avatar-large">{kid.avatar}</span><div><h2>{kid.name}</h2><p>رحلته في كنزي حتى الآن</p></div></div>
    <div className="stats-grid compact">
      <div className="stat yellow"><PiggyBank size={20} /><b>{riyal(kid.saved)}</b><span>مدخراته المسجّلة</span></div>
      <div className="stat blue"><Star size={20} /><b>{kid.points}</b><span>نقاط التعلّم</span></div>
      <div className="stat mint"><BookOpen size={20} /><b>{kid.lessons + kid.books}</b><span>فصول وكتب أكملها</span></div>
      <div className="stat purple"><Target size={20} /><b>{kid.challenges}</b><span>تحديات أنجزها</span></div>
    </div>
    <h3 className="sub-title">أهدافه</h3>
    {kid.goals.length === 0 ? <p>لم يضف أهدافًا بعد.</p> : kid.goals.map(g => <div key={g.id} className="mini-goal"><div className="goal-meta"><span>{g.name}</span><b>{riyal(g.saved)} من {riyal(g.target)}</b></div><div className="progress-track"><div className="progress-fill" style={{ width: `${savingsProgress(g.saved, g.target)}%` }} /></div></div>)}
    <h3 className="sub-title">آخر ما أضافه إلى حصّالته</h3>
    {kid.recent.length === 0 ? <p>لا توجد عمليات بعد.</p> : <ul className="receipt">{kid.recent.map(d => <li key={d.id}><span>{new Date(d.createdAt).toLocaleDateString('ar-SA-u-nu-latn', { day: 'numeric', month: 'short' })} {d.note && `· ${d.note}`}</span><b>+{riyal(d.amount)}</b></li>)}</ul>}
    <form onSubmit={submit}><h3 className="sub-title">إعدادات طفلي</h3>
      <div className="setting-row"><div><b>المصروف الافتراضي اليومي</b><p>عملات للّعب في السوق الصغير فقط. أنفق اليوم {kid.spentToday} عملة.</p></div><input className="number-input" aria-label="المصروف الافتراضي اليومي" inputMode="numeric" value={allowance} onChange={e => setAllowance(e.target.value)} /></div>
      <div className="setting-row"><div><b>محادثة فِلّو الذكية</b><p>تعمل تلقائيًا ليكتب طفلك أي سؤال لمساعد ذكي، ويمكنك إيقافها هنا. أسئلته وإجاباتها تُحفظ ويمكنك حذفها.</p></div><Switch checked={ai} onCheckedChange={setAi} aria-label="محادثة فِلّو الذكية" /></div>
      <div className="goal-actions"><button className="button" disabled={busy}>احفظ الإعدادات</button><button type="button" className="button secondary" onClick={() => { void clear({ data: { childId: kid.id } }).then(() => toast.success('حذفنا محادثات فِلّو.'), () => toast.error('تعذر الحذف.')); }}>احذف محادثات فِلّو</button></div></form>
  </section>;
}
function ParentSpace() {
  const { profile, child, isDemo, loading } = useKenzi();
  const qc = useQueryClient();
  const load = useServerFn(loadParent), link = useServerFn(linkChild), send = useServerFn(sendSupport);
  const isParent = profile?.accountType === 'parent';
  const query = useQuery({ queryKey: ['kenzi', 'parent'], queryFn: () => load(), enabled: isParent });
  const [code, setCode] = useState(''), [kind, setKind] = useState<SupportKind>('suggestion'), [subject, setSubject] = useState(''), [body, setBody] = useState(''), [busy, setBusy] = useState(false);
  const refresh = () => void qc.invalidateQueries({ queryKey: ['kenzi', 'parent'] });
  async function submitLink(e: FormEvent) {
    e.preventDefault(); setBusy(true);
    try { const r = await link({ data: { code: code.trim() } }); if (r.ok) { toast.success('تم ربط حساب طفلك.'); setCode(''); refresh(); } else toast.error('الرمز غير صحيح أو الحساب مرتبط من قبل.'); } catch { toast.error('اكتب الرمز المكوّن من 6 خانات.'); }
    setBusy(false);
  }
  async function submitMessage(e: FormEvent) {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) { toast.error('اكتب عنوان الرسالة ونصها.'); return; }
    setBusy(true);
    try { await send({ data: { kind, subject: subject.trim(), body: body.trim() } }); toast.success('وصلت رسالتك إلى إدارة كنزي.'); setSubject(''); setBody(''); refresh(); } catch { toast.error('تعذر إرسال الرسالة.'); }
    setBusy(false);
  }
  if (loading || !profile) return <main className="page-shell"><div className="panel center-panel"><p>نحمّل مساحتك…</p></div></main>;
  if (!isParent) return <main className="page-shell"><PageIntro eyebrow="لأولياء الأمور" title="مساحة ولي الأمر" description="هذه المساحة لحسابات أولياء الأمور." />
    <div className="panel center-panel"><p>أنت داخل بحساب طفل. ليتابعك ولي أمرك، ينشئ حساب ولي أمر ثم يكتب رمزك:</p>{!isDemo && child.linkCode && <b className="link-code">{child.linkCode}</b>}<Link to="/piggy" className="button">العودة إلى حصّالتي</Link></div></main>;
  const data = query.data;
  return <main className="page-shell">
    <PageIntro eyebrow="لأولياء الأمور" title="مساحة ولي الأمر" description="تابع مدخرات طفلك وأهدافه وتقدّمه، واضبط إعداداته، وراسل إدارة كنزي." />
    {query.isLoading && <div className="panel center-panel"><p>نحمّل بيانات أطفالك…</p></div>}
    {query.error && <div className="panel center-panel"><p>تعذر تحميل البيانات.</p><button className="button" onClick={refresh}>حاول مرة أخرى</button></div>}
    {data && <div className="parent-layout"><div>
      {data.children.length === 0 && <div className="panel"><h2>لم تربط حساب طفل بعد</h2><p>ينشئ طفلك حساب طفل في كنزي، ثم يجد «رمز الربط» أسفل صفحة حصّالتي. اكتب الرمز هنا لتتابع رحلته.</p></div>}
      {data.children.map(k => <ChildPanel key={k.id} kid={k} onSaved={refresh} />)}
    </div><div>
      <form className="panel" onSubmit={submitLink}><h2><Link2 size={20} style={{ display: 'inline' }} /> ربط حساب طفل</h2><label className="form-field" style={{ marginTop: 14 }}>رمز الربط<input dir="ltr" value={code} maxLength={6} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="A1B2C3" /></label><button className="button" disabled={busy}>اربط الحساب</button></form>
      <form className="panel" onSubmit={submitMessage}><h2><MessageSquare size={20} style={{ display: 'inline' }} /> راسل إدارة كنزي</h2>
        <label className="form-field" style={{ marginTop: 14 }}>نوع الرسالة<select value={kind} onChange={e => setKind(e.target.value as SupportKind)}>{Object.entries(supportKinds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="form-field">العنوان<input value={subject} maxLength={120} onChange={e => setSubject(e.target.value)} /></label>
        <label className="form-field">رسالتك<textarea rows={4} value={body} maxLength={2000} onChange={e => setBody(e.target.value)} /></label>
        <button className="button" disabled={busy}>أرسل</button></form>
      <section className="panel"><h2>رسائلي السابقة</h2>{data.messages.length === 0 ? <p>لا توجد رسائل بعد.</p> : data.messages.map(m => <div key={m.id} className="message-row"><div className="goal-meta"><b>{m.subject}</b><span className={`tag status-${m.status}`}>{supportStatuses[m.status as SupportStatus] ?? m.status}</span></div><p>{m.body}</p>{m.admin_reply && <p className="admin-reply"><b>رد إدارة كنزي:</b> {m.admin_reply}</p>}</div>)}</section>
    </div></div>}
  </main>;
}
