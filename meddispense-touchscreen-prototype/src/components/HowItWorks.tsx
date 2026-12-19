import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowRight, Camera, Hand, Lock, Mic, Volume2 } from 'lucide-react';
import { doseSteps, needStats, safetyPoints } from '@/lib/systems';

type Tone = '' | 'soft' | 'brand' | 'ok' | 'bad' | 'warn';
const photo = (name: string) => `${import.meta.env.BASE_URL}cup/${name}`;

function Diagram({ h, label, children }: { h: number; label: string; children: ReactNode }) {
  return <svg viewBox={`0 0 900 ${h}`} role="img" aria-label={label}>
    <defs><marker id="hiw-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" className="hiw-arrowhead" /></marker></defs>
    {children}
  </svg>;
}
function Node({ x, y, w, h = 64, title, sub = [], tone = '' }: { x: number; y: number; w: number; h?: number; title: string; sub?: string[]; tone?: Tone }) {
  const top = y + h / 2 - sub.length * 9 + 5;
  return <g>
    <rect className={`hiw-box ${tone ? `hiw-${tone}` : ''}`} x={x} y={y} width={w} height={h} rx={4} />
    <text className="hiw-t" x={x + w / 2} y={top} textAnchor="middle">{title}</text>
    {sub.map((line, i) => <text key={line} className="hiw-s" x={x + w / 2} y={top + 18 * (i + 1)} textAnchor="middle">{line}</text>)}
  </g>;
}
const Flow = ({ d }: { d: string }) => <path className="hiw-line" d={d} markerEnd="url(#hiw-arrow)" />;
const Badge = ({ x, y, n }: { x: number; y: number; n: number }) => <g><circle className="hiw-badge" cx={x} cy={y} r={11} /><text className="hiw-badge-text" x={x} y={y + 5} textAnchor="middle">{n}</text></g>;

