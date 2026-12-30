import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { ArrowLeft, MousePointerClick } from 'lucide-react';
import { DemoNotice, PageIntro, PointsBar, flooUrl, mapUrl } from '@/components/kenzi/common';

const places = [
  { id: 'market', to: '/neighborhood/market', name: 'السوق الصغير', emoji: '🛒', x: 27, y: 22, text: 'تسوّق بمصروفك الافتراضي وشاهد كم يبقى معك بعد كل شراء.' },
  { id: 'library', to: '/neighborhood/library', name: 'مكتبة المعرفة', emoji: '📚', x: 74, y: 20, text: 'افتح كتابًا من الرفوف، اقرأ حكايته، ثم حلّ لغزه.' },
  { id: 'challenges', to: '/neighborhood/challenges', name: 'شارع التحديات', emoji: '🏆', x: 27, y: 64, text: 'تحديات يومية وأسبوعية: مواقف ومسائل تكسب بها نقاطًا.' },
  { id: 'garden', to: '/neighborhood/garden', name: 'حديقة الحي', emoji: '🌳', x: 76, y: 66, text: 'حديقتك تكبر مع نقاطك: أشجار وزهور ومرافق جديدة.' },
] as const;
export const Route = createFileRoute('/neighborhood/')({
  head: () => ({ meta: [{ title: 'حيّي — المدينة التفاعلية | كنزي' }, { name: 'description', content: 'حي كنزي التفاعلي: السوق الصغير، مكتبة المعرفة، شارع التحديات وحديقة الحي.' }, { property: 'og:title', content: 'حيّي — المدينة التفاعلية | كنزي' }, { property: 'og:description', content: 'استكشف مباني الحي وادخل إليها لتتسوق وتقرأ وتتحدى.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: Neighborhood,
});
function Neighborhood() {
  const [selected, setSelected] = useState<typeof places[number] | null>(null);
  return <main className="page-shell">
    <DemoNotice />
    <PageIntro eyebrow="المدينة التفاعلية" title="حيّي" description="اضغط على أي مبنى ليطير فِلّو إليه، ثم ادخل وابدأ المغامرة." />
    <PointsBar />
    <div className="city-map">
      <img src={mapUrl} alt="خريطة حي كنزي: السوق والمكتبة وشارع التحديات والحديقة" width={1536} height={1024} fetchPriority="high" />
      <span className="map-hint"><MousePointerClick size={15} />اضغط على مبنى</span>
      <img className="map-floo" data-testid="map-floo" src={flooUrl} alt="فِلّو رفيقك في الحي" width={96} height={96} style={{ left: `${selected ? selected.x + 9 : 50}%`, top: `${selected ? selected.y - 4 : 42}%` }} />
      {places.map(p => <button key={p.id} aria-label={p.name} className={`map-pin${selected?.id === p.id ? ' active' : ''}`} style={{ left: `${p.x}%`, top: `${p.y}%` }} aria-pressed={selected?.id === p.id} onClick={() => setSelected(p)}><span aria-hidden="true">{p.emoji}</span><b>{p.name}</b></button>)}
    </div>
    <div className="map-card" role="status">{selected
      ? <><span className="place-emoji">{selected.emoji}</span><div><h2>{selected.name}</h2><p>{selected.text}</p></div><Link to={selected.to} className="button">ادخل {selected.name} <ArrowLeft size={18} /></Link></>
      : <><img src={flooUrl} alt="" /><div><h2>إلى أين نذهب اليوم؟</h2><p>أنا فِلّو! اختر مبنى من الخريطة أو من البطاقات في الأسفل وسأرافقك.</p></div></>}</div>
    <div className="place-grid">{places.map(p => <Link key={p.id} to={p.to} className="place-card"><span className="place-emoji">{p.emoji}</span><h3>{p.name}</h3><p>{p.text}</p><span className="lesson-action">ادخل <ArrowLeft size={15} /></span></Link>)}</div>
  </main>;
}
