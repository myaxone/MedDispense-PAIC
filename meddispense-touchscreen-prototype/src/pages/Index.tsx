import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { AudioLines, Bell, Boxes, CalendarDays, Check, Lock, LogOut, Mic, Pill, Play, Plus, Settings, Users, Volume2, Wifi, X } from 'lucide-react';
import Wellbeing from '@/components/Wellbeing';
import Setup, { playReminder as playVoice, playMessage, playLine, playRecording, stopAudio } from '@/components/Setup';
import { CaregiverPhone, PatientPhone, type Shared } from '@/components/Phone';
import HowItWorks from '@/components/HowItWorks';
import AudioThread from '@/components/AudioThread';
import { Back, Btn, Dial, Status, Switch, initials, useRecorder } from '@/components/ui-kit';
import { validPin, validatePerson, cupResult, cupReadings, voiceUnlocked, cycleCount, lowStock, nextDose, waitLabel, adherence, messageToPlay, initialMessages, chatScript, chatClip, chatMemory, chatUpdate, initialUpdates, initialMedicines, initialSchedule, slots, formatDoseTime, colors, measurements, requiresPin, overdueDose, timeMinutes, wellbeingWarning, wellbeingExamples, reminderVoices, reminderLine, initialJams, dispenserSummary, pillDoorLocked, LOW_STOCK, type ReminderVoiceId, type DoseState, type CupAnswer, type WellbeingScenario, type VoiceMessage, type AudioUpdate } from '@/lib/meddispense';

type Person = { name: string; role: 'Caregiver' | 'Patient' };
type Cat = 'doses' | 'schedule' | 'stock' | 'wellbeing';
const screenNames = [
  ['welcome', 'Hospital · welcome'],
  ['signin', '1. Sign in'], ['pin', '2. PIN pad'], ['voice-unlock', '2. Voice sign-in'], ['caregiver', '3. Caregiver home'],
  ['add', '4. Add patient'], ['schedule', '5. Edit schedule'], ['stock', '6. Pill stock'],
  ['missed', '7. Missed doses'], ['waiting', '8. Patient · waiting'], ['alarm', '9. Patient · reminder'],
  ['result', '10. Pill cup · empty'], ['result-full', '10. Pill cup · not empty'], ['result-missing', '10. Pill cup · no cup'], ['done', '11. Patient · done'],
  ['chat', 'Patient · daily chat'], ['audio', 'Patient · audio reminders'], ['new', 'New caregiver'], ['notifications', 'Caregiver · alerts'],
  ['device', 'Setup · people'], ['times', 'Setup · dose times'], ['medicines', 'Setup · medicines'], ['voice', 'Setup · reminder voice and messages'], ['dispenser', 'Setup · dispenser check'], ['childlock', 'Setup · child lock'],
  ['updates', 'Caregiver · audio updates'], ['wellbeing-history', 'Caregiver · wellbeing history'], ['wellbeing-warning', 'Caregiver · wellbeing warning'], ['wellbeing-log', 'Caregiver · interaction details'],
];
const SETUP = ['device', 'times', 'medicines', 'voice', 'dispenser', 'childlock'];
const CARE = ['caregiver', 'add', 'schedule', 'stock', 'missed', 'notifications', ...SETUP, 'updates', 'wellbeing-history', 'wellbeing-warning', 'wellbeing-log'];
const CATS: [Cat, string][] = [['doses', 'Doses'], ['schedule', 'Schedule'], ['stock', 'Stock'], ['wellbeing', 'Wellbeing']];
const initialPeople: Person[] = [{ name: 'Sarah Miller', role: 'Caregiver' }, { name: 'James Wilson', role: 'Caregiver' }, { name: 'Margaret Ellis', role: 'Patient' }, { name: 'Robert Chen', role: 'Patient' }];
const copyGrid = () => initialSchedule.map(row => [...row]);
const letter = (i: number) => String.fromCharCode(65 + i);

