// Setup: sections on the left, rows on the right, like a printer's settings menu.
// The old screen ids (times, medicines, voice, dispenser, childlock, device) each open one section.
import { useRef, useState } from 'react';
import { Check, Clock, Lock, Mic, Pill, Users, Volume2, Wrench } from 'lucide-react';
import { Back, Btn, Switch, Status } from '@/components/ui-kit';
import { reminderVoices, reminderLine, reminderClip, dispenserSummary, slots, formatDoseTime, type ReminderVoiceId, type VoiceMessage } from '@/lib/meddispense';

type Person = { name: string; role: 'Caregiver' | 'Patient' };
type Props = {
  screen: string; go: (screen: string) => void; patient: string; people: Person[]; now: string;
  times: string[]; onTimes: (times: string[]) => void; medicines: string[]; onMedicines: (names: string[]) => void;
  voice: ReminderVoiceId; onVoice: (v: ReminderVoiceId) => void; jams: boolean[]; onJams: (j: boolean[]) => void; lockOn: boolean; onLock: (on: boolean) => void;
  caregiver: string; messages: VoiceMessage[]; onMessage: (message: Omit<VoiceMessage, 'id'>) => void;
};
// Speaks with the browser's voice. onEnd runs when it finishes (or at once when speech is not available).
export function speakReminder(text: string, onEnd?: () => void) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) { onEnd?.(); return false; }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  if (onEnd) utterance.onend = onEnd;
  window.speechSynthesis.speak(utterance);
  return true;
}
// One sound at a time: a new clip stops the one before it.
let current: HTMLAudioElement | null = null;
export function stopAudio() { current?.pause(); current = null; if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel(); }
// Plays a line in the default voice: its recorded clip when there is one, otherwise the browser's voice.
export function playLine(clip: string | undefined, text: string, onEnd?: () => void) {
  if (clip) playClip(`${import.meta.env.BASE_URL}voice/${clip}`, text, onEnd); else { stopAudio(); speakReminder(text, onEnd); }
}
export function playRecording(url: string, onEnd?: () => void) { stopAudio(); const audio = new Audio(url); current = audio; audio.onended = () => onEnd?.(); audio.play().catch(() => onEnd?.()); }
function playClip(src: string, fallback: string, onEnd?: () => void) {
  stopAudio();
  const audio = new Audio(src); current = audio;
  audio.onended = () => onEnd?.();
  audio.play().catch(() => { if (current === audio) speakReminder(fallback, onEnd); });
}
// The reminder in the chosen voice: the recorded sample clip when there is one, otherwise the browser's voice.
export function playReminder(voice: ReminderVoiceId, firstName: string, onEnd?: () => void) {
  const clip = reminderClip(voice, firstName, 'morning'), line = reminderLine(voice, firstName, 'morning');
  if (clip) playClip(`${import.meta.env.BASE_URL}voice/${clip}`, line, onEnd); else { stopAudio(); speakReminder(line, onEnd); }
  return Boolean(clip);
}
export function playMessage(message: VoiceMessage, onEnd?: () => void) {
  if (message.clip && !message.url) return playClip(`${import.meta.env.BASE_URL}voice/${message.clip}`, message.text, onEnd);
  stopAudio();
  if (message.url) { const audio = new Audio(message.url); current = audio; if (onEnd) audio.onended = onEnd; audio.play().catch(() => onEnd?.()); return; }
  speakReminder(message.text, onEnd);
}
const SECTIONS = [['device', 'People', Users], ['times', 'Dose times', Clock], ['medicines', 'Medicines', Pill], ['voice', 'Reminder voice', Volume2], ['dispenser', 'Dispenser check', Wrench], ['childlock', 'Child lock', Lock]] as const;

