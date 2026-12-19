// Phone app, used by caregivers and patients. It reads and changes the same state as the touchscreen,
// which is how the real app would behave: the phone and the dispenser stay in step over the home network.
// Layout from the phone swipe deck (2026-12-18): tab bar, "needs attention" home, dispenser status strip on every screen,
// QR pairing, hold-to-dispense, schedule by dose time, stock rows, voice recorded in the app, alerts tab,
// day-list patient home, lock-screen style reminder.
import { useRef, useState, type ReactNode } from 'react';
import { Bell, Cpu, Lock, Mic, Pill, Play, Users, Volume2, Wifi } from 'lucide-react';
import { Back, Btn, Dial, Spark, Status, Switch, useRecorder } from '@/components/ui-kit';
import AudioThread from '@/components/AudioThread';
import { adherence, cycleCount, dispenserSummary, formatDoseTime, overdueDose, reminderLine, reminderVoices, slots, wellbeingExamples, LOW_STOCK, type AudioUpdate, type DoseState, type ReminderVoiceId, type VoiceMessage, type WellbeingScenario } from '@/lib/meddispense';

type Alert = { name: string; slot: string; minutes: number };
export type Shared = {
  patients: string[]; patient: string; setPatient: (name: string) => void; caregiver: string; demoTime: string;
  times: string[]; savedTimes: string[]; upcoming: number; medicines: string[];
  schedules: Record<string, number[][]>; setSchedule: (name: string, grid: number[][]) => void;
  stocks: number[]; low: number[]; notifications: Alert[]; needsAttention: (name: string) => boolean;
  stateOf: (name: string, slot: number) => DoseState; dispense: (name: string) => void;
  wellbeing: Record<string, { scenario: WellbeingScenario; time: string; warning: boolean; reviewed: boolean; feeling: string }>;
  jams: boolean[]; lockOn: boolean; setLockOn: (on: boolean) => void;
  voiceOf: (name: string) => ReminderVoiceId; setVoice: (name: string, v: ReminderVoiceId) => void;
  messages: Record<string, VoiceMessage[]>; addMessage: (name: string, message: Omit<VoiceMessage, 'id'>) => void; hear: (name: string, message: VoiceMessage) => void;
  playReminder: (name: string) => void; playing: string;
  updates: Record<string, AudioUpdate[]>; openUpdate: (name: string, update: AudioUpdate) => void; sendUpdate: (name: string, url?: string) => void;
  preview: (message: VoiceMessage) => void; stop: () => void;
};
type Cat = 'doses' | 'schedule' | 'stock';
const letter = (i: number) => String.fromCharCode(65 + i);
const firstName = (name: string) => name.split(' ')[0];

function Frame({ title, children }: { title: string; children: ReactNode }) {
  return <div className="phone-col"><b>{title}</b><div className="phone-frame"><section className="md-ui phone-screen" aria-label={title}>{children}</section></div></div>;
}
function DeviceChip({ onClick }: { onClick?: () => void }) {
  return <button type="button" className="devchip" onClick={onClick}><Cpu size={18} />Dispenser<Status>Online</Status><span className="sp" /><span style={{ fontWeight: 400 }}>in step</span></button>;
}
function doseInfo(s: Shared, name: string, i: number) {
  const state = s.stateOf(name, i), scheduled = s.schedules[name]?.[i]?.some(count => count > 0);
  const late = scheduled && overdueDose(state, s.savedTimes[i], s.demoTime);
  return { cls: state === 'taken' ? 'done' : late ? 'miss' : state === 'dispensed' || (i === s.upcoming && scheduled) ? 'due' : '',
    text: !scheduled ? 'Nothing scheduled' : state === 'taken' ? 'Taken' : state === 'dispensed' ? 'In the cup' : late ? 'Not dispensed' : i === s.upcoming ? 'Up next' : 'Scheduled' };
}
const DoseRows = ({ s, name }: { s: Shared; name: string }) => <>{slots.map((slot, i) => { const d = doseInfo(s, name, i); return <div className={`drow ${d.cls}`} key={slot}><span className="t">{s.times[i]}</span><b>{slot}</b><span className="end sm">{d.text}</span></div>; })}</>;

