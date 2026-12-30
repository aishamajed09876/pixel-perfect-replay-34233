import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Award, Check, Play } from 'lucide-react';
import { contentQuery } from '@/lib/kenzi.queries';
import { isDone, type ContentItem } from '@/lib/kenzi';
import { DemoNotice, PageIntro, PointsBar, worldImages } from '@/components/kenzi/common';
import { ItemPlayer } from '@/components/kenzi/ItemPlayer';
import { useKenzi } from '@/components/kenzi/provider';
import { RouteError, RouteNotFound } from '@/components/kenzi/route-states';

export const Route = createFileRoute('/school')({
  head: () => ({ meta: [{ title: 'مدرستي — مدرسة المال | كنزي' }, { name: 'description', content: 'فصول تفاعلية قصيرة يتعلّم فيها الطفل حفظ المال والادخار والتسوق الذكي، مع أسئلة وأوسمة.' }, { property: 'og:title', content: 'مدرستي — مدرسة المال | كنزي' }, { property: 'og:description', content: 'فصول تفاعلية قصيرة عن المال والادخار، مع أسئلة وأوسمة.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(contentQuery),
  component: School, errorComponent: RouteError, notFoundComponent: RouteNotFound,
});
function School() {
  const { data } = useSuspenseQuery(contentQuery);
  const { child } = useKenzi();
  const [open, setOpen] = useState<ContentItem | null>(null);
  const lessons = data.filter(i => i.kind === 'lesson');
  const finished = lessons.filter(l => isDone(l, child.done)).length;
  return <main className="page-shell">
    <DemoNotice />
    <div className="world-hero peach"><img src={worldImages.school} alt="مدرسة المال في عالم كنزي" width={1472} height={1104} fetchPriority="high" />
      <PageIntro eyebrow="مدرسة المال" title="مدرستي" description="اختر فصلًا، اقرأ بطاقاته القصيرة، ثم أجب عن الأسئلة لتحصل على وسامك." /></div>
    <PointsBar />
    <div className="panel progress-panel"><div className="goal-meta"><span>أكملت <b>{finished}</b> من {lessons.length} فصول</span><span>{lessons.length ? Math.round(finished / lessons.length * 100) : 0}%</span></div><div className="progress-track"><div className="progress-fill" style={{ width: `${lessons.length ? finished / lessons.length * 100 : 0}%` }} /></div></div>
    <div className="lesson-grid">{lessons.map((l, i) => { const done = isDone(l, child.done); return <button key={l.id} className={`lesson-card${done ? ' done' : ''}`} onClick={() => setOpen(l)}>
      <span className="lesson-number">الفصل {i + 1}</span><span className="lesson-emoji">{l.emoji}</span><h2>{l.title}</h2><p>{l.summary}</p>
      {l.badge && <span className="lesson-badge"><Award size={15} />وسام «{l.badge}»</span>}
      <span className="lesson-action">{done ? <><Check size={16} />أكملته — راجع الفصل</> : <><Play size={15} fill="currentColor" />ابدأ الفصل · {l.reward} نقطة</>}</span>
    </button>; })}</div>
    {lessons.length === 0 && <div className="panel center-panel"><p>لا توجد فصول منشورة الآن.</p></div>}
    <ItemPlayer item={open} onClose={() => setOpen(null)} />
  </main>;
}
