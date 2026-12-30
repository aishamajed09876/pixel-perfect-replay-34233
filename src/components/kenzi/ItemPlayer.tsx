import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Award, Check, Star } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { isDone, type ContentItem } from '@/lib/kenzi';
import { useKenzi } from './provider';

type Result = { correct: boolean; reward: number };
/** One lesson, book or challenge: pages to read, then its questions, then the reward. */
export function ItemPlayer({ item, onClose }: { item: ContentItem | null; onClose: () => void }) {
  const { finishItem, child } = useKenzi();
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { setStep(0); setPicked(null); setChecked(false); setAnswers([]); setResult(null); }, [item?.id]);
  if (!item) return null;
  const slides = item.slides;
  const reading = step < slides.length;
  const qIndex = step - slides.length;
  const question = item.questions[qIndex];
  const right = !!question && picked === question.answer;
  const already = isDone(item, child.done);
  async function next() {
    if (picked === null) return;
    const all = [...answers, picked];
    if (qIndex + 1 < item!.questions.length) { setAnswers(all); setStep(step + 1); setPicked(null); setChecked(false); return; }
    setSaving(true);
    const r = await finishItem(item!, all);
    setSaving(false);
    if (r) setResult(r);
  }
  return <Dialog open onOpenChange={o => { if (!o) onClose(); }}>
    <DialogContent className="activity-modal" dir="rtl">
      <DialogTitle className="activity-title"><span className="item-emoji">{item.emoji}</span>{item.title}</DialogTitle>
      <DialogDescription className="sr-only">{item.summary || item.title}</DialogDescription>
      {result ? <div className="activity-feedback" role="status">
        <div className="reward"><Star size={22} fill="currentColor" />{result.reward > 0 ? `+${result.reward} نقطة` : 'أحسنت!'}</div>
        <p>{result.reward > 0 ? 'أكملت النشاط وأضفنا النقاط إلى رصيدك.' : 'أجبت إجابات صحيحة. نقاط هذا النشاط حصلت عليها من قبل.'}</p>
        {item.badge && <p className="badge-line"><Award size={18} /> حصلت على وسام «{item.badge}»</p>}
        <button className="button" style={{ marginTop: 16 }} onClick={onClose}>رائع!</button>
      </div> : reading ? <div>
        <div className="slide-card" key={step}><p>{slides[step]}</p></div>
        <div className="player-nav"><span>{step + 1} / {slides.length}</span>
          <div>{step > 0 && <button className="button secondary small" onClick={() => setStep(step - 1)}><ArrowRight size={16} />السابق</button>}
            <button className="button small" onClick={() => setStep(step + 1)}>{step + 1 === slides.length ? 'إلى الأسئلة' : 'التالي'}<ArrowLeft size={16} /></button></div></div>
      </div> : question ? <div>
        {already && qIndex === 0 && <p className="hint">أكملت هذا النشاط من قبل. يمكنك المراجعة للمتعة!</p>}
        <p className="activity-question">{question.q}</p>
        <div className="answer-options" role="radiogroup" aria-label="الإجابات">{question.options.map((o, i) =>
          <button key={i} role="radio" aria-checked={picked === i} disabled={checked && right} className={`answer-option${picked === i ? ' selected' : ''}`} onClick={() => { setPicked(i); setChecked(false); }}><span>{i + 1}</span>{o}</button>)}</div>
        {checked && <div className={`activity-feedback${right ? '' : ' incorrect'}`} role="status" style={{ marginTop: 14 }}>{right ? <><b><Check size={16} /> إجابة صحيحة!</b> {question.explanation}</> : 'ليست هذه الإجابة. فكّر مرة أخرى وجرّب اختيارًا آخر!'}</div>}
        <div className="player-nav"><span>سؤال {qIndex + 1} من {item.questions.length}</span>
          {checked && right ? <button className="button small" disabled={saving} onClick={() => void next()}>{qIndex + 1 === item.questions.length ? 'أنهِ النشاط' : 'السؤال التالي'}<ArrowLeft size={16} /></button>
            : <button className="button small" disabled={picked === null} onClick={() => setChecked(true)}>تحقق من إجابتي</button>}</div>
      </div> : null}
    </DialogContent>
  </Dialog>;
}