// Press and hold for about a second, so pills are never dropped by a stray tap.
function HoldButton({ disabled, onDone, children }: { disabled: boolean; onDone: () => void; children: ReactNode }) {
  const [held, setHeld] = useState(0);
  const timer = useRef<number>();
  const stop = () => { window.clearInterval(timer.current); setHeld(0); };
  const start = () => { if (disabled) return; let n = 0; timer.current = window.setInterval(() => { n += 10; setHeld(n); if (n >= 100) { stop(); onDone(); } }, 90); };
  return <button type="button" className="btn b-act b-hold" disabled={disabled} onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onKeyDown={e => { if (e.key === 'Enter') onDone(); }}><i style={{ width: `${held}%` }} />{children}</button>;
}

export function CaregiverPhone({ s }: { s: Shared }) {
  const [tab, setTab] = useState<'today' | 'alerts' | 'audio' | 'device' | 'voice'>('today');
  const [open, setOpen] = useState(false);     // one patient's page
  const [cat, setCat] = useState<Cat | null>(null);
  const [pairing, setPairing] = useState(false);
  const [status, setStatus] = useState('');
  const recorder = useRef<MediaRecorder | null>(null);
  const [recording, setRecording] = useState(false);
  const p = s.patient, first = firstName(p), sender = firstName(s.caregiver);
  const grid = s.schedules[p] || slots.map(() => s.medicines.map(() => 0));
  const reading = s.wellbeing[p];
  const wellbeingNotices = Object.entries(s.wellbeing).filter(([, r]) => r.warning && !r.reviewed);
  const alerts = [...s.notifications.map(n => [n.name, `${n.slot} dose ${n.minutes} min overdue`] as const), ...wellbeingNotices.map(([name]) => [name, 'Face and voice differ from usual'] as const), ...s.low.map(i => ['Dispenser', `Chamber ${letter(i)} · ${s.medicines[i]} running low (${s.stocks[i]} left)`] as const)];
  const top = s.notifications[0];
  const freshAll = Object.values(s.updates).flat().filter(u => !u.heard).length;
  const go = (next: typeof tab) => { setTab(next); setOpen(false); setCat(null); setPairing(false); setStatus(''); };
  const openPatient = (name: string, c: Cat | null = null) => { s.setPatient(name); setTab('today'); setOpen(true); setCat(c); };
  const send = (url?: string) => { s.addMessage(p, { from: sender, title: `A message from ${sender}`, when: `Today · ${formatDoseTime(s.demoTime)}`, text: `Hello ${first}, it is ${sender}. I hope you are having a good day.`, url, heard: false }); setStatus(`Sent. It plays after ${first}’s next reminder.`); };
  const record = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [], r = new MediaRecorder(stream);
      r.ondataavailable = e => chunks.push(e.data);
      r.onstop = () => { stream.getTracks().forEach(t => t.stop()); setRecording(false); send(URL.createObjectURL(new Blob(chunks, { type: r.mimeType }))); };
      recorder.current = r; r.start(); setRecording(true); setStatus('');
    } catch { send(); setStatus('Microphone not available, so an example message was sent.'); }
  };

  let body: ReactNode;
  if (tab === 'today' && !open) body = <>
    <div className="ptop"><h1>Today</h1><span className="sp" /><span className="av">{s.caregiver.split(' ').map(w => w[0]).join('')}</span></div>
    <div className="pscr"><DeviceChip onClick={() => go('device')} />
      <button type="button" className={`card ${top ? 'feat' : ''}`} onClick={() => top ? openPatient(top.name, 'doses') : undefined}>
        <span style={{ display: 'flex', justifyContent: 'space-between' }}><span className="mut">Needs attention</span>{top && <span className="tag att">Now</span>}</span><div className="k">{alerts.length}</div>
        {top ? <><b>{top.name}</b><p className="mut sm">{top.slot} dose · {top.minutes} min overdue</p></> : <><b>{alerts.length ? alerts[0][0] : 'All doses on time'}</b><p className="mut sm">{alerts.length ? alerts[0][1] : 'Nothing needs you right now.'}</p></>}</button>
      <div className="prow"><div className="card lime"><span className="mut sm">Next dose</span><b style={{ fontSize: 22, display: 'block' }}>{s.upcoming < 0 ? 'Tomorrow' : s.times[s.upcoming]}</b></div>
        <button type="button" className="card" onClick={() => openPatient(p, 'stock')}><span className="mut sm">Pill stock</span><b style={{ fontSize: 19, display: 'block' }}>{s.low.length ? `${s.low.length} low` : 'All stocked'}</b></button></div>
      <span className="ph3">Patients</span>
      <div className="pchips">{s.patients.map(name => <button type="button" key={name} onClick={() => openPatient(name)}><Dial value={adherence(name)} size={40} tone={s.needsAttention(name) ? 'att' : 'ok'} />{firstName(name)}</button>)}</div>
    </div></>;
  else if (tab === 'today' && !cat) body = <>
    <div className="ptop"><Back onClick={() => setOpen(false)} /><h1>{first}</h1><span className="sp" /><Dial value={adherence(p)} tone={s.needsAttention(p) ? 'att' : 'ok'} /></div>
    <div className="pscr"><DeviceChip onClick={() => go('device')} />
      <div className="ptiles">
        <button type="button" className="card" onClick={() => setCat('doses')}><span className="mut sm">Doses</span><span><b style={{ fontSize: 19 }}>{slots.filter((_, i) => s.stateOf(p, i) === 'taken').length} of 3 taken</b><p className="sm"><Status tone={s.notifications.some(n => n.name === p) ? 'att' : 'ok'}>{s.notifications.some(n => n.name === p) ? 'Overdue' : 'On time'}</Status></p></span></button>
        <button type="button" className="card" onClick={() => setCat('schedule')}><span className="mut sm">Schedule</span><span><b style={{ fontSize: 19 }}>{grid.flat().reduce((a, b) => a + b, 0)} pills a day</b><p className="sm mut">3 dose times</p></span></button>
        <button type="button" className="card" onClick={() => setCat('stock')}><span className="mut sm">Stock</span><span><b style={{ fontSize: 19 }}>{s.low.length ? `${s.low.length} running low` : 'All stocked'}</b><p className="sm mut">Six chambers</p></span></button>
        <button type="button" className="card" onClick={() => go('audio')}><span className="mut sm">Audio updates</span><span><b style={{ fontSize: 19 }}>{(s.updates[p] || []).filter(u => !u.heard).length ? `${(s.updates[p] || []).filter(u => !u.heard).length} new` : reading?.warning ? 'To review' : 'Up to date'}</b><p className="sm mut">Daily chat and wellbeing</p></span></button>
      </div>
      <Btn kind="nav" onClick={() => go('audio')}>Send {first} a message</Btn>
    </div></>;
  else if (tab === 'today') body = <>
    <div className="ptop"><Back onClick={() => setCat(null)} /><h1>{cat === 'doses' ? 'Doses' : cat === 'schedule' ? 'Schedule' : 'Pill stock'}</h1><span className="sp" /><span className="mut">{first}</span></div>
    <div className="pscr">
      {cat === 'doses' && <><DoseRows s={s} name={p} /><HoldButton disabled={s.stateOf(p, 0) !== 'not-dispensed'} onDone={() => s.dispense(p)}><Pill /> Hold to dispense now</HoldButton><Btn kind="nav" onClick={() => setCat('schedule')}>Edit schedule</Btn></>}
      {cat === 'schedule' && <>{grid.map((row, r) => <div className="ptl" key={r}><span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><b style={{ fontSize: 17 }}>{s.times[r]}</b><span className="mut">{slots[r]}</span><span className="sp" /><span className="tag">{row.reduce((a, b) => a + b, 0)} pills</span></span>
        <span className="meds">{row.map((count, c) => <button type="button" key={c} className={`med ${count ? 'on' : ''}`} aria-label={`${slots[r]} ${s.medicines[c]}: ${count} pills`} onClick={() => s.setSchedule(p, grid.map((line, ri) => line.map((v, ci) => ri === r && ci === c ? cycleCount(v) : v)))}>{s.medicines[c]}<b>{count ? `×${count}` : '+'}</b></button>)}</span></div>)}
        <p className="note" style={{ textAlign: 'center' }}>Changes are sent to the dispenser straight away.</p></>}
      {cat === 'stock' && <>{s.medicines.map((m, i) => <div className="drow" key={i} style={{ ['--c' as string]: `var(--${s.stocks[i] < LOW_STOCK ? 'att' : 'ok'})`, background: 'var(--surf)' }}><b style={{ width: 104 }}>{letter(i)} · {m}</b><span className="conf"><i style={{ width: `${Math.min(100, s.stocks[i] / 0.6)}%` }} /></span><span className="sm" style={{ width: 30, textAlign: 'right' }}>{s.stocks[i]}</span></div>)}
        <div className="card"><b>Refill at the machine</b><p className="note">Pour the pills into the chamber, then tap +10 on the dispenser’s screen. The count here updates by itself.</p></div></>}
    </div></>;
  else if (tab === 'audio') { const feed = s.updates[p] || [], sentList = s.messages[p] || []; body = <>
    <div className="ptop"><h1>Audio updates</h1></div>
    <div className="pscr" style={{ overflow: 'hidden' }}>
      <div className="pchips" role="tablist" aria-label="Choose a patient">{s.patients.map(name => { const fresh = (s.updates[name] || []).filter(u => !u.heard).length; return <button type="button" role="tab" aria-selected={name === p} key={name} className={name === p ? 'sel' : ''} onClick={() => { s.setPatient(name); setStatus(''); }}><Dial value={adherence(name)} size={40} tone={s.needsAttention(name) ? 'att' : 'ok'} />{firstName(name)}{fresh > 0 && <span className="tag">{fresh} new</span>}</button>; })}</div>
      {status && <p className="note" role="status">{status}</p>}
      <AudioThread name={p} updates={feed} messages={sentList} playing={s.playing} onPlayUpdate={u => s.openUpdate(p, u)} onPlayMessage={s.preview} onStop={s.stop} recording={recording} onRecord={() => recording ? recorder.current?.stop() : record()} />
    </div></>; }
  else if (tab === 'alerts') body = <>
    <div className="ptop"><h1>Alerts</h1><span className="sp" />{alerts.length > 0 && <span className="tag att">{alerts.length} new</span>}</div>
    <div className="pscr">{alerts.length === 0 ? <div className="card"><Status>Nothing to report</Status></div> : alerts.map(([who, what], i) => <div className="card" key={i}><Status tone="att">{who}</Status><p style={{ marginTop: 4 }}>{what}</p></div>)}<p className="note">Simulated alerts. No messages are sent.</p></div></>;
  else if (tab === 'device' && pairing) body = <>
    <div className="ptop"><Back onClick={() => setPairing(false)} /><h1>Pair a phone</h1></div>
    <div className="pscr" style={{ textAlign: 'center', justifyContent: 'center', gap: 16 }}><div className="pqr" aria-hidden="true">{Array.from({ length: 81 }, (_, i) => <i key={i} className={((Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1 + 1) % 1 < 0.52 ? '' : 'o'} />)}</div>
      <div><h2>Point the camera at the code on the dispenser’s screen</h2><p className="mut" style={{ marginTop: 6 }}>The phone and the machine connect over the home Wi-Fi.</p></div><p className="note">Example. No pairing happens in this demo.</p></div></>;
  else if (tab === 'device') body = <>
    <div className="ptop"><h1>Dispenser</h1></div>
    <div className="pscr"><div className="card feat"><span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Wifi /><b>Online</b><span className="sp" /><span className="tag">Home Wi-Fi</span></span><p className="mut sm" style={{ marginTop: 8 }}>Changes made here reach the machine in seconds, and the machine reports back.</p></div>
      {[['Channels', dispenserSummary(s.jams)], ['Pill stock', s.low.length ? `${s.low.length} running low` : 'All stocked'], ['Next dose', s.upcoming < 0 ? 'Tomorrow' : s.times[s.upcoming]]].map(([a, b]) => <div className="drow" key={a} style={{ background: 'var(--surf)' }}><b>{a}</b><span className="end sm mut">{b}</span></div>)}
      <Switch on={s.lockOn} onChange={s.setLockOn}><span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Lock size={18} /> Child lock</span></Switch>
      <Btn kind="nav" onClick={() => setPairing(true)}>Pair another phone</Btn></div></>;
  else body = <>
    <div className="ptop"><h1>Voice</h1><span className="sp" /><span className="mut">for {first}</span></div>
    <div className="pscr"><div className="pchips">{s.patients.map(name => <button type="button" key={name} className={name === p ? 'sel' : ''} onClick={() => s.setPatient(name)}><Dial value={adherence(name)} size={40} tone={s.needsAttention(name) ? 'att' : 'ok'} />{firstName(name)}</button>)}</div><span className="ph3">Reminder voice</span>
      {reminderVoices.map(v => <button type="button" key={v.id} className={`drow ${s.voiceOf(p) === v.id ? 'due' : ''}`} style={s.voiceOf(p) === v.id ? undefined : { background: 'var(--surf)' }} onClick={() => s.setVoice(p, v.id)}><b>{v.label}</b><span className="end sm">{s.voiceOf(p) === v.id ? 'In use' : ''}</span></button>)}
      <Btn kind="quiet" onClick={() => s.playReminder(p)}><Volume2 /> Play the reminder</Btn>
      <p className="note">“{reminderLine(s.voiceOf(p), first, 'morning')}” Voice cloning is not connected in this demo.</p></div></>;

  const tabs: [typeof tab, string, typeof Users][] = [['today', 'Today', Users], ['alerts', 'Alerts', Bell], ['audio', 'Audio', Volume2], ['device', 'Dispenser', Cpu], ['voice', 'Voice', Mic]];
  return <Frame title={`Caregiver’s phone · ${s.caregiver}`}>{body}<nav className="ptabs">{tabs.map(([id, label, Icon]) => <button type="button" key={id} className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}><Icon size={21} />{label}{id === 'alerts' && alerts.length > 0 && <span className="cnt">{alerts.length}</span>}{id === 'audio' && freshAll > 0 && <span className="cnt">{freshAll}</span>}</button>)}</nav></Frame>;
}

