import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Check } from 'lucide-react';
import { contentQuery } from '@/lib/kenzi.queries';
import { isDone, type ContentItem } from '@/lib/kenzi';
import { BackLink, DemoNotice, PageIntro } from '@/components/kenzi/common';
import { ItemPlayer } from '@/components/kenzi/ItemPlayer';
import { useKenzi } from '@/components/kenzi/provider';
import { RouteError, RouteNotFound } from '@/components/kenzi/route-states';

export const Route = createFileRoute('/neighborhood/library')({
  head: () => ({ meta: [{ title: 'مكتبة المعرفة | كنزي' }, { name: 'description', content: 'رفوف من الكتب التفاعلية القصيرة عن المال والادخار والتسوق والعطاء، وبعد كل كتاب لغز.' }, { property: 'og:title', content: 'مكتبة المعرفة | كنزي' }, { property: 'og:description', content: 'كتب تفاعلية قصيرة للأطفال عن المال والادخار والعطاء.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(contentQuery),
  component: Library, errorComponent: RouteError, notFoundComponent: RouteNotFound,
});
const spineColors = ['peach', 'mint', 'purple', 'yellow', 'blue'];
function Library() {
  const { data } = useSuspenseQuery(contentQuery);
  const { child } = useKenzi();
  const [open, setOpen] = useState<ContentItem | null>(null);
  const books = data.filter(i => i.kind === 'book');
  const topics = [...new Set(books.map(b => b.topic || 'متنوعة'))];
  return <main className="page-shell">
    <BackLink to="/neighborhood" label="العودة إلى الحي" />
    <DemoNotice />
    <PageIntro eyebrow="حيّي" title="مكتبة المعرفة" description="اختر كتابًا من الرف، اقرأ صفحاته، ثم حلّ اللغز في نهايته." />
    {topics.map(topic => <section key={topic} className="bookshelf"><h2>رف {topic}</h2><div className="books">{books.filter(b => (b.topic || 'متنوعة') === topic).map((b, i) => { const done = isDone(b, child.done); return <button key={b.id} className={`book ${spineColors[i % spineColors.length] ?? 'mint'}`} onClick={() => setOpen(b)}>
      <span className="book-emoji">{b.emoji}</span><b>{b.title}</b><small>{b.summary}</small><span className="book-state">{done ? <><Check size={14} />قرأته</> : `${b.reward} نقطة`}</span>
    </button>; })}</div><div className="shelf-board" /></section>)}
    {books.length === 0 && <div className="panel center-panel"><p>لا توجد كتب منشورة الآن.</p></div>}
    <ItemPlayer item={open} onClose={() => setOpen(null)} />
  </main>;
}
