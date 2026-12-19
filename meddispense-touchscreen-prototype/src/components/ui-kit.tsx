// Small building blocks of the touchscreen. Styles are in src/device.css.
import { useRef, useState, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';

// Button categories each have their own shape, so they can be told apart without reading:
// act = does something now (black pill), nav = goes somewhere (lime tile with arrow),
// quiet = back / cancel (pale pill), danger = risky (striped).
export type Kind = 'act' | 'nav' | 'quiet' | 'danger';
const kindClass: Record<Kind, string> = { act: 'b-act', nav: 'b-nav', quiet: 'b-quiet', danger: 'b-dan' };

export function Btn({ kind = 'act', children, onClick, disabled = false, className = '', label }: { kind?: Kind; children: ReactNode; onClick?: () => void; disabled?: boolean; className?: string; label?: string }) {
  return <button type="button" className={`btn ${kindClass[kind]} ${className}`} onClick={onClick} disabled={disabled} aria-label={label}>{children}</button>;
}
export function Switch({ on, onChange, children }: { on: boolean; onChange: (next: boolean) => void; children: ReactNode }) {
  return <button type="button" role="switch" aria-checked={on} className={`sw ${on ? 'on' : ''}`} onClick={() => onChange(!on)}>{children}<i /></button>;
}
export function Back({ onClick }: { onClick: () => void }) {
  return <button type="button" className="round" onClick={onClick} aria-label="Back"><ArrowLeft /></button>;
}
// Ring showing a share of 100. tone: ok = lime, att = orange, acc = light lime (on black cards).
export function Dial({ value, size = 48, tone = 'ok', children }: { value: number; size?: number; tone?: 'ok' | 'att' | 'acc'; children?: ReactNode }) {
  const r = size / 2 - 4, c = 2 * Math.PI * r;
  return <span className="dial" style={{ width: size, height: size, fontSize: Math.round(size * 0.28) }}>
    <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true"><circle className="tr" cx={size / 2} cy={size / 2} r={r} /><circle cx={size / 2} cy={size / 2} r={r} stroke={`var(--${tone})`} strokeDasharray={`${c * Math.max(0, Math.min(100, value)) / 100} ${c}`} /></svg>
    {children ?? value}
  </span>;
}
export function Status({ tone = 'ok', children }: { tone?: 'ok' | 'att' | 'off'; children: ReactNode }) {
  return <span className={`st ${tone === 'ok' ? '' : tone}`}>{children}</span>;
}
// 14-reading trend line with the usual range shaded.
export function Spark({ values, low = 76, high = 90 }: { values: readonly number[]; low?: number; high?: number }) {
  const y = (v: number) => (100 - v) * 1.4 - 8;
  return <svg className="spark" viewBox="0 0 280 64" preserveAspectRatio="none" aria-hidden="true">
    <rect x="0" y={y(high)} width="280" height={y(low) - y(high)} />
    <polyline points={values.map((v, i) => `${3 + i * (274 / (values.length - 1))},${y(v)}`).join(' ')} />
  </svg>;
}
export const initials = (name: string) => name.split(' ').map(word => word[0]).join('').slice(0, 2).toUpperCase();

// Records from the microphone into memory. onDone gets the recording's URL, or nothing when the microphone is not available.
export function useRecorder(onDone: (url?: string) => void) {
  const recorder = useRef<MediaRecorder | null>(null);
  const [recording, setRecording] = useState(false);
  const toggle = async () => {
    if (recording) { recorder.current?.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [], r = new MediaRecorder(stream);
      r.ondataavailable = e => chunks.push(e.data);
      r.onstop = () => { stream.getTracks().forEach(t => t.stop()); setRecording(false); onDone(URL.createObjectURL(new Blob(chunks, { type: r.mimeType }))); };
      recorder.current = r; r.start(); setRecording(true);
    } catch { onDone(); }
  };
  return { recording, toggle };
}
