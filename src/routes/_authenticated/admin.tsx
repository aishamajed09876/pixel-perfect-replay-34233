import { createFileRoute, Link, redirect, useRouter } from '@tanstack/react-router';
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState, type FormEvent } from 'react';
import { Baby, BookOpenCheck, PiggyBank, ShoppingBasket, Target, Users } from 'lucide-react';
import { toast } from 'sonner';
import { adminLoad, adminSaveItem, adminSetDisabled, adminUpdateMessage, loadKenzi } from '@/lib/kenzi.functions';
import { supportKinds, supportStatuses, type ContentItem, type SupportStatus } from '@/lib/kenzi';
import { PageIntro } from '@/components/kenzi/common';

const adminQuery = queryOptions({ queryKey: ['kenzi', 'admin'], queryFn: () => adminLoad(), staleTime: 30_000 });
type AdminData = Awaited<ReturnType<typeof adminLoad>>;
type AdminMessage = AdminData['messages'][number];
const kindNames: Record<ContentItem['kind'], string> = { lesson: 'درس', book: 'كتاب', challenge: 'تحدٍ' };

export const Route = createFileRoute('/_authenticated/admin')({
  beforeLoad: async () => {
    const me = await loadKenzi();
    if (!me.isAdmin) throw redirect({ to: '/' });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(adminQuery),
  head: () => ({ meta: [{ title: 'لوحة الإدارة | كنزي' }, { name: 'description', content: 'إدارة حسابات كنزي ورسائل أولياء الأمور والمحتوى التعليمي.' }, { property: 'og:title', content: 'لوحة الإدارة | كنزي' }, { property: 'og:description', content: 'مساحة إدارة منصة كنزي.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  errorComponent: AdminError,
  notFoundComponent: AdminNotFound,
  component: AdminPage,
});

function AdminError() {
  const router = useRouter();
  return <main className="page-shell"><div className="panel center-panel"><h1>تعذر تحميل لوحة الإدارة</h1><p>لم نتمكن من قراءة البيانات الآن.</p><button className="button" onClick={() => void router.invalidate()}>حاول مرة أخرى</button></div></main>;
}
function AdminNotFound() {
  return <main className="page-shell"><div className="panel center-panel"><h1>الصفحة غير موجودة</h1><Link to="/" className="button">العودة إلى كنزي</Link></div></main>;
}

function MessageCard({ message }: { message: AdminMessage }) {
  const save = useServerFn(adminUpdateMessage);
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<SupportStatus>(message.status as SupportStatus);
  const [reply, setReply] = useState(message.reply);
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['kenzi', 'admin'] });
      toast.success('حفظنا حالة الرسالة والرد.');
    },
    onError: () => toast.error('تعذر حفظ الرد. حاول مرة أخرى.'),
  });
  function submit(event: FormEvent) {
    event.preventDefault();
    mutation.mutate({ data: { id: message.id, status, reply: reply.trim() } });
  }
  return <form className="admin-message" onSubmit={submit}>
    <div className="admin-row-heading"><div><b>{message.subject}</b><small>{message.sender} · {supportKinds[message.kind as keyof typeof supportKinds] ?? message.kind}</small></div><span className="admin-status">{supportStatuses[status]}</span></div>
    <p>{message.body}</p>
    <label className="form-field">حالة المتابعة<select value={status} onChange={event => setStatus(event.target.value as SupportStatus)}>{Object.entries(supportStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
    <label className="form-field">رد الإدارة<textarea rows={3} maxLength={2000} value={reply} onChange={event => setReply(event.target.value)} placeholder="اكتبي ردًا يظهر لولي الأمر في مساحته" /></label>
    <button className="button small" disabled={mutation.isPending}>{mutation.isPending ? 'جارٍ الحفظ…' : 'احفظ الرد والحالة'}</button>
  </form>;
}

function AdminPage() {
  const { data } = useSuspenseQuery(adminQuery);
  const queryClient = useQueryClient();
  const disableAccount = useServerFn(adminSetDisabled);
  const saveItem = useServerFn(adminSaveItem);
  const accountMutation = useMutation({
    mutationFn: disableAccount,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['kenzi', 'admin'] });
      toast.success('تم تحديث حالة الحساب.');
    },
    onError: () => toast.error('تعذر تحديث الحساب.'),
  });
  const contentMutation = useMutation({
    mutationFn: saveItem,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['kenzi', 'admin'] });
      await queryClient.invalidateQueries({ queryKey: ['kenzi-content'] });
      toast.success('تم تحديث المحتوى التعليمي.');
    },
    onError: () => toast.error('تعذر تحديث المحتوى.'),
  });
  const stats = [
    { label: 'الحسابات', value: data.counts.accounts, icon: Users, color: 'blue' },
    { label: 'حسابات الأطفال', value: data.counts.kids, icon: Baby, color: 'mint' },
    { label: 'عمليات الادخار', value: data.counts.deposits, icon: PiggyBank, color: 'yellow' },
    { label: 'الأنشطة المكتملة', value: data.counts.progress, icon: BookOpenCheck, color: 'purple' },
    { label: 'مشتريات السوق', value: data.counts.purchases, icon: ShoppingBasket, color: 'peach' },
    { label: 'أهداف الادخار', value: data.counts.goals, icon: Target, color: 'mint' },
  ];
  return <main className="page-shell admin-page">
    <PageIntro eyebrow="مساحة إدارة كنزي" title="لوحة الإدارة" description="تابعي الحسابات والتعلّم، وردّي على أولياء الأمور، وتحكّمي في نشر المحتوى." />
    <div className="stats-grid admin-stats">{stats.map(stat => <div className={`stat ${stat.color}`} key={stat.label}><stat.icon size={20} /><b>{stat.value}</b><span>{stat.label}</span></div>)}</div>

    <section className="panel admin-section"><div className="admin-section-heading"><div><h2>الحسابات</h2><p>يمكنك تعطيل حساب أو إعادة تفعيله. لا يمكنك تعطيل حسابك الحالي.</p></div><span className="admin-status">{data.users.length} ظاهر</span></div>
      <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>المستخدم</th><th>البريد</th><th>النوع</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>{data.users.map(account => <tr key={account.id}>
        <td><b>{account.username}</b>{account.self && <small> حسابك</small>}</td><td dir="ltr">{account.email || '—'}</td><td>{account.accountType === 'child' ? 'طفل' : 'ولي أمر'}</td><td>{account.disabled ? 'معطّل' : account.verified ? 'نشط' : 'بانتظار التحقق'}</td>
        <td><button className="button small secondary" disabled={account.self || accountMutation.isPending} onClick={() => accountMutation.mutate({ data: { userId: account.id, disabled: !account.disabled } })}>{account.disabled ? 'إعادة التفعيل' : 'تعطيل'}</button></td>
      </tr>)}</tbody></table></div>
    </section>

    <div className="admin-columns">
      <section className="panel admin-section"><div className="admin-section-heading"><div><h2>رسائل أولياء الأمور</h2><p>الرد وحالة المتابعة يظهران لصاحب الرسالة.</p></div><span className="admin-status">{data.messages.length}</span></div>
        {data.messages.length === 0 ? <p>لا توجد رسائل حتى الآن.</p> : data.messages.map(message => <MessageCard key={message.id} message={message} />)}
      </section>
      <section className="panel admin-section"><div className="admin-section-heading"><div><h2>المحتوى التعليمي</h2><p>أوقفي نشر أي نشاط أو أعيديه للأطفال.</p></div><span className="admin-status">{data.items.length}</span></div>
        <div className="admin-content-list">{data.items.map(item => <div className="admin-content-row" key={item.id}><span className="admin-content-emoji">{item.emoji}</span><div><b>{item.title}</b><small>{kindNames[item.kind]} · {item.reward} نقطة</small></div><button className="button small secondary" disabled={contentMutation.isPending} onClick={() => contentMutation.mutate({ data: { ...item, published: !item.published } })}>{item.published ? 'إيقاف النشر' : 'نشر'}</button></div>)}</div>
      </section>
    </div>
  </main>;
}
