// Wellbeing screens for the caregiver: history, warning, details. The reading comes from the patient's daily chat;
// in this prototype it is a fixed example and nothing is analysed.
import { useState } from 'react';
import { Back, Btn, Dial, Spark, Status } from '@/components/ui-kit';
import { wellbeingExamples, type WellbeingScenario } from '@/lib/meddispense';

type Reading = { scenario: WellbeingScenario; time: string; reviewed: boolean; warning: boolean; feeling: string };
type Props = { screen: string; patient: string; scenario: WellbeingScenario; time: string; reading?: Reading; go: (screen: string) => void; onReview: () => void; backTo: string };
const NOTE = 'Example signals, not a medical assessment';

export default function Wellbeing({ screen, patient, scenario, time, reading, go, onReview, backTo }: Props) {
  const [logTab, setLogTab] = useState<'signals' | 'summary'>('signals');
  const feeling = wellbeingExamples[scenario].feeling;
  const kind = ['wellbeing-result', 'wellbeing-log', 'wellbeing-warning', 'wellbeing-history'].includes(screen) ? reading?.scenario || scenario : scenario;
  const sample = wellbeingExamples[kind];
  const first = patient.split(' ')[0];
  const tone = sample.warning ? 'att' : 'ok';
  const score = kind === 'unclear' ? <Dial value={0} size={96} tone="att">?</Dial> : <Dial value={sample.score} size={96} tone={tone} />;

  if (screen === 'wellbeing-history') return <>
    <div className="hd-row"><Back onClick={() => go(backTo)} /><h1>Wellbeing</h1><span className="mut">{patient}</span><span className="sp" /><span className="note">Illustrative history, no diagnosis</span></div>
    <div className="pt">
      <div className="card">{reading
        ? <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>{score}<div><h2>{sample.title}</h2><p className="mut">Today · {reading.time} · against {first}’s baseline of 84</p></div></div>
        : <div><h2>No chat finished this session</h2><p className="mut">Baseline from 7 example chats: usual expression, steady voice, short pauses.</p></div>}
        <Spark values={reading ? sample.trend : wellbeingExamples.usual.trend} /><span className="note">Last 14 readings · shaded = usual range</span></div>
      <div className="card feat"><div className="list" style={{ width: '100%' }}>
        <div><span className="mut sm">Today · {reading?.time || time}</span><p>{reading ? sample.title : 'No chat yet'}</p></div>
        <div><span className="mut sm">Yesterday · 8:02 AM</span><p>Quieter voice; face near usual</p></div>
        <div><span className="mut sm">2 days ago · 8:00 AM</span><p>Near usual face and voice</p></div></div>
        <div style={{ display: 'grid', gap: 8, width: '100%' }}><Btn kind="nav" onClick={() => go('updates')}>Audio updates</Btn><Btn kind="nav" disabled={!reading?.warning} onClick={() => go('wellbeing-warning')}>Review warning</Btn></div></div>
    </div>
  </>;

  if (screen === 'wellbeing-warning') return <>
    <div className="hd-row"><Back onClick={() => go('wellbeing-history')} /><h1>Wellbeing warning</h1><span className="mut">{patient}</span><span className="sp" /><Status tone={reading?.reviewed ? 'ok' : 'att'}>{reading?.reviewed ? 'Reviewed · no message sent' : 'Prepared · not sent (demo)'}</Status></div>
    <div className="pt">
      <div className="card"><div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>{score}<div><h2>Preventive check-in suggested</h2><p style={{ marginTop: 4 }}>Face and voice differ from the example baseline. Fatigue, lighting, noise or mood may affect these signals.</p></div></div><p className="note">Example recipients: family caregiver and designated healthcare provider. {NOTE}.</p></div>
      <div className="card feat"><div><span className="mut sm">Suggested action</span><h2 style={{ marginTop: 4 }}>Ask how {first} feels</h2><p className="mut sm" style={{ marginTop: 6 }}>If concerns persist, contact their healthcare provider. Seek urgent help for sudden severe symptoms.</p></div>
        <div style={{ display: 'grid', gap: 8, width: '100%' }}><Btn kind="nav" onClick={() => go('wellbeing-log')}>View details</Btn><Btn className="lime" disabled={reading?.reviewed} onClick={onReview}>{reading?.reviewed ? 'Reviewed' : 'Mark reviewed'}</Btn></div></div>
    </div>
  </>;

  const rows = logTab === 'signals'
    ? [['Face observation', sample.face], ['Face expressiveness', kind === 'unclear' ? 'Unavailable · face out of view' : kind === 'usual' ? '54 / 100 · baseline 55 / 100' : '32 / 100 · baseline 55 / 100'], ['Voice observation', sample.voice], ['Speech pace · 6 sec', kind === 'unclear' ? 'Unavailable · background noise' : kind === 'usual' ? '116 words/min · baseline 118' : '98 words/min · baseline 118']]
    : [['Interaction', `Today · ${reading?.time || time} · ${patient}`], ['Self-report', reading?.feeling || feeling], ['Combined output', sample.title], ['Delivery', `${sample.warning ? 'Caregiver + provider warning preview' : 'No warning'} · Nothing sent`]];
  return <>
    <div className="hd-row"><Back onClick={() => go('wellbeing-history')} /><h1>Interaction details</h1><span className="sp" />
      <div className="seg" style={{ margin: 0, width: 300 }}><button type="button" className={logTab === 'signals' ? 'on' : ''} onClick={() => setLogTab('signals')}>Signals</button><button type="button" className={logTab === 'summary' ? 'on' : ''} onClick={() => setLogTab('summary')}>Summary</button></div></div>
    <div className="list">{rows.map(([label, value]) => <div className="srow" key={label}>{label}<span className="v">{value}</span></div>)}</div>
    <p className="note">Invented example values, not clinical thresholds. No model or delivery service connected.</p>
  </>;
}