export default function Setup({ screen, go, patient, people, now, times, onTimes, medicines, onMedicines, voice, onVoice, jams, onJams, lockOn, onLock, caregiver, messages, onMessage }: Props) {
  const recorder = useRef<MediaRecorder | null>(null);
  const [recording, setRecording] = useState(false);
  const [timeDraft, setTimeDraft] = useState(times);
  const [medDraft, setMedDraft] = useState(medicines);
  const [status, setStatus] = useState('');
  const first = patient.split(' ')[0];
  const chosen = reminderVoices.find(v => v.id === voice) || reminderVoices[0];
  const line = reminderLine(voice, first, 'morning');
  const open = (id: string) => { setStatus(''); setTimeDraft(times); setMedDraft(medicines); go(id); };
  const saveTimes = () => { if (timeDraft.some(t => !t)) return setStatus('Please choose all three times.'); onTimes(timeDraft); setStatus('Dose times saved.'); };
  const saveMeds = () => { if (medDraft.some(n => !n.trim())) return setStatus('Please name each medicine.'); onMedicines(medDraft.map(n => n.trim())); setStatus('Medicine names saved.'); };
  const sender = caregiver.split(' ')[0];
  const send = (url?: string) => { onMessage({ from: sender, title: `A message from ${sender}`, when: `Today · ${now}`, text: `Hello ${first}, it is ${sender}. I hope you are having a good day.`, url, heard: false }); setStatus(`Message saved. It will play after ${first}’s next reminder.`); };
  const record = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [], r = new MediaRecorder(stream);
      r.ondataavailable = e => chunks.push(e.data);
      r.onstop = () => { stream.getTracks().forEach(t => t.stop()); setRecording(false); send(URL.createObjectURL(new Blob(chunks, { type: r.mimeType }))); };
      recorder.current = r; r.start(); setRecording(true); setStatus('');
    } catch { send(); setStatus('Microphone not available, so an example message was added.'); }
  };
  const action = screen === 'times' ? <Btn onClick={saveTimes}><Check /> Save</Btn>
    : screen === 'medicines' ? <Btn onClick={saveMeds}><Check /> Save</Btn>
    : screen === 'voice' ? <Btn onClick={() => setStatus(playReminder(voice, first) ? `Playing the ${voice === 'standard' ? 'standard' : `${chosen.name}`} sample voice.` : 'Playing with this computer’s voice. Sample clips exist for Margaret only.')}><Volume2 /> Play reminder</Btn>
    : screen === 'dispenser' ? <Btn onClick={() => setStatus(`Self-check done at ${now} · ${dispenserSummary(jams)}`)}>Run self-check</Btn>
    : screen === 'device' ? <Btn kind="nav" onClick={() => go('add')}>Add patient</Btn> : null;

  return <>
    <div className="hd-row"><Back onClick={() => go('caregiver')} /><h1>Setup</h1><span className="sp" />{status && <span className="note" role="status">{status}</span>}{action}</div>
    <div className="set">
      <div className="set-l">{SECTIONS.map(([id, label, Icon]) => <button type="button" key={id} className={screen === id ? 'on' : ''} onClick={() => open(id)}><Icon />{label}</button>)}</div>
      <div className="set-r scrolly">
        {screen === 'device' && people.map(person => <div className="srow" key={person.name}>{person.name}<span className="v">{person.role}{person.role === 'Caregiver' ? ' · PIN set' : ''}</span></div>)}
        {screen === 'times' && <>
          {slots.map((slot, i) => <label className="srow" key={slot}>{slot}<input aria-label={`${slot} dose time`} type="time" value={timeDraft[i]} onChange={e => setTimeDraft(timeDraft.map((t, j) => i === j ? e.target.value : t))} /></label>)}
          <div className="srow">Alert the caregiver after<span className="v">30 minutes</span></div>
        </>}
        {screen === 'medicines' && medDraft.map((name, i) => <label className="srow" key={i}>Chamber {String.fromCharCode(65 + i)}<input aria-label={`Medicine ${String.fromCharCode(65 + i)}`} value={name} maxLength={12} onChange={e => setMedDraft(medDraft.map((v, j) => j === i ? e.target.value : v))} /></label>)}
        {screen === 'voice' && <>
          {reminderVoices.map(v => <button type="button" key={v.id} className={`srow pick ${voice === v.id ? 'on' : ''}`} onClick={() => { onVoice(v.id); setStatus(''); }}>{v.label}<span className="v" style={{ color: 'inherit' }}>{voice === v.id ? `In use for ${first}` : v.id === 'standard' ? 'Built in' : 'Sample on file'}</span></button>)}
          <div className="srow" style={{ display: 'block', paddingTop: 12, paddingBottom: 12 }}>Morning reminder · {formatDoseTime(times[0])}<p className="note" style={{ fontWeight: 400, marginTop: 4 }}>“{line}”</p><p className="note" style={{ fontWeight: 400 }}>{chosen.sample} Sample voices stand in for the family; voice cloning is not connected in this demo.</p></div>
          <div className="srow">Message for {first}<span className="v">{messages.length} sent</span>{recording
            ? <Btn onClick={() => recorder.current?.stop()}>● Stop and send</Btn>
            : <Btn onClick={record}><Mic /> Record a message</Btn>}</div>
          <p className="note">A new message plays after {first}’s next reminder and is kept under Audio reminders on the dispenser and on {first}’s phone.</p>
        </>}
        {screen === 'dispenser' && <>
          <div className="srow"><Status tone={jams.some(Boolean) ? 'att' : 'ok'}>{dispenserSummary(jams)}</Status><span className="v">Last dose: 1 of 1 pills counted by laser gate</span></div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>{medicines.map((m, i) => <div className="srow" key={i}>{String.fromCharCode(65 + i)} · {m}{jams[i]
            ? <Btn className="sm" onClick={() => { onJams(jams.map((j, k) => k === i ? false : j)); setStatus(`Vibration ran · channel ${String.fromCharCode(65 + i)} clear`); }}>Clear jam</Btn>
            : <span className="v"><Status>Clear</Status></span>}</div>)}</div>
          <p className="note">Example readings. No dispenser connected.</p>
        </>}
        {screen === 'childlock' && <>
          <div className="srow">Child lock<Switch on={lockOn} onChange={onLock}>{lockOn ? 'On' : 'Off'}</Switch></div>
          <div className="srow">Pill door<span className="v">{lockOn ? 'Opens only after a dose has dropped' : 'Can be opened at any time'}</span></div>
          <div className="srow">Pill stock and settings<span className="v">Caregiver PIN or voice</span></div>
          <p className="note">Example setting. No lock connected.</p>
        </>}
      </div>
    </div>
  </>;
}
