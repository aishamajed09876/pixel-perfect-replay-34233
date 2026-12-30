import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { CalendarDays, Check, Sun } from 'lucide-react';
import { contentQuery } from '@/lib/kenzi.queries';
import { isDone, type ContentItem } from '@/lib/kenzi';
import { BackLink, DemoNotice, PageIntro, PointsBar } from '@/components/kenzi/common';
import { ItemPlayer } from '@/components/kenzi/ItemPlayer';
import { useKenzi } from '@/components/kenzi/provider';
import { RouteError, RouteNotFound } from '@/components/kenzi/route-states';

export const Route = createFileRoute('/neighborhood/challenges')({
  head: () => ({ meta: [{ title: 'شارع التحديات | كنزي' }, { name: 'description', content: 'تحديات يومية وأسبوعية: مواقف مالية ومسائل حسابية عن المصروف، ومكافآت رقمية عند إكمالها.' }, { property: 'og:title', content: 'شارع التحديات | كنزي' }, { property: 'og:description', content: 'تحديات يومية وأسبوعية عن المصروف والقرارات المالية.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(contentQuery),
  component: Challenges, errorComponent: RouteError, notFoundComponent: RouteNotFound,
});
function Challenges() {
  const { data } = useSuspenseQuery(contentQuery);
  const { child } = useKenzi();
  const [open, setOpen] = useState<ContentItem | null>(null);
  const all = data.filter(i => i.kind === 'challenge');
  const groups = [
    { id: 'daily', title: 'تحديات اليوم', note: 'تتجدد كل يوم', Icon: Sun, items: all.filter(c => c.period === 'daily') },
    { id: 'weekly', title: 'تحديات الأسبوع', note: 'تتجدد كل أحد', Icon: CalendarDays, items: all.filter(c => c.period !== 'daily') },
  ];
  return <main className="page-shell">
    <BackLink to="/neighborhood" label="العودة إلى الحي" />
    <DemoNotice />
    <PageIntro eyebrow="حيّي" title="شارع التحديات" description="مواقف تحتاج قرارًا ومسائل عن المصروف. أكملها لتكسب النقاط وتكبّر حديقتك." />
    <PointsBar />
    {groups.map(g => <section key={g.id} className="challenge-group"><h2><g.Icon size={20} />{g.title}<small>{g.note}</small></h2>
      <div className="lesson-grid">{g.items.map(c => { const done = isDone(c, child.done); return <button key={c.id} className={`lesson-card${done ? ' done' : ''}`} onClick={() => setOpen(c)}>
        <span className="lesson-emoji">{c.emoji}</span><h3>{c.title}</h3><p>{c.summary}</p>
        <span className="lesson-action">{done ? <><Check size={16} />أُنجز — {g.id === 'daily' ? 'عد غدًا' : 'عد الأسبوع القادم'}</> : <>ابدأ التحدي · {c.reward} نقطة</>}</span>
      </button>; })}</div>
      {g.items.length === 0 && <p>لا توجد تحديات هنا الآن.</p>}</section>)}
    <ItemPlayer item={open} onClose={() => setOpen(null)} />
  </main>;
}
