import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { MailCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { checkUsername, loadKenzi, resendVerification, signInWithUsername } from '@/lib/kenzi.functions';
import { normalizeUsername, USERNAME_RE } from '@/lib/kenzi';
import { useKenzi } from '@/components/kenzi/provider';
import { PageIntro } from '@/components/kenzi/common';

export const Route = createFileRoute('/auth')({
  head: () => ({ meta: [{ title: 'تسجيل الدخول وإنشاء حساب | كنزي' }, { name: 'description', content: 'أنشئ حساب طفل أو ولي أمر في كنزي باسم مستخدم وكلمة مرور وبريد إلكتروني موثّق.' }, { property: 'og:title', content: 'تسجيل الدخول | كنزي' }, { property: 'og:description', content: 'ادخل إلى عالم كنزي أو أنشئ حسابًا جديدًا.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: AuthPage,
});
type Mode = 'in' | 'up' | 'forgot';
function AuthPage() {
  const { user, profile, signOut } = useKenzi();
  const navigate = useNavigate();
  const signIn = useServerFn(signInWithUsername), check = useServerFn(checkUsername), resend = useServerFn(resendVerification), load = useServerFn(loadKenzi);
  const [mode, setMode] = useState<Mode>('in');
  const [type, setType] = useState<'child' | 'parent'>('child');
  const [username, setUsername] = useState(''), [email, setEmail] = useState(''), [password, setPassword] = useState(''), [confirm, setConfirm] = useState('');
  const [error, setError] = useState(''), [info, setInfo] = useState(''), [busy, setBusy] = useState(false), [unverified, setUnverified] = useState(false);
  const reset = (m: Mode) => { setMode(m); setError(''); setInfo(''); setUnverified(false); };
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(''); setInfo(''); setUnverified(false); setBusy(true);
    try {
      if (mode === 'in') {
        const r = await signIn({ data: { identifier: username, password } });
        if (!r.ok) { setUnverified(r.reason === 'unverified'); setError(r.reason === 'unverified' ? 'لم يتم تأكيد بريدك بعد. افتح رسالة التحقق في بريدك ثم حاول مجددًا.' : r.reason === 'disabled' ? 'هذا الحساب معطّل. تواصل مع إدارة كنزي.' : 'اسم المستخدم أو كلمة المرور غير صحيحة.'); return; }
        const { error: sessionError } = await supabase.auth.setSession({ access_token: r.accessToken, refresh_token: r.refreshToken });
        if (sessionError) { setError('تعذر تسجيل الدخول. حاول مرة أخرى.'); return; }
        const me = await load();
        await navigate({ to: me.isAdmin ? '/admin' : me.profile.accountType === 'parent' ? '/parent' : '/piggy' });
      } else if (mode === 'up') {
        const name = normalizeUsername(username);
        if (!USERNAME_RE.test(name)) { setError('اسم المستخدم من 3 إلى 20 حرفًا: حروف وأرقام وشرطة سفلية فقط، بلا مسافات.'); return; }
        if (password.length < 8) { setError('كلمة المرور 8 أحرف على الأقل.'); return; }
        if (password !== confirm) { setError('كلمتا المرور غير متطابقتين.'); return; }
        if (!(await check({ data: { username: name } })).available) { setError('اسم المستخدم مستخدم من قبل. اختر اسمًا آخر.'); return; }
        const { error: signUpError } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { username: name, account_type: type }, emailRedirectTo: `${window.location.origin}/auth` } });
        if (signUpError) { setError(signUpError.code === 'weak_password' ? 'كلمة المرور ضعيفة أو معروفة. اختر كلمة أقوى.' : 'تعذر إنشاء الحساب. تأكد من البريد الإلكتروني وحاول مرة أخرى.'); return; }
        setPassword(''); setConfirm(''); setMode('in');
        setInfo(`أرسلنا رابط التحقق إلى ${email.trim()}. افتحه لتفعيل الحساب، ثم سجّل الدخول باسم المستخدم «${name}».`);
      } else {
        await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
        setInfo('إن كان البريد مسجّلًا لدينا، فستصلك رسالة لإعادة تعيين كلمة المرور.');
      }
    } catch { setError('حدث خطأ غير متوقع. حاول مرة أخرى.'); } finally { setBusy(false); }
  }
  if (user) return <main className="page-shell"><div className="panel form-stack center-panel"><h1>أنت مسجّل الدخول</h1><p>مرحبًا {profile?.username ?? ''}! إلى أين تريد الذهاب؟</p><div className="goal-actions" style={{ justifyContent: 'center' }}><Link to={profile?.accountType === 'parent' ? '/parent' : '/piggy'} className="button">{profile?.accountType === 'parent' ? 'مساحة ولي الأمر' : 'حصّالتي'}</Link><button className="button secondary" onClick={() => void signOut()}>تسجيل الخروج</button></div></div></main>;
  return <main className="page-shell">
    <PageIntro eyebrow="حسابي في كنزي" title={mode === 'up' ? 'إنشاء حساب جديد' : mode === 'forgot' ? 'استعادة كلمة المرور' : 'تسجيل الدخول'} description={mode === 'up' ? 'اختر نوع الحساب، ثم اسم مستخدم خاصًا بك.' : mode === 'forgot' ? 'اكتب بريدك وسنرسل لك رابطًا لتعيين كلمة جديدة.' : 'ادخل باسم المستخدم وكلمة المرور.'} />
    <form className="panel form-stack auth-form" onSubmit={submit} noValidate>
      {mode !== 'forgot' && <div className="auth-tabs" role="tablist"><button type="button" role="tab" aria-selected={mode === 'in'} className={mode === 'in' ? 'active' : ''} onClick={() => reset('in')}>تسجيل الدخول</button><button type="button" role="tab" aria-selected={mode === 'up'} className={mode === 'up' ? 'active' : ''} onClick={() => reset('up')}>حساب جديد</button></div>}
      {info && <div className="activity-feedback" role="status" style={{ marginBottom: 18 }}><MailCheck size={18} style={{ display: 'inline' }} /> {info}</div>}
      {mode === 'up' && <fieldset className="type-picker"><legend>نوع الحساب</legend>
        <label className={type === 'child' ? 'active' : ''}><input type="radio" name="type" checked={type === 'child'} onChange={() => setType('child')} /><span>🧒</span><b>حساب طفل</b><small>ألعب وأتعلّم وأدّخر</small></label>
        <label className={type === 'parent' ? 'active' : ''}><input type="radio" name="type" checked={type === 'parent'} onChange={() => setType('parent')} /><span>👨‍👩‍👧</span><b>حساب ولي أمر</b><small>أتابع تقدّم طفلي</small></label></fieldset>}
      {mode !== 'forgot' && <label className="form-field">اسم المستخدم<input value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" required maxLength={mode === 'up' ? 20 : 120} placeholder={mode === 'up' ? 'مثال: noura_7' : ''} /></label>}
      {mode !== 'in' && <label className="form-field">{mode === 'up' && type === 'child' ? 'البريد الإلكتروني (بريدك أو بريد ولي أمرك)' : 'البريد الإلكتروني'}<input type="email" dir="ltr" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required /></label>}
      {mode !== 'forgot' && <label className="form-field">كلمة المرور<input type="password" dir="ltr" value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === 'up' ? 'new-password' : 'current-password'} required /></label>}
      {mode === 'up' && <label className="form-field">تأكيد كلمة المرور<input type="password" dir="ltr" value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="new-password" required /></label>}
      {error && <p className="field-error" role="alert">{error}</p>}
      {unverified && <button type="button" className="text-button" onClick={() => { void resend({ data: { identifier: username } }); setInfo('أعدنا إرسال رسالة التحقق إلى بريدك.'); setError(''); setUnverified(false); }}>أعد إرسال رسالة التحقق</button>}
      <button className="button" disabled={busy}>{busy ? 'لحظة…' : mode === 'up' ? 'أنشئ حسابي' : mode === 'forgot' ? 'أرسل رابط الاستعادة' : 'ادخل'}</button>
      {mode === 'in' && <button type="button" className="text-button" onClick={() => reset('forgot')}>نسيت كلمة المرور؟</button>}
      {mode === 'forgot' && <button type="button" className="text-button" onClick={() => reset('in')}>العودة لتسجيل الدخول</button>}
      {mode === 'up' && <p className="auth-tip">بعد إنشاء الحساب نرسل رابط تحقق إلى البريد. لا يُفتح الحساب قبل تأكيده.</p>}
    </form>
  </main>;
}
