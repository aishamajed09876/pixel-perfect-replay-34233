import { Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router';
export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return <main className="page-shell"><div className="panel center-panel"><h1>تعذر فتح هذه الصفحة</h1><p>حدث خطأ أثناء تحميل المحتوى. حاول مرة أخرى.</p><button className="button" onClick={() => { void router.invalidate(); reset(); }}>حاول مرة أخرى</button></div></main>;
}
export function RouteNotFound() {
  return <main className="page-shell"><div className="panel center-panel"><h1>لم نجد هذه الصفحة</h1><p>لنعد إلى عالم كنزي.</p><Link to="/" className="button">العودة للرئيسية</Link></div></main>;
}
