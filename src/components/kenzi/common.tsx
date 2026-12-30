import { Link, useRouterState } from '@tanstack/react-router';
import { useState, type ReactNode } from 'react';
import { Menu, X, ArrowLeft, ArrowRight, Sparkles, ShieldCheck, LogOut, Star } from 'lucide-react';
import { useKenzi } from './provider';
import { level, worlds } from '@/lib/kenzi';
import island from '@/assets/kenzi-island.asset.json';
import floo from '@/assets/kenzi-floo.asset.json';
import school from '@/assets/kenzi-school.asset.json';
import city from '@/assets/kenzi-city.asset.json';
import dreams from '@/assets/kenzi-dreams.asset.json';
import piggy from '@/assets/kenzi-piggy.asset.json';
import map from '@/assets/kenzi-map.asset.json';

export const islandUrl = island.url; export const flooUrl = floo.url; export const mapUrl = map.url;
export const worldImages = { school: school.url, neighborhood: city.url, dreams: dreams.url, piggy: piggy.url } as const;

export function Logo() { return <span className="logo"><svg viewBox="0 0 50 50" aria-hidden="true"><rect x="6" y="19" width="38" height="25" rx="9" fill="currentColor" /><path d="M8 23Q8 8 25 8t17 15" fill="currentColor" /><path d="M8 25h34M25 24v18" stroke="var(--gold)" strokeWidth="5" /><rect x="21" y="24" width="8" height="10" rx="3" fill="var(--gold)" /><path d="M19 13h12" stroke="var(--primary-foreground)" strokeWidth="3" strokeLinecap="round" /><circle cx="36" cy="9" r="7" fill="var(--gold)" /><path d="M36 5v8" stroke="var(--gold-ink)" strokeWidth="2" /></svg><span><b>كنزي<span className="logo-dot">.</span></b><small>KENZI</small></span></span>; }

const navLinks = [{ to: '/', label: 'الرئيسية' }, { to: '/school', label: 'مدرستي' }, { to: '/neighborhood', label: 'حيّي' }, { to: '/dreams', label: 'عالمي الصغير' }, { to: '/piggy', label: 'حصّالتي' }, { to: '/floo', label: 'فِلّو' }] as const;
export function Header() {
  const [open, setOpen] = useState(false);
  const { user, child, isDemo, profile, isAdmin, signOut } = useKenzi();
  const path = useRouterState({ select: s => s.location.pathname });
  const active = (to: string) => (to === '/' ? path === '/' : path.startsWith(to));
  const close = () => setOpen(false);
  const isParent = !!user && profile?.accountType === 'parent';
  return <header className="site-header"><div className="nav-wrap">
    <Link to="/" aria-label="كنزي الرئيسية"><Logo /></Link>
    <nav className={open ? 'main-nav open' : 'main-nav'} aria-label="القائمة الرئيسية">
      {navLinks.map(n => <Link key={n.to} to={n.to} data-active={active(n.to)} onClick={close}>{n.label}{n.to === '/floo' && <span className="tiny-dot" />}</Link>)}
      {(!user || isParent) && <Link to="/parent" data-active={active('/parent')} onClick={close}>ولي الأمر</Link>}
      {isAdmin && <Link to="/admin" data-active={active('/admin')} onClick={close}>الإدارة</Link>}
    </nav>
    <div className="nav-actions">
      {user
        ? <><Link to={isParent ? '/parent' : '/piggy'} className="login-link">مرحبًا، {isDemo ? profile?.username ?? 'بك' : child.name}</Link><button className="icon-button" aria-label="تسجيل الخروج" title="تسجيل الخروج" onClick={() => void signOut()}><LogOut size={17} /></button></>
        : <><Link to="/auth" className="login-link">تسجيل الدخول</Link><Link to="/neighborhood" className="button small">ابدأ مغامرتك <ArrowLeft size={17} /></Link></>}
      <button className="mobile-menu" aria-label={open ? 'إغلاق القائمة' : 'فتح القائمة'} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
    </div>
  </div></header>;
}
export function Footer() { return <footer className="footer"><div className="footer-main"><Link to="/"><Logo /></Link><p>كل عملة صغيرة، بداية حلم كبير.</p><Link to="/privacy">الخصوصية وأمان الطفل</Link><Link to="/parent">لأولياء الأمور</Link><span>صُنع بحب، لأبطال الغد ✦</span></div><div className="footer-bottom">© {new Date().getFullYear()} كنزي. جميع الحقوق محفوظة. <span>تجربة تعليمية، لا تتضمن خدمات مالية حقيقية.</span></div></footer>; }
export function PageIntro({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children?: ReactNode }) { return <div className="page-intro"><span className="eyebrow"><Sparkles size={15} />{eyebrow}</span><h1>{title}</h1><p>{description}</p>{children}</div>; }
export function DemoNotice() {
  const { isDemo, loading, error, user, profile } = useKenzi();
  if (loading) return <div className="notice">نستعيد مغامرتك المحفوظة…</div>;
  if (error) return <div className="notice">تعذر استعادة الحساب. ما يظهر الآن تجربة مؤقتة، وليس تقدمك المحفوظ.</div>;
  if (!isDemo) return null;
  if (user && profile?.accountType === 'parent') return <div className="notice"><Sparkles size={16} /><span>أنت تستكشف بحساب ولي الأمر، لذلك لا يُحفظ التقدم هنا. تقدم طفلك يُحفظ في حسابه.</span><Link to="/parent">مساحة ولي الأمر</Link></div>;
  return <div className="notice"><Sparkles size={16} /><span>أنت في التجربة الاستكشافية. تقدم نورا مؤقت لهذه الزيارة فقط.</span><Link to="/auth">أنشئ حسابك لحفظ مغامرتك</Link></div>;
}
export function PointsBar() { const { child } = useKenzi(); return <div className="points-bar"><span className="avatar-chip">{child.avatar}</span><b>{child.name}</b><span><Star size={15} /> {child.points} نقطة</span><span>المستوى {level(child.points)}</span></div>; }
export function BackLink({ to, label }: { to: '/neighborhood' | '/'; label: string }) { return <Link to={to} className="back-link"><ArrowRight size={16} />{label}</Link>; }
export function WorldCard({ world, priority }: { world: typeof worlds[number]; priority?: boolean }) {
  return <Link to={world.to} className={`world-card ${world.color}`}>
    <div className="world-art"><img src={worldImages[world.id]} alt="" width={1472} height={1104} loading={priority ? 'eager' : 'lazy'} /></div>
    <div className="world-copy"><small>{world.sub}</small><h3>{world.name}</h3><p>{world.description}</p><span>ادخل العالم <ArrowLeft size={16} /></span></div>
  </Link>;
}
export function TrustLine() { return <div className="trust-line"><ShieldCheck size={17} /><span>عالم آمن للصغار</span><i /><span>تعلّم باللعب</span><i /><span>للأبطال من 6 إلى 12 سنة</span></div>; }
