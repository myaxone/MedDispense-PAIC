// One patient's audio as a conversation (layout picked in the Audio updates deck, 2026-12-18):
// their daily chats and voice notes on the left, the caregiver's messages on the right in black, newest at the bottom.
// A round mic button records a new message. Play opens a player with the summary, the wellbeing result and Reply.
import { useEffect, useRef, useState } from 'react';
import { Mic, Pause, Play, Square, X } from 'lucide-react';
import { Btn, Status } from '@/components/ui-kit';
import { wellbeingExamples, type AudioUpdate, type VoiceMessage } from '@/lib/meddispense';

type Props = {
  name: string; updates: AudioUpdate[]; messages: VoiceMessage[]; playing: string;
  onPlayUpdate: (update: AudioUpdate) => void; onPlayMessage: (message: VoiceMessage) => void; onStop: () => void;
  recording: boolean; onRecord: () => void; onHistory?: () => void;
};
type Item = { key: string; id: number; mine: boolean; title: string; sub: string; summary: string; fresh: boolean; update?: AudioUpdate; message?: VoiceMessage };

export function Wave({ seed, bars = 34 }: { seed: number; bars?: number }) {
  return <span className="wave" aria-hidden="true">{Array.from({ length: bars }, (_, i) => <i key={i} style={{ height: 6 + Math.abs(Math.sin(i * 0.7 + seed) * Math.cos(i * 0.31 + seed * 2)) * 24 }} />)}</span>;
}

export default function AudioThread({ name, updates, messages, playing, onPlayUpdate, onPlayMessage, onStop, recording, onRecord, onHistory }: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const first = name.split(' ')[0];
  const items: Item[] = [
    ...updates.map(u => ({ key: `u${u.id}`, id: u.id, mine: false, title: u.title, sub: `${u.when} · ${u.length}`, summary: u.summary, fresh: !u.heard, update: u })),
    ...messages.map(m => ({ key: `m${m.id}`, id: m.id, mine: true, title: m.title, sub: `${m.when} · ${m.heard ? `heard by ${first}` : 'waiting'}`, summary: m.text, fresh: false, message: m })),
  ].sort((a, b) => a.id - b.id);
  const shown = items.find(item => item.key === open);
  useEffect(() => { setOpen(null); }, [name]);
  useEffect(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight; }, [name, items.length]);
  const play = (item: Item) => { setOpen(item.key); if (item.update) onPlayUpdate(item.update); else if (item.message) onPlayMessage(item.message); };
  const close = () => { onStop(); setOpen(null); };
  const reading = (u?: AudioUpdate) => u?.scenario ? <Status tone={wellbeingExamples[u.scenario].warning ? 'att' : 'ok'}>{wellbeingExamples[u.scenario].title}</Status> : null;

  return <div className="athread">
    <div className="thread scrolly" ref={list}>
      {items.length === 0 && <p className="note">{first}’s daily chat arrives here after their next dose. Tap the microphone to send {first} a message.</p>}
      {items.map(item => <div key={item.key} className={`bubble ${item.mine ? 'mine' : ''} ${item.fresh ? 'new' : ''}`}>
        <button type="button" className="round" aria-label={`Play ${item.title}`} onClick={() => play(item)}><Play /></button>
        <div><b>{item.title}</b>{item.fresh && <span className="tag" style={{ marginLeft: 8 }}>New</span>}<p className="sm mut">{item.sub}</p>{reading(item.update)}</div>
      </div>)}
    </div>
    <button type="button" className={`fab ${recording ? 'rec' : ''}`} aria-label={recording ? 'Stop and send' : `Record a message for ${first}`} onClick={onRecord}>{recording ? <Square /> : <Mic />}</button>
    {shown && <div className="dim" onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <div className="sheet" role="dialog" aria-label={shown.title}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <button type="button" className="round" aria-label={playing ? 'Pause' : 'Play'} onClick={() => playing ? onStop() : play(shown)}>{playing ? <Pause /> : <Play />}</button>
          <div style={{ flex: 1, minWidth: 0 }}><h2>{shown.title}</h2><p className="sm mut">{shown.sub}</p></div>
          <button type="button" className="round quiet" aria-label="Close" onClick={close}><X /></button>
        </div>
        <Wave seed={shown.id % 97} />
        <p>{shown.summary}</p>
        {reading(shown.update)}
        <div className="acts">{onHistory ? <Btn kind="nav" onClick={() => { close(); onHistory(); }}>Wellbeing history</Btn> : <Btn kind="quiet" onClick={close}>Close</Btn>}<Btn onClick={() => { close(); onRecord(); }}><Mic /> Reply</Btn></div>
      </div>
    </div>}
  </div>;
}
