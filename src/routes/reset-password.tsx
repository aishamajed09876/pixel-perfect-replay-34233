import { createFileRoute, Link } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useKenzi } from '@/components/kenzi/provider';
import { PageIntro } from '@/components/kenzi/common';

export const Route = createFileRoute('/reset-password')({
  head: () => ({ meta: [{ title: 'تعيين كلمة مرور جديدة | كنزي' }, { name: 'description', content: 'اختر كلمة مرور جديدة لحسابك في كنزي.' }, { name: 'robots', content: 'noindex' }, { property: 'og:title', content: 'تعيين كلمة مرور جديدة | كنزي' }, { property: 'og:description', content: 'اختر كلمة مرور جديدة لحسابك في كنزي.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: ResetPassword,
});
function ResetPassword() {
  const { user, ready } = useKenzi();
  const [password, setPassword] = useState(''), [confirm, setConfirm] = useState(''), [error, setError] = useState(''), [done, setDone] = useState(false), [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setError('');
    if (password.length < 8) { setError('كلمة المرور 8 أحرف على الأقل.'); return; }
    if (password !== confirm) { setError('كلمتا المرور غير متطابقتين.'); return; }
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) setError('تعذر تغيير كلمة المرور. اطلب رابطًا جديدًا وحاول مرة أخرى.'); else setDone(true);
  }
  return <main className="page-shell"><PageIntro eyebrow="حسابي في كنزي" title="كلمة مرور جديدة" description="اكتب كلمة مرور جديدة لحسابك." />
    <div className="panel form-stack">{done ? <div className="center-panel"><p>تم تغيير كلمة المرور بنجاح.</p><Link to="/" className="button">إلى كنزي</Link></div>
      : !ready ? <p>لحظة…</p>
        : !user ? <div className="center-panel"><p>افتح هذه الصفحة من الرابط الذي وصلك في البريد. إن انتهت صلاحيته، اطلب رابطًا جديدًا.</p><Link to="/auth" className="button">طلب رابط جديد</Link></div>
          : <form className="auth-form" onSubmit={submit} noValidate><label className="form-field">كلمة المرور الجديدة<input type="password" dir="ltr" value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" /></label><label className="form-field">تأكيد كلمة المرور<input type="password" dir="ltr" value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="new-password" /></label>{error && <p className="field-error" role="alert">{error}</p>}<button className="button" disabled={busy}>احفظ كلمة المرور</button></form>}</div></main>;
}
