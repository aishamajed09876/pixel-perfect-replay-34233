import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft, Lock } from 'lucide-react';
import { BackLink, DemoNotice, PageIntro, PointsBar } from '@/components/kenzi/common';
import { useKenzi } from '@/components/kenzi/provider';
import { gardenItems, nextGardenItem } from '@/lib/kenzi';

export const Route = createFileRoute('/neighborhood/garden')({
  head: () => ({ meta: [{ title: 'حديقة الحي | كنزي' }, { name: 'description', content: 'حديقة افتراضية تكبر مع إنجازات الطفل: أشجار وزهور ومرافق جديدة تُفتح بالنقاط.' }, { property: 'og:title', content: 'حديقة الحي | كنزي' }, { property: 'og:description', content: 'حديقة تكبر مع كل إنجاز جديد.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: Garden,
});
function Garden() {
  const { child } = useKenzi();
  const next = nextGardenItem(child.points);
  return <main className="page-shell">
    <BackLink to="/neighborhood" label="العودة إلى الحي" />
    <DemoNotice />
    <PageIntro eyebrow="حيّي" title="حديقة الحي" description="كل نقطة تكسبها تزرع شيئًا جديدًا هنا. شاهد أثر تقدمك!" />
    <PointsBar />
    <div className="garden-scene" role="img" aria-label={`حديقتك فيها ${gardenItems.filter(g => child.points >= g.points).length} من ${gardenItems.length} عناصر`}>
      <span className="garden-sun">☀️</span><div className="garden-path" />
      {gardenItems.map(g => child.points >= g.points && <span key={g.id} className="garden-item" style={{ left: `${g.x}%`, top: `${g.y}%` }} title={g.name}>{g.emoji}</span>)}
    </div>
    <div className="panel progress-panel">{next
      ? <><div className="goal-meta"><span>العنصر القادم: <b>{next.emoji} {next.name}</b></span><span>بقي {next.points - child.points} نقطة</span></div><div className="progress-track"><div className="progress-fill" style={{ width: `${Math.min(100, child.points / next.points * 100)}%` }} /></div><Link to="/neighborhood/challenges" className="button small">اكسب نقاطًا من التحديات <ArrowLeft size={16} /></Link></>
      : <p>🎉 حديقتك اكتملت! فتحت كل العناصر.</p>}</div>
    <div className="garden-list">{gardenItems.map(g => { const open = child.points >= g.points; return <div key={g.id} className={`garden-chip${open ? '' : ' locked'}`}><span>{g.emoji}</span><b>{g.name}</b><small>{open ? 'مفتوح' : <><Lock size={12} /> {g.points} نقطة</>}</small></div>; })}</div>
  </main>;
}