function VoiceDiagram() {
  const bars = [22, 34, 16, 40, 28, 12, 36, 24, 38, 18, 30, 14];
  return <Diagram h={250} label="A short family recording goes through a speaker encoder to make a voice embedding. The reminder text and the embedding go through text-to-speech and a neural vocoder, and the speaker plays the reminder in the family member's voice.">
    <rect className="hiw-zone" x={205} y={6} width={450} height={238} rx={4} />
    <text className="hiw-s" x={217} y={237}>Runs on the Raspberry Pi 5 inside the device</text>
    <Node x={10} y={24} w={170} title="Family recording" sub={['a few seconds, once']} tone="brand" />
    <Node x={225} y={24} w={180} title="Speaker encoder" sub={['captures tone and timbre']} />
    {bars.map((height, i) => <rect key={i} className="hiw-bar" x={462 + i * 13} y={74 - height} width={8} height={height} />)}
    <text className="hiw-s" x={538} y={92} textAnchor="middle">Voice embedding</text>
    <Flow d="M180 56H225" /><Flow d="M405 56H455" /><Flow d="M538 100V128H315V158" />
    <Node x={10} y={150} w={170} h={80} title="Reminder text" sub={['“Hi Margaret,', 'it’s Emily…”']} tone="brand" />
    <Node x={225} y={158} w={180} title="Text-to-speech" sub={['plans the sound']} />
    <Node x={455} y={158} w={180} title="Neural vocoder" sub={['turns the plan into audio']} />
    <Node x={700} y={158} w={190} title="Speaker" sub={['reminder in Emily’s voice']} tone="ok" />
    <Flow d="M180 190H225" /><Flow d="M405 190H455" /><Flow d="M635 190H700" />
  </Diagram>;
}
function SignInDiagram() {
  return <Diagram h={230} label="Two ways to sign in: tap a name and enter a PIN, or speak to the device. If the PIN or voice matches, the device unlocks. If not, it stays locked.">
    <Node x={10} y={83} w={150} title="Sign in" sub={['two ways']} tone="brand" />
    <Node x={215} y={20} w={215} title="Tap name, enter PIN" sub={['large buttons, large text']} />
    <Node x={215} y={146} w={215} title="Speak to the device" sub={['voice matched to its owner']} />
    <Node x={490} y={83} w={160} title="Match?" sub={['PIN or voice']} tone="soft" />
    <Node x={710} y={20} w={180} title="Unlocked" sub={['schedule, stock, settings']} tone="ok" />
    <Node x={710} y={146} w={180} title="Stays locked" sub={['child or stranger']} tone="bad" />
    <Flow d="M160 105C190 105 185 52 215 52" /><Flow d="M160 125C190 125 185 178 215 178" />
    <Flow d="M430 52C460 52 460 105 490 105" /><Flow d="M430 178C460 178 460 125 490 125" />
    <Flow d="M650 105C680 105 680 52 710 52" /><Flow d="M650 125C680 125 680 178 710 178" />
    <text className="hiw-s" x={668} y={66}>yes</text><text className="hiw-s" x={668} y={174}>no</text>
  </Diagram>;
}
function CoreDiagram() {
  const steps = [['Servo turns one drum', 'one pill drops per step'], ['Laser gate counts it', 'every pill is counted as it falls'], ['Funnel guides it down', '220 mm narrows to 20 mm'], ['Vibration clears the path', 'shakes loose any stuck pill']];
  return <Diagram h={330} label="Side view of the dispensing core, not to scale. Six medicine drums each have a servo and a laser gate. Pills fall into a funnel that narrows from 220 millimetres to a 20 millimetre outlet above the pill cup. A vibration motor on the funnel clears stuck pills.">
    <text className="hiw-s" x={270} y={18} textAnchor="middle">Six medicine drums, one servo each</text>
    {['A', 'B', 'C', 'D', 'E', 'F'].map((letter, i) => <g key={letter}>
      <circle className="hiw-box hiw-soft" cx={70 + i * 80} cy={52} r={24} />
      <text className="hiw-t" x={70 + i * 80} y={57} textAnchor="middle">{letter}</text>
      <line className="hiw-laser" x1={52 + i * 80} y1={90} x2={88 + i * 80} y2={90} />
    </g>)}
    <rect className="hiw-pill" x={225} y={97} width={10} height={18} rx={5} />
    <polygon className="hiw-box hiw-brand" points="30,122 510,122 285,262 255,262" />
    <text className="hiw-t" x={270} y={168} textAnchor="middle">Funnel</text>
    <text className="hiw-s" x={270} y={188} textAnchor="middle">Ø 220 mm opening</text>
    <text className="hiw-s" x={300} y={262}>20 mm outlet</text>
    <path className="hiw-line" d="M392 176q10 10 0 20M400 168q16 18 0 36" />
    <text className="hiw-s" x={444} y={205}>Vibration motor</text>
    <rect className="hiw-box" x={238} y={270} width={64} height={44} rx={4} />
    <text className="hiw-t" x={270} y={297} textAnchor="middle">Cup</text>
    <Badge x={22} y={52} n={1} /><Badge x={22} y={92} n={2} /><Badge x={120} y={206} n={3} /><Badge x={426} y={200} n={4} />
    {steps.map(([title, sub], i) => <g key={title}>
      <rect className="hiw-box" x={580} y={24 + i * 72} width={310} height={60} rx={4} />
      <Badge x={604} y={54 + i * 72} n={i + 1} />
      <text className="hiw-t" x={626} y={49 + i * 72}>{title}</text>
      <text className="hiw-s" x={626} y={67 + i * 72}>{sub}</text>
    </g>)}
  </Diagram>;
}
function VisionDiagram() {
  const first = [77, 101, 125, 149, 173];
  const second = [101, 125, 149];
  return <Diagram h={250} label="A photo of the pill cup passes through convolution layers, deeper layers and dense layers. The network gives one of three answers: pills still in cup, cup empty, or no cup found.">
    <text className="hiw-t" x={85} y={50} textAnchor="middle">Camera photo</text>
    <image href={photo('has_pills.jpg')} x={10} y={69} width={150} height={112} preserveAspectRatio="xMidYMid slice" />
    <rect className="hiw-outline" x={10} y={69} width={150} height={112} />
    <text className="hiw-s" x={85} y={203} textAnchor="middle">resized to 224 × 224</text>
    <text className="hiw-t" x={250} y={50} textAnchor="middle">Convolution</text>
    {[0, 1, 2].map(i => <rect key={i} className="hiw-box hiw-soft" x={205 + i * 10} y={70 + i * 10} width={70} height={90} />)}
    <text className="hiw-s" x={250} y={203} textAnchor="middle">edges and outlines</text>
    <text className="hiw-t" x={403} y={50} textAnchor="middle">Deeper layers</text>
    {[0, 1, 2, 3, 4].map(i => <rect key={i} className="hiw-box hiw-soft" x={365 + i * 8} y={83 + i * 6} width={44} height={60} />)}
    <text className="hiw-s" x={403} y={203} textAnchor="middle">pill and cup shapes</text>
    <text className="hiw-t" x={542} y={50} textAnchor="middle">Dense layers</text>
    {first.flatMap(a => second.map(b => <line key={`${a}-${b}`} className="hiw-thin" x1={525} y1={a} x2={560} y2={b} />))}
    {first.map(y => <circle key={y} className="hiw-box" cx={525} cy={y} r={8} />)}
    {second.map(y => <circle key={y} className="hiw-box hiw-brand" cx={560} cy={y} r={8} />)}
    <text className="hiw-s" x={542} y={203} textAnchor="middle">weigh the evidence</text>
    <Flow d="M160 125H200" /><Flow d="M297 125H360" /><Flow d="M443 125H512" />
    <Flow d="M570 121C612 121 606 40 650 40" /><Flow d="M572 125H650" /><Flow d="M570 129C612 129 606 210 650 210" />
    <Node x={650} y={10} w={240} h={60} title="Pills still in cup" sub={['missed dose · caregiver alerted']} tone="bad" />
    <Node x={650} y={95} w={240} h={60} title="Cup empty" sub={['dose taken · saved to the log']} tone="ok" />
    <Node x={650} y={180} w={240} h={60} title="No cup found" sub={['anomaly · device needs a check']} tone="warn" />
  </Diagram>;
}
function WellbeingDiagram() {
  const days = [66, 70, 62, 68, 72, 64, 69, 66, 74, 88, 96, 102];
  return <Diagram h={262} label="The camera feeds a face model and the microphone feeds a voice model. Their outputs are combined and compared with the person's own baseline day by day. Readings in range are saved to the log. A lasting shift sends a notice to family and the care team.">
    <Node x={10} y={30} w={170} title="Camera" sub={['face during each dose']} tone="brand" />
    <Node x={225} y={30} w={185} title="Face model" sub={['expression over time']} />
    <Node x={10} y={160} w={170} title="Microphone" sub={['voice during each dose']} tone="brand" />
    <Node x={225} y={160} w={185} title="Voice model" sub={['pitch, pace and pauses']} />
    <Node x={455} y={95} w={140} title="Combine" sub={['face + voice']} tone="soft" />
    <Flow d="M180 62H225" /><Flow d="M180 192H225" />
    <Flow d="M410 62C435 62 430 117 455 117" /><Flow d="M410 192C435 192 430 137 455 137" />
    <Flow d="M595 127C622 127 614 74 640 74" />
    <rect className="hiw-box" x={640} y={14} width={250} height={120} rx={4} />
    <text className="hiw-s" x={765} y={34} textAnchor="middle">Personal baseline, day by day</text>
    <rect className="hiw-band" x={650} y={50} width={230} height={36} />
    <polyline className="hiw-line" points={days.map((y, i) => `${655 + i * 20},${y}`).join(' ')} />
    {days.map((y, i) => <circle key={i} className={y > 86 ? 'hiw-dot-bad' : 'hiw-dot'} cx={655 + i * 20} cy={y} r={4} />)}
    <text className="hiw-s" x={652} y={124}>shaded = usual range</text>
    <Flow d="M698 134V170" /><Flow d="M828 134V170" />
    <Node x={640} y={170} w={115} h={80} title="In range" sub={['saved to log']} tone="ok" />
    <Node x={765} y={170} w={125} h={80} title="Lasting shift" sub={['notice to family', 'and care team']} tone="bad" />
  </Diagram>;
}
const diagrams: Record<string, () => JSX.Element> = { voice: VoiceDiagram, signin: SignInDiagram, core: CoreDiagram, vision: VisionDiagram, wellbeing: WellbeingDiagram };
const safetyIcons = [Camera, Mic, Hand, Volume2, Lock];