export function PatientPhone({ s, name }: { s: Shared; name: string }) {
  const [tab, setTab] = useState<'today' | 'audio'>('today');
  const [dismissed, setDismissed] = useState(false);
  const first = firstName(name), inbox = s.messages[name] || [], unheard = inbox.filter(m => !m.heard).length;
  const ready = s.stateOf(name, 0) === 'dispensed';
  const voice = s.voiceOf(name), who = reminderVoices.find(v => v.id === voice)?.name;
  const next = s.upcoming;
  const [sent, setSent] = useState(false);
  const rec = useRecorder(url => { s.sendUpdate(name, url); setSent(true); });
  return <Frame title={`Patient’s phone · ${name}`}>
    {tab === 'today' ? <>
      <div className="ptop"><h1>Hi {first}</h1></div>
      <div className="pscr"><DeviceChip />
        <div className="card lime"><span className="mut sm">Next</span><b style={{ fontSize: 28, display: 'block', letterSpacing: '-.02em' }}>{ready ? 'Pills are ready' : next < 0 ? 'Done for today' : `${slots[next]} · ${s.times[next]}`}</b><span>{ready ? 'They are in the cup on your dispenser.' : 'Your dispenser will remind you.'}</span></div>
        <span className="ph3">Today</span><div className="pday"><DoseRows s={s} name={name} /></div>
        <Btn kind="nav" onClick={() => setTab('audio')}>Audio reminders{unheard ? ` · ${unheard} new` : ''}</Btn></div></>
    : <>
      <div className="ptop"><div><h1>Audio reminders</h1><span className="mut sm">Messages and stories from your family</span></div></div>
      <div className="pscr">{inbox.map(m => <div className={`drow ${m.heard ? '' : 'due'}`} key={m.id} style={{ minHeight: 64, background: m.heard ? 'var(--surf)' : undefined }}><button type="button" className="round" aria-label={`Play ${m.title}`} onClick={() => s.hear(name, m)}><Play /></button><div><b style={{ fontSize: 15 }}>{m.title}</b><p className="sm">{m.from} · {m.when}</p></div><span className="end">{m.heard ? <span className="sm mut">Saved</span> : <span className="tag">New</span>}</span></div>)}
        <div className="card lime" style={{ display: 'grid', gap: 12 }}><b style={{ fontSize: 18 }}>Send them an update to let them know you’re thinking of them!</b><Btn onClick={rec.toggle}><Mic /> {rec.recording ? 'Stop and send' : 'Record an update'}</Btn></div>
        <p className="note" role="status">{s.playing || (sent ? 'Sent to your caregiver.' : 'Messages from your family play after your dose reminder and are saved here.')}</p></div></>}
    <nav className="ptabs">{([['today', 'Today', Pill], ['audio', 'Audio reminders', Volume2]] as const).map(([id, label, Icon]) => <button type="button" key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}><Icon size={21} />{label}{id === 'audio' && unheard > 0 && <span className="cnt">{unheard}</span>}</button>)}</nav>
    {ready && !dismissed && <div className="plock" role="alert"><div className="clk">{formatDoseTime(s.savedTimes[0]).split(' ')[0]}</div>
      <div className="pnotif"><span className="sm" style={{ opacity: 0.7, display: 'flex', gap: 6, alignItems: 'center' }}><Pill size={16} /> MedDispense · now</span><b style={{ fontSize: 19 }}>Your morning pills are ready</b><span>“{reminderLine(voice, first, 'morning')}”</span>
        <div className="prow"><Btn className="lime" onClick={() => s.playReminder(name)}><Volume2 /> {voice === 'standard' ? 'Play' : `Play ${who}`}</Btn><Btn kind="quiet" onClick={() => setDismissed(true)}>Open</Btn></div></div></div>}
  </Frame>;
}
