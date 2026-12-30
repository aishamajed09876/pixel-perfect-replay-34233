import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import { useServerFn } from '@tanstack/react-start';
import { Send } from 'lucide-react';
import { askFloo } from '@/lib/kenzi.functions';
import { DemoNotice, flooUrl } from '@/components/kenzi/common';
import { useKenzi } from '@/components/kenzi/provider';

export const Route = createFileRoute('/floo')({
  head: () => ({ meta: [{ title: 'صديقي فِلّو | كنزي' }, { name: 'description', content: 'فِلّو، روبوت كنزي الودود، يجيب عن أي سؤال يكتبه الطفل بكلمات بسيطة ومشجعة.' }, { property: 'og:title', content: 'صديقي فِلّو | كنزي' }, { property: 'og:description', content: 'اسأل فِلّو عن أي شيء يخطر ببالك.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: Floo,
});
const ideas = ['ما هو الادخار؟', 'لماذا السماء زرقاء؟', 'كيف أجمع ثمن دراجة؟', 'احكِ لي قصة قصيرة عن عملة شجاعة', 'How do rockets fly?'];
const hello = 'أهلًا يا بطل! أنا فِلّو 🤖 اسألني عن أي شيء يخطر ببالك، وسأجيبك.';
type Msg = { role: 'user' | 'assistant'; content: string; failed?: boolean };
function Floo() {
  const { user, child, isDemo, isAdmin } = useKenzi();
  const ask = useServerFn(askFloo);
  const smart = isAdmin || (!isDemo && child.aiEnabled);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState(''), [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [messages, busy]);
  async function send(question: string) {
    const q = question.trim();
    if (!q || busy || !smart) return;
    // Failed turns are shown but never sent back as conversation context.
    const history = [...messages.filter(m => !m.failed), { role: 'user' as const, content: q }];
    setMessages(m => [...m, { role: 'user', content: q }]);
    setText(''); setBusy(true);
    try {
      const r = await ask({ data: { messages: history.slice(-24).map(m => ({ role: m.role, content: m.content.slice(0, 4000) })) } });
      setMessages(m => r.answer ? [...m, { role: 'assistant', content: r.answer }] : [...m.slice(0, -1), { role: 'user', content: q, failed: true }, { role: 'assistant', content: r.error ?? 'حاول مرة أخرى.', failed: true }]);
    } catch {
      setMessages(m => [...m.slice(0, -1), { role: 'user', content: q, failed: true }, { role: 'assistant', content: 'تعذر الوصول إلى فِلّو الآن. حاول بعد قليل.', failed: true }]);
    }
    setBusy(false);
  }
  function submit(e: FormEvent) { e.preventDefault(); void send(text); }
  return <main className="page-shell">
    <DemoNotice />
    <div className="chat-layout">
      <div className="chat-character"><img src={flooUrl} alt="فِلّو، روبوت كنزي الودود" /><h2>فِلّو</h2><p>صديقك الذكي في كل مغامرة. اسأله عن أي شيء، وتابع الحديث معه كما تحب.</p></div>
      <div className="panel">
        <div className="chat-messages" aria-live="polite">
          <div className="message"><small>فِلّو</small>{hello}</div>
          {messages.map((m, i) => <div key={i} className={`message${m.role === 'user' ? ' user' : ''}`}><small>{m.role === 'user' ? (isAdmin && isDemo ? 'أنتِ' : child.name) : 'فِلّو'}</small>{m.role === 'user' || m.failed ? m.content : <div className="message-text"><ReactMarkdown>{m.content}</ReactMarkdown></div>}</div>)}
          {busy && <div className="message"><small>فِلّو</small>أفكّر…</div>}
          <div ref={end} />
        </div>
        {smart ? <>
          {messages.length === 0 && <div className="suggestions" aria-label="أفكار لأسئلة">{ideas.map(q => <button key={q} type="button" disabled={busy} onClick={() => void send(q)}>{q}</button>)}</div>}
          <form className="chat-input" onSubmit={submit}><label className="sr-only" htmlFor="floo-q">سؤالك لفِلّو</label><input id="floo-q" value={text} maxLength={1000} autoComplete="off" onChange={e => setText(e.target.value)} placeholder="اكتب أي سؤال هنا…" /><button className="button" disabled={busy || !text.trim()} aria-label="أرسل"><Send size={18} /></button></form>
          {messages.length > 0 && <button type="button" className="text-link chat-reset" disabled={busy} onClick={() => setMessages([])}>محادثة جديدة</button>}
        </> : <p className="voice-note chat-locked">{!user ? <>لتكتب لفِلّو أي سؤال تريده، <Link to="/auth" className="text-link">سجّل الدخول بحساب الطفل</Link> بعد أن يفعّل ولي الأمر المحادثة.</> : <>محادثة فِلّو تحتاج موافقة ولي الأمر. اطلب منه تفعيلها من <Link to="/parent" className="text-link">مساحة ولي الأمر</Link>، ثم اكتب أي سؤال تريده.</>}</p>}
      </div>
    </div>
  </main>;
}