export default function HowItWorks({ onOpen }: { onOpen: (screen: string) => void }) {
  const jumpTo = (id: string) => document.getElementById(`hiw-${id}`)?.scrollIntoView({ block: 'start' });
  return <article className="hiw-page">
    <header className="hiw-intro">
      <h1>How MedDispense works</h1>
      <p>MedDispense is a home pill dispenser for older adults in New Hampshire who take medicine every day and live alone. It reminds them, drops the right pills, checks that the pills were taken, and tells a caregiver when something is wrong.</p>
      <p className="hiw-note">This page describes the design of the device. The touchscreen demo uses fixed example results. No robot or AI model is connected to it.</p>
    </header>

    <section aria-labelledby="hiw-need">
      <h2 id="hiw-need">Why it is needed</h2>
      <div className="hiw-stats">
        <div className="hiw-stat hiw-stat-big"><strong>{needStats.share.value}</strong><p>{needStats.share.text}</p></div>
        <div className="hiw-stat hiw-stat-wide">
          <h3>Daily medicines, adults 65 and older</h3>
          <div className="hiw-medbar" role="img" aria-label="40% take five to nine medicines a day, 18% take ten or more, 42% take four or fewer">
            <span className="hiw-medbar-mid" style={{ width: '40%' }}>40%</span><span className="hiw-medbar-high" style={{ width: '18%' }}>18%</span><span className="hiw-medbar-low" style={{ width: '42%' }} />
          </div>
          <div className="hiw-medbar-key"><span style={{ width: '40%' }}>5 to 9 a day</span><span style={{ width: '18%' }}>10 or more</span><span style={{ width: '42%' }}>4 or fewer</span></div>
        </div>
        {needStats.small.map(stat => <div className="hiw-stat hiw-stat-small" key={stat.value}><strong>{stat.value}</strong><p>{stat.text}</p></div>)}
      </div>
      <p className="hiw-note">Figures from the team’s research on ageing in New Hampshire.</p>
    </section>

    <section aria-labelledby="hiw-dose">
      <h2 id="hiw-dose">One dose, step by step</h2>
      <p>Each step of a dose is handled by one of five systems. Choose a step to see how it works.</p>
      <ol className="hiw-steps">{doseSteps.map((step, i) => <li key={step.id}><button type="button" onClick={() => jumpTo(step.id)}><b>{i + 1}</b><span>{step.moment}</span><small>{step.name}</small></button></li>)}</ol>
    </section>

    {doseSteps.map((step, i) => {
      const Figure = diagrams[step.id];
      return <section className="hiw-module" id={`hiw-${step.id}`} key={step.id} aria-labelledby={`hiw-${step.id}-title`}>
        <div className="hiw-module-head">
          <div><p className="hiw-step">Step {i + 1} · {step.moment}</p><h2 id={`hiw-${step.id}-title`}>{step.name}</h2><p>{step.does}</p></div>
          <aside className="hiw-problem"><strong>Problem it solves</strong><p>{step.problem}</p></aside>
        </div>
        <figure className="hiw-figure"><Figure />{step.caption && <figcaption className="hiw-note">{step.caption}</figcaption>}</figure>
        <div className="hiw-module-foot">
          <ul className="hiw-details">{step.details.map(detail => <li key={detail}>{detail}</li>)}</ul>
          <div className="hiw-demo"><p className="hiw-note">In the demo: {step.demoNote}</p><Button className="demo-token-button" onClick={() => onOpen(step.screen)}>{step.demoLabel} <ArrowRight /></Button></div>
        </div>
      </section>;
    })}

    <section aria-labelledby="hiw-safety">
      <h2 id="hiw-safety">Safety</h2>
      <p>The device is built so that a person living alone can manage many medicines without missing a dose or taking too much.</p>
      <ul className="hiw-safety">{safetyPoints.map(([title, text], i) => { const Icon = safetyIcons[i]; return <li key={title}><Icon aria-hidden="true" /><div><strong>{title}</strong><p>{text}</p></div></li>; })}</ul>
    </section>
  </article>;
}