export default function Index() {
  const [screen, setScreen] = useState('welcome');
  const [view, setView] = useState<'demo' | 'phone' | 'how'>(() => typeof window !== 'undefined' && window.location.hash === '#how' ? 'how' : typeof window !== 'undefined' && window.location.hash === '#phone' ? 'phone' : 'demo');
  const [tokens, setTokens] = useState(false);
  const [people, setPeople] = useState(initialPeople);
  const [chosen, setChosen] = useState<Person>(initialPeople[0]);
  const [patient, setPatient] = useState('Margaret Ellis');
  const [caregiver, setCaregiver] = useState('Sarah Miller');
  const [pin, setPin] = useState('');
  const [voiceTried, setVoiceTried] = useState(false);
  const [voiceMatch, setVoiceMatch] = useState('match');
  const [notice, setNotice] = useState('');
  const [fullName, setFullName] = useState('');
  const [newPin, setNewPin] = useState('');
  const [again, setAgain] = useState('');
  const [medicines, setMedicines] = useState(initialMedicines);
  const [savedTimes, setSavedTimes] = useState(['08:00', '12:00', '20:00']);
  const [schedules, setSchedules] = useState<Record<string, number[][]>>({ 'Margaret Ellis': copyGrid(), 'Robert Chen': copyGrid() });
  const [scheduleDraft, setScheduleDraft] = useState(copyGrid);
  const [stocks, setStocks] = useState([42, 28, 56, 18, 35, 12]);
  const [doseStates, setDoseStates] = useState<Record<string, DoseState[]>>({});
  const [demoTime, setDemoTime] = useState('07:45');
  const [side, setSide] = useState<Cat | null>(null);
  const [wellbeingScenario, setWellbeingScenario] = useState<WellbeingScenario>('review');
  const [wellbeingBack, setWellbeingBack] = useState('waiting');
  const [wellbeingReadings, setWellbeingReadings] = useState<Record<string, { scenario: WellbeingScenario; time: string; reviewed: boolean; warning: boolean; feeling: string }>>({});
  const [voices, setVoices] = useState<Record<string, ReminderVoiceId>>({});
  const [messages, setMessages] = useState(initialMessages);
  const [playing, setPlaying] = useState('');
  const [updates, setUpdates] = useState(initialUpdates);
  const [chatStep, setChatStep] = useState(0);
  const [chatOpen, setChatOpen] = useState(false);
  const [jams, setJams] = useState(initialJams);
  const [lockOn, setLockOn] = useState(true);
  const [answer, setAnswer] = useState<CupAnswer>('empty');
  const [checkAnswer, setCheckAnswer] = useState<CupAnswer>('empty');

  const times = savedTimes.map(formatDoseTime);
  const patients = people.filter(p => p.role === 'Patient');
  const first = patient.split(' ')[0];
  const voice = voices[patient] || 'emily';
  const voiceName = reminderVoices.find(v => v.id === voice)?.name;
  const cup = cupReadings[answer];
  const inbox = messages[patient] || [];
  const unheard = inbox.filter(m => !m.heard).length;
  const stateOf = (name: string, slot: number): DoseState => doseStates[name]?.[slot] || 'not-dispensed';
  const dose = stateOf(patient, 0);
  const wellbeingAlerts = Object.entries(wellbeingReadings).filter(([, reading]) => reading.warning && !reading.reviewed);
  const low = lowStock(stocks);
  const notifications = patients.flatMap(p => savedTimes.flatMap((scheduled, i) => {
    const state = stateOf(p.name, i);
    if (!(schedules[p.name]?.[i]?.some(count => count > 0)) || !overdueDose(state, scheduled, demoTime)) return [];
    return [{ name: p.name, slot: slots[i], scheduled, state, minutes: timeMinutes(demoTime) - timeMinutes(scheduled) }];
  }));
  const upcoming = nextDose(savedTimes, demoTime);
  const needsAttention = (name: string) => notifications.some(n => n.name === name) || wellbeingAlerts.some(([n]) => n === name);

  function showView(next: 'demo' | 'phone' | 'how') { stopAudio(); setView(next); window.history.replaceState(null, '', next === 'demo' ? window.location.pathname + window.location.search : `#${next}`); window.scrollTo(0, 0); }
  function setPatientDose(name: string, state: DoseState) {
    setDoseStates(previous => ({ ...previous, [name]: [state, ...(previous[name]?.slice(1) || ['not-dispensed', 'not-dispensed'])] }));
  }
  function go(next: string) {
    setNotice(''); setTokens(false);
    if (next === 'schedule') setScheduleDraft((schedules[patient] || copyGrid()).map(row => [...row]));
    if (next === 'add' || next === 'new') { setFullName(''); setNewPin(''); setAgain(''); }
    if (next === 'pin') setPin('');
    if (next === 'voice-unlock') setVoiceTried(false);
    if (next !== 'caregiver') setSide(null);
    setScreen(next);
  }
  function jump(next: string) {
    if (next.startsWith('wellbeing')) {
      setWellbeingBack(['wellbeing-history', 'wellbeing-warning', 'wellbeing-log'].includes(next) ? 'caregiver' : 'waiting');
      if (['wellbeing-result', 'wellbeing-warning', 'wellbeing-log'].includes(next)) {
        const scenario = next === 'wellbeing-warning' ? 'review' : wellbeingScenario;
        if (next === 'wellbeing-warning') setWellbeingScenario('review');
        setWellbeingReadings(previous => ({ ...previous, [patient]: { scenario, time: formatDoseTime(demoTime), reviewed: false, warning: wellbeingWarning(scenario, true, true), feeling: wellbeingExamples[scenario].feeling } }));
      }
    }
    if (['waiting', 'alarm', 'result', 'result-full', 'result-missing', 'done', 'audio'].includes(next)) {
      setPatient('Margaret Ellis');
      if (next !== 'audio') {
        setPatientDose('Margaret Ellis', next === 'waiting' ? 'not-dispensed' : next === 'done' || next === 'result' ? 'taken' : 'dispensed');
        setDemoTime(next === 'waiting' ? '07:45' : next === 'done' || next === 'result' ? '08:05' : '08:00');
        setAnswer(next === 'result-full' ? 'has_pills' : next === 'result-missing' ? 'no_container' : 'empty');
      }
    }
    if (next === 'chat') { setPatient('Margaret Ellis'); setPatientDose('Margaret Ellis', 'taken'); setDemoTime('08:05'); setChatOpen(false); }
    if (next === 'updates') setWellbeingBack('caregiver');
    if ((next === 'pin' || next === 'voice-unlock') && !requiresPin(chosen.role)) setChosen(people.find(p => p.role === 'Caregiver') || initialPeople[0]);
    go(next);
  }
  function signInChosen() {
    if (chosen.role === 'Caregiver') { setCaregiver(chosen.name); go('caregiver'); } else { setPatient(chosen.name); go('waiting'); }
  }
  function savePerson() {
    const role = screen === 'new' ? 'Caregiver' : 'Patient';
    const error = validatePerson(fullName, newPin, again, role);
    if (error) { setNotice(error); return; }
    if (people.some(p => p.name.toLowerCase() === fullName.trim().toLowerCase())) { setNotice('That name is already listed. Please use a different name.'); return; }
    const name = fullName.trim();
    setPeople([...people, { name, role }]);
    if (role === 'Patient') { setPatient(name); setSchedules({ ...schedules, [name]: Array.from({ length: 3 }, () => Array(6).fill(0)) }); }
    go(role === 'Caregiver' ? 'signin' : 'caregiver'); setNotice(`${name} added.`);
  }
  function checkCup() { stopAudio(); setPlaying(''); setAnswer(checkAnswer); setPatientDose(patient, cupResult(dose, checkAnswer)); go(cupReadings[checkAnswer].screen); }
  function openWellbeing(caregiverView: boolean) { setWellbeingBack(caregiverView ? 'caregiver' : screen); go(caregiverView ? 'wellbeing-history' : 'wellbeing'); }
  function openSide(name: string, cat: Cat) { setPatient(name); setSide(cat); }

  // ---------- audio: the reminder plays by itself when the alarm goes off, then the newest unheard message ----------
  function hearFor(name: string, message: VoiceMessage) {
    setPlaying(`Playing “${message.title}” from ${message.from}`);
    setMessages(previous => ({ ...previous, [name]: (previous[name] || []).map(m => m.id === message.id ? { ...m, heard: true } : m) }));
    playMessage(message, () => setPlaying(''));
  }
  const hear = (message: VoiceMessage) => hearFor(patient, message);
  function playReminderFor(name: string, withMessage: boolean, thenChat = false) {
    const v = voices[name] || 'emily', who = v === 'standard' ? 'the reminder' : `${reminderVoices.find(x => x.id === v)?.name}’s reminder`;
    setPlaying(`Playing ${who}`);
    playVoice(v, name.split(' ')[0], () => { const next = withMessage ? messageToPlay(messages[name]) : undefined; if (next) { setPlaying(`Playing “${next.title}” from ${next.from}`); setMessages(previous => ({ ...previous, [name]: (previous[name] || []).map(m => m.id === next.id ? { ...m, heard: true } : m) })); playMessage(next, () => thenChat ? sayChat(0) : setPlaying('')); } else if (thenChat) sayChat(0); else setPlaying(''); });
  }
  const playReminder = (withMessage: boolean) => playReminderFor(patient, withMessage, withMessage);
  // Daily chat: the default voice asks about the patient's day while the pills drop. The wellbeing reading comes from it.
  const script = chatScript(first);
  function sayChat(step: number) { setChatOpen(true); setChatStep(step); setPlaying(script[step].ai); playLine(chatClip(first, step), script[step].ai, () => setPlaying('')); }
  function finishChat() {
    stopAudio(); setPlaying(''); setChatOpen(false);
    const at = formatDoseTime(demoTime);
    setUpdates(previous => ({ ...previous, [patient]: [{ ...chatUpdate(wellbeingScenario, `Today · ${at}`), id: Date.now() }, ...(previous[patient] || [])] }));
    setWellbeingReadings(previous => ({ ...previous, [patient]: { scenario: wellbeingScenario, time: at, reviewed: false, warning: wellbeingWarning(wellbeingScenario, true, true), feeling: wellbeingExamples[wellbeingScenario].feeling } }));
    go('done');
  }
  function sendUpdate(name: string, url?: string) {
    const who = name.split(' ')[0];
    setUpdates(previous => ({ ...previous, [name]: [{ id: Date.now(), kind: 'update', title: `An update from ${who}`, when: `Today · ${formatDoseTime(demoTime)}`, length: 'Voice note', summary: url ? 'Recorded on the dispenser or phone.' : 'Example update (microphone not available).', url, heard: false }, ...(previous[name] || [])] }));
    setNotice('Sent to your caregiver.');
  }
  function openUpdate(name: string, update: AudioUpdate) {
    setUpdates(previous => ({ ...previous, [name]: (previous[name] || []).map(u => u.id === update.id ? { ...u, heard: true } : u) }));
    setPlaying(`Playing “${update.title}”`);
    const who = name.split(' ')[0];
    if (update.url) playRecording(update.url, () => setPlaying('')); else playLine(chatClip(who, 0), chatScript(who)[0].ai, () => setPlaying(''));
  }
  const recorder = useRecorder(url => sendUpdate(patient, url));
  // A caregiver listening to a message they sent does not mark it as heard by the patient.
  function previewMessage(message: VoiceMessage) { setPlaying(`Playing “${message.title}”`); playMessage(message, () => setPlaying('')); }
  const caregiverRecorder = useRecorder(url => { const sender = caregiver.split(' ')[0]; addMessage(patient, { from: sender, title: `A message from ${sender}`, when: `Today · ${formatDoseTime(demoTime)}`, text: `Hello ${first}, it is ${sender}. I hope you are having a good day.`, url, heard: false }); setNotice(`Sent. It plays after ${first}’s next reminder.`); });
  const feed = updates[patient] || [];
  const newUpdates = Object.values(updates).flat().filter(u => !u.heard).length;
  const addMessage = (name: string, message: Omit<VoiceMessage, 'id'>) => setMessages(previous => ({ ...previous, [name]: [{ ...message, id: Date.now() }, ...(previous[name] || [])] }));
  const shared: Shared = {
    patients: patients.map(p => p.name), patient, setPatient, caregiver, demoTime, times, savedTimes, upcoming, medicines,
    schedules, setSchedule: (name, grid) => setSchedules(previous => ({ ...previous, [name]: grid })), stocks, low, notifications, needsAttention,
    stateOf, dispense: name => setPatientDose(name, 'dispensed'), wellbeing: wellbeingReadings, jams, lockOn, setLockOn,
    voiceOf: name => voices[name] || 'emily', setVoice: (name, v) => setVoices(previous => ({ ...previous, [name]: v })),
    messages, addMessage, hear: hearFor, playReminder: name => playReminderFor(name, false), playing, updates, openUpdate, sendUpdate, preview: previewMessage, stop: () => { stopAudio(); setPlaying(''); },
  };
  useEffect(() => {
    if (screen === 'alarm' && view === 'demo') playReminder(true);
    if (screen === 'chat' && view === 'demo' && !chatOpen) sayChat(0);
    // only when the alarm screen opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  // ---------- screens ----------
  const care = CARE.includes(screen);
  const patientDone = screen === 'done';
  const shownDose: DoseState = patientDone ? 'taken' : dose;
  const waitSlot = patientDone ? 1 : 0;
  const waitMinutes = Math.max(0, timeMinutes(savedTimes[waitSlot]) - timeMinutes(demoTime));
  const [clockTime, clockHalf] = formatDoseTime(demoTime).split(' ');

  const statusBar = <div className="sbar">
    <span>{formatDoseTime(demoTime)}</span>
    <span className="next"><Pill aria-hidden="true" />{upcoming < 0 ? 'No more doses today' : `Next dose ${times[upcoming]}`}</span>
    <span className="sp" />
    {care && low.length > 0 && <Status tone="att">{low.length} low</Status>}
    {lockOn && <Lock aria-label="Child lock on" />}<Wifi aria-hidden="true" />
  </div>;

  const railItems: [string, string, typeof Users, boolean][] = [
    ['caregiver', 'Patients', Users, ['caregiver', 'add', 'missed', 'wellbeing-history', 'wellbeing-warning', 'wellbeing-log'].includes(screen)],
    ['stock', 'Pill stock', Boxes, screen === 'stock'], ['schedule', 'Schedule', CalendarDays, screen === 'schedule'],
    ['notifications', 'Alerts', Bell, screen === 'notifications'], ['updates', 'Audio updates', AudioLines, screen === 'updates'], ['times', 'Setup', Settings, SETUP.includes(screen)],
  ];
  const rail = <nav className="rail" aria-label="Sections">
    {railItems.map(([id, label, Icon, on]) => <button type="button" key={id} className={on ? 'on' : ''} aria-label={label} aria-current={on ? 'page' : undefined} onClick={() => go(id)}><Icon />{id === 'updates' && newUpdates > 0 && <span className="rdot">{newUpdates}</span>}{id === 'notifications' && notifications.length > 0 && <span className="rdot">{notifications.length}</span>}</button>)}
    <span className="sp" /><button type="button" aria-label="Sign out" onClick={() => go('signin')}><LogOut /></button>
  </nav>;

  function doseRow(name: string, i: number) {
    const state = stateOf(name, i), scheduled = schedules[name]?.[i]?.some(count => count > 0);
    const late = scheduled && overdueDose(state, savedTimes[i], demoTime);
    const cls = state === 'taken' ? 'done' : late ? 'miss' : state === 'dispensed' || (i === upcoming && scheduled) ? 'due' : '';
    const text = !scheduled ? 'Nothing scheduled' : state === 'taken' ? 'Taken' : state === 'dispensed' ? (late ? 'In the cup, not taken' : 'In the cup') : late ? 'Not dispensed' : i === upcoming ? 'Up next' : 'Scheduled';
    return <div className={`drow ${cls}`} key={i}><span className="t">{times[i]}</span><b>{slots[i]}</b><span className="end sm">{text}</span></div>;
  }
  function sideColumn() {
    if (!side) return null;
    const reading = wellbeingReadings[patient], grid = schedules[patient] || [];
    const used = medicines.map((m, i) => [m, i] as const).filter(([, i]) => grid.some(row => row[i] > 0));
    return <aside className="side" aria-label={`${patient} details`}>
      <div className="side-h"><Dial value={adherence(patient)} tone={needsAttention(patient) ? 'att' : 'ok'} /><div><h2>{patient}</h2><span className="note">Doses taken this week (example)</span></div><button type="button" className="x" aria-label="Close" onClick={() => setSide(null)}><X /></button></div>
      <div className="seg" role="tablist">{CATS.map(([id, label]) => <button type="button" role="tab" aria-selected={side === id} key={id} className={side === id ? 'on' : ''} onClick={() => setSide(id)}>{label}</button>)}</div>
      <div className="side-b">
        {side === 'doses' && <>{slots.map((_, i) => doseRow(patient, i))}
          <div className="acts"><Btn disabled={dose !== 'not-dispensed'} onClick={() => setPatientDose(patient, 'dispensed')}><Pill /> Dispense now</Btn><Btn kind="nav" onClick={() => go('missed')}>Missed doses</Btn><Btn kind="nav" onClick={() => go('schedule')}>Edit schedule</Btn><Switch on={lockOn} onChange={setLockOn}>Child lock</Switch></div></>}
        {side === 'schedule' && <>{slots.map((slot, i) => <div className="drow" key={slot}><span className="t">{times[i]}</span><b>{slot}</b><span className="end sm mut">{(grid[i] || []).map((count, m) => count ? `${medicines[m]} ×${count}` : '').filter(Boolean).join(' · ') || 'No pills'}</span></div>)}
          <div className="acts"><Btn kind="nav" onClick={() => go('schedule')}>Edit schedule</Btn><Btn kind="nav" onClick={() => go('times')}>Dose times</Btn></div></>}
        {side === 'stock' && <>{used.length === 0 && <p className="note">No medicines scheduled for {first} yet.</p>}
          {used.slice(0, 4).map(([m, i]) => <div className="drow" key={i} style={{ ['--c' as string]: `var(--${stocks[i] < LOW_STOCK ? 'att' : 'ok'})` }}><b style={{ width: 110 }}>{letter(i)} · {m}</b><span className="conf"><i style={{ width: `${Math.min(100, stocks[i] / 0.6)}%` }} /></span><span className="sm" style={{ width: 62, textAlign: 'right' }}>{stocks[i]} left</span></div>)}
          <div className="acts"><Btn kind="nav" onClick={() => go('stock')}>All six chambers</Btn></div></>}
        {side === 'wellbeing' && <>
          <div className="drow" style={{ minHeight: 84 }}>{reading ? <Dial value={wellbeingExamples[reading.scenario].score} size={64} tone={reading.warning ? 'att' : 'ok'}>{reading.scenario === 'unclear' ? '?' : undefined}</Dial> : null}<div><b>{reading ? wellbeingExamples[reading.scenario].title : 'No check yet this session'}</b><p className="note">{reading ? `Today · ${reading.time} · ${reading.feeling}` : 'A reading appears after the patient’s daily chat.'}</p></div></div>
          <p className="note">Example signals, not a medical assessment.</p>
          <div className="acts"><Btn kind="nav" onClick={() => openWellbeing(true)}>History</Btn><Btn kind="nav" onClick={() => go('updates')}>Audio updates{feed.some(u => !u.heard) ? ' · new' : ''}</Btn></div></>}
      </div>
    </aside>;
  }

  function main() {
    if (screen === 'welcome') return <div className="welcome">
      <span className="shape" style={{ width: 300, height: 300, right: -70, top: -90, background: 'var(--feat)' }} /><span className="shape" style={{ width: 190, height: 190, right: 150, top: 150, background: 'var(--surf)' }} /><span className="shape" style={{ width: 90, height: 90, right: 60, bottom: 40, background: 'var(--att)' }} />
      <b style={{ position: 'relative', fontSize: 20 }}>MedDispense</b>
      <div style={{ position: 'relative', display: 'grid', gap: 24, justifyItems: 'start' }}><h1>Hospital</h1><Btn onClick={() => go('signin')}><span style={{ padding: '0 30px', fontSize: 20 }}>Proceed</span></Btn></div>
    </div>;

    if (screen === 'signin') return <>
      <div className="hd-row"><div><h1>Who is here?</h1><span className="mut">Tap your name</span></div><span className="sp" />{notice && <Status>{notice}</Status>}<Btn kind="quiet" onClick={() => go('new')}><Plus /> New caregiver</Btn></div>
      <div className="car">{people.map(person => { const cg = requiresPin(person.role); return <button type="button" key={person.name} className={`person ${cg ? 'cg' : ''}`} onClick={() => { setChosen(person); if (cg) go('pin'); else { setPatient(person.name); go('waiting'); } }}>
        {cg && <Lock className="lk" aria-hidden="true" />}<span className="av">{initials(person.name)}</span><b>{person.name}</b><span className="mut">{person.role} · {cg ? 'PIN or voice' : 'tap to start'}</span></button>; })}</div>
    </>;

    if (screen === 'pin') return <>
      <div className="hd-row"><Back onClick={() => go('signin')} /><h1>{chosen.name}</h1><span className="mut">{chosen.role}</span></div>
      <div className="auth">
        <div><span className="mut">Enter your PIN</span><span className="pins" aria-label={`${pin.length} digits entered`}>{Array.from({ length: 6 }, (_, i) => <i className={i < pin.length ? 'on' : ''} key={i} />)}</span><span className="note">4 to 6 numbers</span><span className="sp" />
          <Btn kind="nav" onClick={() => go('voice-unlock')}><span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Mic /> Use my voice</span></Btn><Btn disabled={!validPin(pin)} onClick={signInChosen}>Sign in</Btn></div>
        <div className="pad">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => <button type="button" key={n} onClick={() => setPin((pin + n).slice(0, 6))}>{n}</button>)}<button type="button" className="wide" onClick={() => setPin('')}>Clear</button><button type="button" onClick={() => setPin((pin + '0').slice(0, 6))}>0</button><button type="button" className="wide" onClick={() => setPin(pin.slice(0, -1))}>Delete</button></div>
      </div>
    </>;

    if (screen === 'voice-unlock') { const ok = voiceMatch === 'match'; return <>
      <div className="hd-row"><Back onClick={() => go('pin')} /><h1>{chosen.name}</h1><span className="mut">Sign in by voice</span><span className="sp" /><Btn kind="quiet" onClick={() => go('pin')}>Use PIN instead</Btn></div>
      <div className="center"><div role="status">
        <span className={`mic ${!voiceTried ? '' : ok ? 'okk' : 'no'}`}>{voiceTried && ok ? <Check size={48} /> : <Mic size={48} />}</span>
        <div><h1>{!voiceTried ? `Say “MedDispense, it’s ${chosen.name.split(' ')[0]}”` : ok ? 'Voice recognised' : 'Voice not recognised'}</h1><p className="mut" style={{ marginTop: 6 }}>{!voiceTried ? 'Tap Start listening, then speak.' : ok ? `This matches ${chosen.name}’s saved voice.` : 'This voice does not match. Please use your PIN.'}</p></div>
        {voiceUnlocked(voiceTried, ok) ? <Btn onClick={signInChosen}><Check /> Continue</Btn> : <Btn onClick={() => setVoiceTried(true)}><Mic /> {voiceTried ? 'Try again' : 'Start listening'}</Btn>}
        <span className="note">Example result. No microphone or voice matching is connected.</span>
      </div></div>
    </>; }

    if (screen === 'caregiver') { const firstAlert = notifications[0]; return <>
      <div className="strip" aria-label="Patients">{patients.map(p => <button type="button" key={p.name} className={`chipp ${side && patient === p.name ? 'sel' : ''}`} onClick={() => openSide(p.name, side || 'doses')}><Dial value={adherence(p.name)} size={42} tone={needsAttention(p.name) ? 'att' : 'ok'} />{p.name}</button>)}
        <button type="button" className="chipp add" onClick={() => go('add')}><Plus /> Add patient</button></div>
      <div className="gl">
        <button type="button" className={`card big ${firstAlert ? 'feat' : ''}`} onClick={() => firstAlert ? openSide(firstAlert.name, 'doses') : go('missed')}>
          <span className="top"><span className="mut">Overdue doses</span>{firstAlert && <span className="tag att">Now</span>}</span><span className="k" role="status" aria-live="polite">{notifications.length}</span>
          <span>{firstAlert ? <><b>{firstAlert.name}</b><p className="mut sm">{firstAlert.slot} dose · {firstAlert.minutes} min overdue</p></> : <><b>All doses on time</b><p className="mut sm">Hello {caregiver.split(' ')[0]}. {notice || 'Nothing needs you right now.'}</p></>}</span></button>
        <button type="button" className="card lime" onClick={() => go('schedule')}><span className="mut">Next dose</span><span><b className="v">{upcoming < 0 ? 'Tomorrow' : times[upcoming]}</b><span className="sm">{upcoming < 0 ? times[0] : patients.filter(p => schedules[p.name]?.[upcoming]?.some(c => c > 0)).map(p => p.name.split(' ')[0]).join(', ') || 'Nobody scheduled'}</span></span></button>
        <button type="button" className="card" onClick={() => go('stock')}><span className="top"><span className="mut">Pill stock</span>{low.length > 0 && <Status tone="att">Low</Status>}</span><span><b className="v">{low.length ? `${low.length} running low` : 'All stocked'}</b><span className="sm mut">{low.map(i => medicines[i]).join(' · ') || 'Six chambers'}</span></span></button>
        <button type="button" className="card" onClick={() => { if (wellbeingAlerts.length) { setPatient(wellbeingAlerts[0][0]); setWellbeingBack('caregiver'); go('wellbeing-warning'); } else openWellbeing(true); }}><span className="top"><span className="mut">Wellbeing</span>{wellbeingAlerts.length > 0 && <Status tone="att">Notice</Status>}</span><span><b className="v">{wellbeingAlerts.length ? `${wellbeingAlerts.length} to review` : 'No notices'}</b><span className="sm mut">{wellbeingAlerts.map(([n]) => n.split(' ')[0]).join(', ') || (newUpdates ? `${newUpdates} new audio update${newUpdates > 1 ? 's' : ''}` : 'From the daily chat')}</span></span></button>
        <button type="button" className="card" onClick={() => go('dispenser')}><span className="top"><span className="mut">Device</span>{jams.some(Boolean) && <Status tone="att">Check</Status>}</span><span><b style={{ fontSize: 17 }}>{dispenserSummary(jams)}</b><span className="sm mut" style={{ display: 'block' }}>Child lock {lockOn ? 'on' : 'off'}</span></span></button>
      </div>
      {sideColumn()}
    </>; }

    if (screen === 'add' || screen === 'new') { const cg = screen === 'new'; return <>
      <div className="hd-row"><Back onClick={() => go(cg ? 'signin' : 'caregiver')} /><h1>{cg ? 'New caregiver' : 'Add patient'}</h1></div>
      <div className="form"><label>Full name<input maxLength={28} value={fullName} onChange={e => setFullName(e.target.value)} autoComplete="off" /></label>
        {cg && <div className="two"><label>PIN<input type="password" inputMode="numeric" maxLength={6} value={newPin} onChange={e => setNewPin(e.target.value.replace(/\D/g, ''))} autoComplete="new-password" /></label><label>PIN again<input type="password" inputMode="numeric" maxLength={6} value={again} onChange={e => setAgain(e.target.value.replace(/\D/g, ''))} autoComplete="new-password" /></label></div>}
        {notice ? <Status tone="att">{notice}</Status> : <span className="note">{cg ? 'Choose a PIN with 4 to 6 numbers.' : 'Patients tap their name to enter. No PIN needed.'}</span>}</div>
      <div className="ft"><Btn kind="quiet" onClick={() => go(cg ? 'signin' : 'caregiver')}>Cancel</Btn><Btn onClick={savePerson}><Check /> Save</Btn></div>
    </>; }

    if (screen === 'schedule') return <>
      <div className="hd-row"><Back onClick={() => go('caregiver')} /><h1>Schedule</h1><span className="mut">{patient}</span><span className="sp" /><span className="note">Tap a medicine to add a pill</span><Btn onClick={() => { setSchedules({ ...schedules, [patient]: scheduleDraft.map(r => [...r]) }); go('caregiver'); setNotice('Schedule saved.'); }}><Check /> Save</Btn></div>
      <div className="tl">{scheduleDraft.map((row, r) => <div className="tlc" key={r}><span className="when"><b>{times[r]}</b><span className="mut sm">{slots[r]} · {row.reduce((a, b) => a + b, 0)} pills</span></span>
        <span className="meds">{row.map((count, c) => <button type="button" key={c} className={`med ${count ? 'on' : ''}`} aria-label={`${slots[r]} ${medicines[c]}: ${count} pills. Tap to change.`} onClick={() => setScheduleDraft(scheduleDraft.map((line, ri) => line.map((v, ci) => ri === r && ci === c ? cycleCount(v) : v)))}>{medicines[c]}<b>{count ? `×${count}` : '+'}</b></button>)}</span></div>)}</div>
    </>;

    if (screen === 'stock') return <>
      <div className="hd-row"><Back onClick={() => go('caregiver')} /><h1>Pill stock</h1><span className="sp" /><Status tone={low.length ? 'att' : 'ok'}>{low.length ? `${low.length} running low` : 'All stocked'}</Status></div>
      <div className="levels">{medicines.map((m, i) => <div className="lv" key={i} style={{ ['--c' as string]: `var(--${stocks[i] < LOW_STOCK ? 'att' : 'ok'})` }}><b>{letter(i)}</b><span className="tube"><i style={{ height: `${Math.min(100, stocks[i] / 0.6)}%` }} /></span><b style={{ fontSize: 22 }}>{stocks[i]}</b><span className="nm mut">{m}</span><button type="button" aria-label={`Add 10 pills to ${m}`} onClick={() => setStocks(stocks.map((v, j) => i === j ? v + 10 : v))}>+10</button></div>)}</div>
    </>;

    if (screen === 'missed') return <>
      <div className="hd-row"><Back onClick={() => go('caregiver')} /><h1>Missed doses</h1><span className="sp" /><span className="note">Example history</span></div>
      <div className="list"><h3>Never dispensed</h3><div className="drow miss"><b style={{ width: 170 }}>Robert Chen</b><span>Yesterday · Night · 8:00 PM</span><span className="end sm">Not dispensed</span></div>
        <h3 style={{ marginTop: 8 }}>Dispensed but not taken</h3><div className="drow miss"><b style={{ width: 170 }}>Margaret Ellis</b><span>Today · Morning · 8:00 AM</span><span className="end sm">Pills still in the cup</span></div></div>
    </>;

    if (screen === 'notifications') return <>
      <div className="hd-row"><Back onClick={() => go('caregiver')} /><h1>Alerts</h1><span className="sp" /><span className="note">An alert appears when a dose is not taken 30 minutes after its time</span></div>
      <div className="list scrolly" aria-live="polite">{notifications.length === 0 ? <div className="drow"><Status>No overdue doses</Status></div> : notifications.map(n => <div className="drow miss" key={`${n.name}-${n.slot}`}><b style={{ width: 170 }}>{n.name}</b><span>{n.slot} · {formatDoseTime(n.scheduled)} · {n.minutes} min overdue</span><span className="end sm">{n.state === 'dispensed' ? 'In the cup, not taken' : 'Not dispensed'}</span></div>)}</div>
      <p className="note">Simulated in-app alerts only. No messages are sent.</p>
    </>;

    if (screen === 'waiting' || screen === 'done') return <>
      <div className="hd-row"><h1>Hi {first}</h1><span className="sp" /><Btn kind="nav" onClick={() => go('audio')}>Audio reminders{unheard ? ` · ${unheard} new` : ''}</Btn><Btn kind="quiet" onClick={() => go('signin')}><LogOut /> Sign out</Btn></div>
      <div className="pt">
        <div className="card"><span className="mut">Today</span><div className="clock">{clockTime}<small>{clockHalf}</small></div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>{slots.map((slot, i) => { const state = i === 0 ? shownDose : 'not-dispensed'; return <Status key={slot} tone={state === 'taken' ? 'ok' : state === 'dispensed' ? 'att' : 'off'}>{slot} · {state === 'taken' ? 'taken' : state === 'dispensed' ? 'in the cup' : times[i]}</Status>; })}</div></div>
        <div className="card feat"><span style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}><span className="mut">{slots[waitSlot]} pills drop in</span><span className="tag">Next</span></span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}><Dial value={100 - Math.min(60, waitMinutes) / 0.6} size={116} tone="acc"><span style={{ fontSize: waitMinutes < 60 ? 40 : 22 }}>{waitMinutes < 60 ? waitMinutes : waitLabel(waitMinutes)}</span></Dial><span><b style={{ fontSize: 26 }}>{waitMinutes < 60 ? 'minutes' : 'to go'}</b><p className="mut">at {times[waitSlot]}</p></span></div>
          <span className="sm mut">{patientDone ? 'Morning dose taken. ' : ''}{pillDoorLocked(lockOn, shownDose) ? 'Pill door locked until your pills drop.' : ''}</span></div>
      </div>
    </>;

    if (screen === 'audio') return <>
      <div className="hd-row"><Back onClick={() => go('waiting')} /><div><h1>Audio reminders</h1><span className="mut">Messages and stories from your family</span></div><span className="sp" />{playing && <Status>{playing}</Status>}</div>
      <div className="list scrolly">{inbox.map(m => <div className={`drow ${m.heard ? '' : 'due'}`} key={m.id} style={{ minHeight: 68 }}>
        <button type="button" className="round" aria-label={`Play ${m.title}`} onClick={() => hear(m)}><Play /></button><div><b>{m.title}</b><p className="sm">{m.from} · {m.when}</p></div><span className="end">{m.heard ? <span className="sm mut">Saved</span> : <span className="tag">New</span>}</span></div>)}
        <div className="card lime" style={{ display: 'flex', alignItems: 'center', gap: 16, flex: 'none' }}><b style={{ fontSize: 19, flex: 1 }}>Send them an update to let them know you’re thinking of them!</b><Btn onClick={recorder.toggle}><Mic /> {recorder.recording ? 'Stop and send' : 'Record an update'}</Btn></div></div>
      <p className="note" role="status">{notice || 'Messages from your family play after your dose reminder and are saved here and on your phone.'}</p>
    </>;

    if (screen === 'alarm') return <div className="takeover">
      <div><b style={{ fontSize: 18 }}>{times[0]} · Morning dose</b><h1 style={{ marginTop: 10 }}>Your pills<br />are ready</h1><p style={{ marginTop: 12, fontSize: 20 }} role="status">{playing ? <><Volume2 style={{ display: 'inline', verticalAlign: '-4px', marginRight: 8 }} />{playing}…</> : 'They are in the cup. Take them, then tap the button.'}</p></div>
      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 10 }}><Btn kind="quiet" className="huge" onClick={() => playReminder(false)}><span style={{ fontSize: 18, display: 'flex', gap: 8, alignItems: 'center' }}><Volume2 /> Hear again</span></Btn><Btn className="huge" onClick={checkCup}>Check my pill cup</Btn></div>
    </div>;

    if (['result', 'result-full', 'result-missing'].includes(screen)) return <div className="bleed" role="img" aria-label={cup.alt} style={{ backgroundImage: `url(${import.meta.env.BASE_URL}cup/${cup.photo})` }}>
      <div className="tagrow"><span className="tag">Pill cup check · saved photo from the robot’s camera</span><span className="tag">AI answer simulated: {cup.label}</span></div>
      <div className="card"><Dial value={parseInt(cup.confidence)} size={68} tone={cup.ok ? 'ok' : 'att'}>{cup.confidence}</Dial><div><h1>{cup.heading}</h1><p className="mut">{cup.message}</p></div><Btn onClick={() => go(dose === 'taken' ? 'chat' : 'alarm')}>Done</Btn></div>
    </div>;

    if (screen === 'chat') { const last = chatStep >= script.length - 1; const lines = script.slice(0, chatStep + 1).flatMap((turn, i) => i < chatStep ? [['ai', turn.ai], ['me', turn.reply]] : [['ai', turn.ai]]); return <>
      <div className="hd-row"><h1>Morning chat</h1><span className="mut">about 5 minutes · shortened in this demo</span><span className="sp" />{playing && <Status>Speaking</Status>}<Btn kind="quiet" onClick={finishChat}>End chat</Btn></div>
      <div className="pt">
        <div className="card chat" aria-live="polite">{lines.slice(-3).map(([who, text], i) => <p key={`${chatStep}-${i}`} className={`bub ${who}`}>{text}</p>)}</div>
        <div className="card feat"><div><span className="mut sm">Remembers about {first}</span>{chatMemory.map(item => <p key={item} style={{ marginTop: 6 }}>· {item}</p>)}</div>
          <div style={{ display: 'grid', gap: 8, width: '100%' }}><span className="mut sm">{last ? 'This chat is sent to your caregiver as an audio update.' : 'Listening. Answer in your own words.'}</span>{last ? <Btn onClick={finishChat}><Check /> Done</Btn> : <Btn onClick={() => sayChat(chatStep + 1)}><Mic /> I’ve answered (demo)</Btn>}</div></div>
      </div>
    </>; }

    if (screen === 'updates') return <>
      <div className="hd-row" style={{ minHeight: 44 }}><h1>Audio updates</h1><span className="mut">{patient}</span><span className="sp" />{(playing || notice) && <span className="note" role="status">{playing || notice}</span>}</div>
      <div className="split2">
        <div className="plist scrolly" aria-label="Choose a patient">{patients.map(p => { const fresh = (updates[p.name] || []).filter(u => !u.heard).length; return <button type="button" key={p.name} className={`chipp ${patient === p.name ? 'sel' : ''}`} onClick={() => { stopAudio(); setPlaying(''); setNotice(''); setPatient(p.name); }}><Dial value={adherence(p.name)} size={42} tone={needsAttention(p.name) ? 'att' : 'ok'} /><span>{p.name}</span>{fresh > 0 && <span className="tag">{fresh}</span>}</button>; })}</div>
        <AudioThread name={patient} updates={feed} messages={inbox} playing={playing} onPlayUpdate={u => openUpdate(patient, u)} onPlayMessage={previewMessage} onStop={() => { stopAudio(); setPlaying(''); }} recording={caregiverRecorder.recording} onRecord={caregiverRecorder.toggle} onHistory={() => openWellbeing(true)} />
      </div>
    </>;

    if (SETUP.includes(screen)) return <Setup key={screen} screen={screen} go={go} patient={patient} people={people} now={formatDoseTime(demoTime)} times={savedTimes} onTimes={setSavedTimes} medicines={medicines} onMedicines={setMedicines} voice={voice} onVoice={v => setVoices(previous => ({ ...previous, [patient]: v }))} jams={jams} onJams={setJams} lockOn={lockOn} onLock={setLockOn}
      caregiver={caregiver} messages={inbox} onMessage={message => addMessage(patient, message)} />;

    if (screen.startsWith('wellbeing')) return <Wellbeing key={`${patient}-${wellbeingScenario}`} screen={screen} patient={patient} scenario={wellbeingScenario} time={formatDoseTime(demoTime)} reading={wellbeingReadings[patient]} go={go} backTo={wellbeingBack}
      onReview={() => setWellbeingReadings(previous => ({ ...previous, [patient]: { ...previous[patient], reviewed: true } }))} />;
    return null;
  }

  const full = ['welcome', 'alarm', 'result', 'result-full', 'result-missing'].includes(screen);
  const banner = screen === 'caregiver' && notifications.length > 0 && !side;
  return <main className="prototype-page">
    <div className="demo-bar">
      <div className="demo-title"><strong>MedDispense</strong><nav className="view-tabs" aria-label="Page"><Button className={`demo-token-button ${view === 'demo' ? '' : 'view-tab-off'}`} aria-pressed={view === 'demo'} onClick={() => showView('demo')}>Touchscreen demo</Button><Button className={`demo-token-button ${view === 'phone' ? '' : 'view-tab-off'}`} aria-pressed={view === 'phone'} onClick={() => showView('phone')}>Phone app</Button><Button className={`demo-token-button ${view === 'how' ? '' : 'view-tab-off'}`} aria-pressed={view === 'how'} onClick={() => showView('how')}>How it works</Button></nav><span>{view === 'how' ? 'Five systems · design overview' : view === 'phone' ? 'Same data as the touchscreen' : 'Touchscreen · 800 × 480'}</span></div>
      {view === 'demo' && <div className="demo-controls"><label htmlFor="demo-screen">Demo: jump to screen</label><select id="demo-screen" value={tokens ? 'tokens' : screen} onChange={e => e.target.value === 'tokens' ? setTokens(true) : jump(e.target.value)}>{screenNames.map(([id, label]) => <option key={id} value={id}>{label}</option>)}<option value="tokens">Design tokens</option></select><Button className="demo-token-button" variant="outline" onClick={() => setTokens(!tokens)}>{tokens ? 'Back to screen' : 'Design tokens'}</Button></div>}
    </div>
    {view === 'how' ? <HowItWorks onOpen={next => { showView('demo'); jump(next); }} /> : view === 'phone' ? <>
      <div className="phones"><CaregiverPhone s={shared} /><PatientPhone s={shared} name="Margaret Ellis" /></div>
      <div className="demo-bottom" style={{ width: 'auto', maxWidth: 800 }}><span>Both phones and the touchscreen share one set of data here, as they would over the home network: change the schedule on the phone, then open Touchscreen demo to see it there. Hold “Dispense now” on the caregiver’s phone to see the reminder arrive on the patient’s phone.</span><label>Demo time (today)<input aria-label="Demo time (today)" type="time" value={demoTime} onChange={e => { if (e.target.value) setDemoTime(e.target.value); }} /></label></div>
    </> : tokens ? <section className="tokens-page"><header><h1>Design tokens</h1><p>MedDispense touchscreen · flat lime-and-black system</p></header><h2>Colors</h2><table><thead><tr><th>Token</th><th>Hex code</th><th>Use</th></tr></thead><tbody>{colors.map(([token, hex, use]) => <tr key={token}><td><span className="color-swatch" style={{ background: hex }} />{token}</td><td><code>{hex}</code></td><td>{use}</td></tr>)}</tbody></table><h2>Type and dimensions</h2><table><thead><tr><th>Token</th><th>Value</th><th>Use</th></tr></thead><tbody>{measurements.map(([token, value, use]) => <tr key={token}><td>{token}</td><td>{value}</td><td>{use}</td></tr>)}</tbody></table></section> : <>
      <div className="device-wrap"><section className={`md-ui device-screen screen-${screen}`} aria-label="MedDispense touchscreen">
        {full ? main() : <>
          {statusBar}
          {banner && <div className="banner" role="alert"><Bell aria-hidden="true" />{notifications[0].name} · {notifications[0].slot.toLowerCase()} dose {notifications[0].minutes} min overdue{notifications.length > 1 ? ` · ${notifications.length - 1} more` : ''}<button type="button" onClick={() => go('notifications')}>Review</button></div>}
          <div className="dbody">{care && rail}<div className="dmain">{main()}</div></div>
        </>}
      </section></div>
      <div className="demo-bottom"><span>Clickable demo only · No robot or live AI connected · Photos and recordings are not saved</span><label>Demo time (today)<input aria-label="Demo time (today)" type="time" value={demoTime} onChange={e => { if (e.target.value) setDemoTime(e.target.value); }} /></label><span>Change demo time to test the 30-minute caregiver alerts.</span><label>Chat reading example<select aria-label="Wellbeing example" value={wellbeingScenario} onChange={e => setWellbeingScenario(e.target.value as WellbeingScenario)}><option value="review">Change worth reviewing</option><option value="usual">Near usual baseline</option><option value="unclear">Unclear camera or voice</option></select></label>{screen === 'alarm' && <label>Next cup result <select value={checkAnswer} onChange={e => setCheckAnswer(e.target.value as CupAnswer)}><option value="empty">Empty cup · taken</option><option value="has_pills">Pills in cup · not taken</option><option value="no_container">No cup · anomaly</option></select></label>}{screen === 'voice-unlock' && <label>Voice example <select aria-label="Voice example" value={voiceMatch} onChange={e => { setVoiceMatch(e.target.value); setVoiceTried(false); }}><option value="match">Voice recognised</option><option value="no-match">Voice not recognised</option></select></label>}{screen === 'pin' && <span>Demo: any 4–6 digit PIN</span>}</div>
    </>}
  </main>;
}
