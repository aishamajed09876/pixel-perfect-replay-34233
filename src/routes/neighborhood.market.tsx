import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Coins, ShoppingBasket, Wallet } from 'lucide-react';
import { BackLink, DemoNotice, PageIntro, flooUrl } from '@/components/kenzi/common';
import { useKenzi } from '@/components/kenzi/provider';
import { canBuy, marketRemaining, marketSpent, products, spentByKind, type Product } from '@/lib/kenzi';

export const Route = createFileRoute('/neighborhood/market')({
  head: () => ({ meta: [{ title: 'السوق الصغير | كنزي' }, { name: 'description', content: 'متجر افتراضي يتسوق فيه الطفل بمصروف يومي للعب، ويتعلّم الفرق بين الاحتياجات والرغبات.' }, { property: 'og:title', content: 'السوق الصغير | كنزي' }, { property: 'og:description', content: 'تسوّق بمصروف افتراضي وتعلّم الفرق بين ما تحتاجه وما تريده.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: Market,
});
function Market() {
  const { child, buy } = useKenzi();
  const [busy, setBusy] = useState<string | null>(null);
  const left = marketRemaining(child.allowance, child.purchases), spent = marketSpent(child.purchases), kinds = spentByKind(child.purchases);
  async function purchase(p: Product) {
    setBusy(p.id);
    const ok = await buy(p);
    setBusy(null);
    if (ok) toast.success(`اشتريت ${p.name} بـ ${p.price} عملات. ${p.kind === 'need' ? 'هذا احتياج مهم 👍' : 'هذه رغبة، استمتع بها باعتدال 😊'}`);
    else if (ok === false) toast.error('مصروف اليوم لا يكفي لهذا المنتج.');
  }
  const advice = child.purchases.length === 0 ? 'معك مصروف اليوم كاملًا. ما الذي تحتاجه أولًا؟'
    : kinds.want > kinds.need ? 'أنفقت على الرغبات أكثر من الاحتياجات. غدًا جرّب أن تبدأ بما تحتاجه!'
      : left > 0 ? 'أحسنت! بدأت بما تحتاجه وبقي معك مال. في الحقيقة، هذا الباقي يذهب للحصّالة.' : 'انتهى مصروف اليوم. غدًا يصلك مصروف جديد لتخطط من جديد.';
  return <main className="page-shell">
    <BackLink to="/neighborhood" label="العودة إلى الحي" />
    <DemoNotice />
    <PageIntro eyebrow="حيّي" title="السوق الصغير" description="معك مصروف افتراضي جديد كل يوم. اختر بحكمة وراقب ما يبقى معك." />
    <div className="wallet" aria-live="polite">
      <div><Wallet size={20} /><span>مصروف اليوم</span><b>{child.allowance} عملة</b></div>
      <div><ShoppingBasket size={20} /><span>أنفقت</span><b>{spent} عملة</b></div>
      <div className="wallet-left"><Coins size={20} /><span>المتبقي معك</span><b data-testid="market-left">{left} عملة</b></div>
    </div>
    <p className="play-money-note">🪙 عملات السوق للّعب والتعلّم فقط، وهي منفصلة تمامًا عن مدخراتك الحقيقية في حصّالتك.</p>
    <div className="shelf">{products.map(p => { const affordable = canBuy(p.price, child.allowance, child.purchases); return <div key={p.id} className="product">
      <span className="product-emoji">{p.emoji}</span><h3>{p.name}</h3><span className="price">{p.price} عملات</span>
      <button className="button small" disabled={!affordable || busy !== null} onClick={() => void purchase(p)} aria-label={`اشترِ ${p.name} بـ ${p.price} عملات`}>{affordable ? 'اشترِ' : 'لا يكفي المصروف'}</button>
    </div>; })}</div>
    <div className="dashboard-columns" style={{ marginTop: 24 }}>
      <div className="panel"><h2>سلّة اليوم</h2>{child.purchases.length === 0 ? <p>لم تشترِ شيئًا بعد.</p> : <ul className="receipt">{child.purchases.map(b => { const p = products.find(x => x.id === b.productId); return <li key={b.id}><span>{p?.emoji} {p?.name ?? b.productId}</span><span className={`tag ${p?.kind ?? 'want'}`}>{p?.kind === 'need' ? 'احتياج' : 'رغبة'}</span><b>{b.price} عملات</b></li>; })}</ul>}
        {child.purchases.length > 0 && <div className="goal-meta" style={{ marginTop: 14 }}><span>الاحتياجات: <b>{kinds.need}</b></span><span>الرغبات: <b>{kinds.want}</b></span></div>}</div>
      <div className="world-floo" style={{ marginTop: 0 }}><img src={flooUrl} alt="" /><p><b>فِلّو يقول:</b> {advice}</p></div>
    </div>
  </main>;
}
