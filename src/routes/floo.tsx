import { createFileRoute, Link } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Send } from 'lucide-react';
import { askFloo } from '@/lib/kenzi.functions';
import { DemoNotice, flooUrl } from '@/components/kenzi/common';
import { useKenzi } from '@/components/kenzi/provider';

export const Route = createFileRoute('/floo')({
  head: () => ({ meta: [{ title: 'صديقي فِلّو | كنزي' }, { name: 'description', content: 'فِلّو، روبوت كنزي الودود، يجيب عن أسئلة الأطفال حول الادخار والمصروف والعطاء بكلمات بسيطة.' }, { property: 'og:title', content: 'صديقي فِلّو | كنزي' }, { property: 'og:description', content: 'اسأل فِلّو عن الادخار والمصروف والتخطيط.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: Floo,
});
const ready = [
  { q: 'ما هو الادخار؟', a: 'الادخار أن تحتفظ بجزء من مالك اليوم لتشتري به شيئًا تحبه غدًا. ابدأ بمبلغ صغير وكرّره كل أسبوع!' },
  { q: 'كيف أفرّق بين الاحتياج والرغبة؟', a: 'اسأل نفسك: هل أستطيع العيش بدونه؟ إن كان الجواب لا، فهو احتياج مثل الطعام. وإن كان نعم، فهو رغبة مثل لعبة جديدة.' },
  { q: 'كيف أصل إلى هدفي أسرع؟', a: 'اكتب هدفك وسعره في عالمي الصغير، ثم ادّخر مبلغًا ثابتًا كل أسبوع. وكلما قلّلت من الرغبات، اقتربت أكثر!' },
  { q: 'لماذا نعطي الآخرين؟', a: 'لأن العطاء يُسعدنا ويُسعد غيرنا. وقد يكون مالًا قليلًا، أو كتابًا، أو مساعدة بوقتك.' },
];
type Msg = { from: 'floo' | 'user'; text: string };
function Floo() {
  const { child, isDemo } = useKenzi();
  const ask = useServerFn(askFloo);
  const smart = !isDemo && child.aiEnabled;
  const [messages, setMessages] = useState<Msg[]>([{ from: 'floo', text: 'أهلًا يا بطل! أنا فِلّو. اسألني عن الادخار والمصروف والعطاء.' }]);
  const [text, setText] = useState(''), [busy, setBusy] = useState(false);
  const say = (q: string, a: string) => setMessages(m => [...m, { from: 'user', text: q }, { from: 'floo', text: a }]);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const q = text.trim();
    if (!q || busy) return;
    setText(''); setBusy(true);
    try { const r = await ask({ data: { question: q } }); say(q, r.answer ?? r.error ?? 'حاول مرة أخرى.'); }
    catch { say(q, 'تعذر الوصول إلى فِلّو الآن. حاول لاحقًا.'); }
    setBusy(false);
  }
  return <main className="page-shell">
    <DemoNotice />
    <div className="chat-layout">
      <div className="chat-character"><img src={flooUrl} alt="فِلّو، روبوت كنزي الودود" /><h2>فِلّو</h2><p>صديقك في كل مغامرة. يشرح ويشجّع، والقرار دائمًا لك.</p></div>
      <div className="panel"><div className="chat-messages" aria-live="polite">{messages.map((m, i) => <div key={i} className={`message${m.from === 'user' ? ' user' : ''}`}><small>{m.from === 'user' ? child.name : 'فِلّو'}</small>{m.text}</div>)}{busy && <div className="message"><small>فِلّو</small>أفكّر…</div>}</div>
        <div className="suggestions">{ready.map(r => <button key={r.q} onClick={() => say(r.q, r.a)}>{r.q}</button>)}</div>
        {smart ? <form className="chat-input" onSubmit={submit}><label className="sr-only" htmlFor="floo-q">سؤالك لفِلّو</label><input id="floo-q" value={text} maxLength={1000} onChange={e => setText(e.target.value)} placeholder="اكتب سؤالك هنا…" /><button className="button" disabled={busy} aria-label="أرسل"><Send size={18} /></button></form>
          : <p className="voice-note">اختر سؤالًا من الأعلى ليجيبك فِلّو. كتابة أسئلتك الخاصة تحتاج حساب طفل يفعّل له ولي الأمر المحادثة الذكية من <Link to="/parent" className="text-link">مساحة ولي الأمر</Link>.</p>}
      </div>
    </div>
  </main>;
}
