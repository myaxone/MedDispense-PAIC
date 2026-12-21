export type DoseState = 'not-dispensed' | 'dispensed' | 'taken';
export type WellbeingScenario = 'review' | 'usual' | 'unclear';
export const wellbeingExamples = {
  review: { title: 'A change worth reviewing', face: 'Less expression than usual', voice: 'Quieter, with longer pauses', feeling: 'A little tired', message: 'These signals can have many causes. A caregiver should check how you feel.', warning: true, score: 62, trend: [84, 82, 85, 81, 83, 86, 82, 84, 80, 83, 78, 72, 66, 62] },
  usual: { title: 'Near your usual pattern', face: 'Expression near usual range', voice: 'Volume and pace near usual range', feeling: 'Feeling okay', message: 'No new change flagged in this example. Tell your caregiver if you feel unwell.', warning: false, score: 84, trend: [84, 82, 85, 81, 83, 86, 82, 84, 80, 83, 85, 82, 84, 84] },
  unclear: { title: 'We could not complete the check', face: 'Face partly outside camera view', voice: 'Background noise too high', feeling: 'Not sure', message: 'Try again in a quiet place with your face in view. No health conclusion was made.', warning: false, score: 0, trend: [84, 82, 85, 81, 83, 86, 82, 84, 80, 83, 85, 82, 84] },
} as const;
export function wellbeingWarning(scenario: WellbeingScenario, faceReady: boolean, voiceReady: boolean) {
  return faceReady && voiceReady && wellbeingExamples[scenario].warning;
}
export type ReminderVoiceId = 'emily' | 'david' | 'standard';
export const reminderVoices: { id: ReminderVoiceId; name: string; label: string; sample: string }[] = [
  { id: 'emily', name: 'Emily', label: 'Emily · daughter', sample: 'Voice sample on file: 8 seconds (example).' },
  { id: 'david', name: 'David', label: 'David · son', sample: 'Voice sample on file: 8 seconds (example).' },
  { id: 'standard', name: 'MedDispense', label: 'Standard voice', sample: 'Built-in robot voice. No family sample used.' },
];
export function reminderLine(voice: ReminderVoiceId, firstName: string, slot: string) {
  const who = reminderVoices.find(v => v.id === voice);
  const hello = !who || voice === 'standard' ? `Hello ${firstName}.` : `Hi ${firstName}, it’s ${who.name}.`;
  return `${hello} Your ${slot} pills are in the cup.`;
}
// Voice messages and stories a caregiver records for a patient. They play after the dose reminder and are kept under Audio reminders.
export type VoiceMessage = { id: number; from: string; title: string; when: string; text: string; url?: string; clip?: string; heard: boolean };
export const initialMessages: Record<string, VoiceMessage[]> = {
  'Margaret Ellis': [
    { id: 2, from: 'Emily', title: 'Good morning, Mum', when: 'Today', text: 'Good morning, Mum. I am thinking of you. I will call after lunch.', clip: 'msg-emily.mp3', heard: false },
    { id: 1, from: 'David', title: 'The day we went to the lake', when: 'Sunday', text: 'Do you remember the day we went to the lake and the dog jumped in after the ducks? I still laugh about it.', clip: 'msg-david.mp3', heard: true },
  ],
};
// The message to play after the reminder: the newest one the patient has not heard yet.
// Recorded sample clips (public/voice) exist for the example patient Margaret: a female voice for Emily, a male voice for David.
export function reminderClip(voice: ReminderVoiceId, firstName: string, slot: string) { return firstName === 'Margaret' && slot === 'morning' ? `${voice}.mp3` : undefined; }
export function messageToPlay(list: VoiceMessage[] = []) { return list.find(m => !m.heard); }
// Daily chat: while the pills drop, the default voice asks about the patient's day for about five minutes, using what it
// remembers about them. The wellbeing check runs on that conversation. Here the script is fixed and nothing is analysed.
export const chatMemory = ['Emily planned to call yesterday', 'Knee was sore on Tuesday', 'Likes to sit in the garden'];
export function chatScript(firstName: string) {
  return [
    { ai: `Good morning, ${firstName}. How is your day going so far?`, reply: 'Not bad. I slept well.' },
    { ai: 'That sounds nice. Did Emily call yesterday like she planned?', reply: 'She did. We talked about the garden.' },
    { ai: 'I’m glad. How is your knee feeling since Tuesday?', reply: 'A little stiff, but better.' },
    { ai: 'Good to hear. What are you looking forward to today?', reply: 'I might sit outside if it stays sunny.' },
    { ai: 'I’ll leave you to it then! Excited to hear your next update.', reply: '' },
  ];
}
// Recorded default-voice clips exist for the example patient Margaret only.
export function chatClip(firstName: string, step: number) { return firstName === 'Margaret' ? `chat-${step + 1}.mp3` : undefined; }
// What the caregiver receives: the chat recording with its wellbeing reading, or a short update the patient recorded themselves.
export type AudioUpdate = { id: number; kind: 'chat' | 'update'; title: string; when: string; length: string; summary: string; scenario?: WellbeingScenario; url?: string; heard: boolean };
export const initialUpdates: Record<string, AudioUpdate[]> = {
  'Margaret Ellis': [{ id: 1, kind: 'chat', title: 'Morning chat', when: 'Yesterday · 8:06 AM', length: '5 min', summary: 'Slept well. Looking forward to Emily’s call. Knee a little stiff.', scenario: 'usual', heard: true }],
};
export function chatUpdate(scenario: WellbeingScenario, when: string): Omit<AudioUpdate, 'id'> {
  return { kind: 'chat', title: 'Morning chat', when, length: '5 min', summary: 'Slept well. Emily called. Knee a little stiff but better. May sit in the garden.', scenario, heard: false };
}
export const initialJams = [false, false, false, false, true, false];
export function dispenserSummary(jams: boolean[]) {
  const count = jams.filter(Boolean).length;
  return count === 0 ? `All ${jams.length} channels clear` : `${count} ${count === 1 ? 'channel needs' : 'channels need'} attention`;
}
export function pillDoorLocked(lockOn: boolean, state: DoseState) { return lockOn && state !== 'dispensed'; }
export const initialTimes = ['8:00 AM', '12:00 PM', '8:00 PM'];
export const slots = ['Morning', 'Noon', 'Night'];
export const initialMedicines = ['Pill Red', 'Pill Blue', 'Pill White', 'Pill Green', 'Pill Yellow', 'Pill Pink'];
export const initialSchedule = [[1, 0, 1, 0, 0, 0], [0, 1, 0, 0, 1, 0], [1, 0, 0, 1, 0, 0]];
export function adjustCount(value: number, change: number) { return Math.max(0, Math.min(3, value + change)); }
// Schedule timeline: each tap on a medicine adds one pill, and the fourth tap clears it.
export function cycleCount(value: number) { return value >= 3 ? 0 : value + 1; }
export const LOW_STOCK = 20;
export function lowStock(stocks: number[]) { return stocks.flatMap((count, i) => count < LOW_STOCK ? [i] : []); }
// Index of the next dose time still ahead today, or -1 when none is left.
export function nextDose(times: string[], now: string) { return times.findIndex(time => timeMinutes(time) > timeMinutes(now)); }
export function waitLabel(minutes: number) { return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`; }
// Example share of this week's doses taken, shown as the ring on each patient. Not computed from the session.
export const weekAdherence: Record<string, number> = { 'Margaret Ellis': 92, 'Robert Chen': 71 };
export function adherence(name: string) { return weekAdherence[name] ?? 100; }
export function validPin(pin: string) { return /^\d{4,6}$/.test(pin); }
export function requiresPin(role: 'Caregiver' | 'Patient') { return role === 'Caregiver'; }
export function validatePerson(name: string, pin: string, again: string, role: 'Caregiver' | 'Patient' = 'Caregiver') {
  if (!name.trim()) return 'Please enter a full name.';
  if (!requiresPin(role)) return '';
  if (!validPin(pin)) return 'Please use 4 to 6 numbers for your PIN.';
  if (pin !== again) return 'Your PINs do not match. Please try again.';
  return '';
}
export function cupResult(current: DoseState, answer: string): DoseState {
  return current === 'dispensed' && answer === 'empty' ? 'taken' : current;
}
// The three answers of the robot's pill model (labels.txt): empty, has_pills, no_container.
export type CupAnswer = 'empty' | 'has_pills' | 'no_container';
export const cupReadings: Record<CupAnswer, { screen: string; photo: string; alt: string; heading: string; label: string; confidence: string; message: string; ok: boolean }> = {
  empty: { screen: 'result', photo: 'empty.jpg', alt: 'Camera photo of the empty pill cup under the funnel', heading: 'The cup is empty', label: 'empty', confidence: '96%', message: 'Your morning dose is marked as taken', ok: true },
  has_pills: { screen: 'result-full', photo: 'has_pills.jpg', alt: 'Camera photo of pills still in the pill cup', heading: 'Pills are still in the cup', label: 'has pills', confidence: '98%', message: 'Not marked as taken yet. Please take your pills, then check again.', ok: false },
  no_container: { screen: 'result-missing', photo: 'no_container.jpg', alt: 'Camera photo of the funnel with no pill cup under it', heading: 'No pill cup found', label: 'no container', confidence: '97%', message: 'Put the cup back under the funnel, then check again.', ok: false },
};
export function voiceUnlocked(tried: boolean, matches: boolean) { return tried && matches; }
export function formatDoseTime(value: string) {
  const [hours, minutes] = value.split(':').map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours >= 12 ? 'PM' : 'AM'}`;
}
export function timeMinutes(value: string) {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}
export function overdueDose(state: DoseState, scheduled: string, now: string) {
  return state !== 'taken' && timeMinutes(now) - timeMinutes(scheduled) > 30;
}
export const colors = [
  ['--bg', '#EDF6D6', 'Screen background'],
  ['--surf', '#FBFDF3', 'Cards, fields and keypad keys'],
  ['--ink', '#161713', 'Text'],
  ['--mut', '#5C6452', 'Supporting text'],
  ['--line', '#D3E0B0', 'Field borders, empty tracks, switch off'],
  ['--acc', '#A9C750', 'Lime: go-somewhere buttons, selected items, the dose that is up next, reminder screen'],
  ['--feat', '#171814', 'Black: do-it buttons, feature cards, current tab, taken doses'],
  ['--featink', '#F3F7E6', 'Text on black'],
  ['--ok', '#86A92B', 'Status: fine (rings, level tubes, dots)'],
  ['--att', '#F0672F', 'Status: needs attention (overdue, low stock, wellbeing notice, alert banner)'],
];
export const measurements = [
  ['Device', '800 × 480px; 22px corner radius; no scroll on the frame', 'Fixed landscape touchscreen'],
  ['Font', 'Helvetica Neue, Helvetica, Arial', 'All screens'],
  ['Body text', '16px / 1.3', 'Rows, labels, card text'],
  ['Small text', '14px', 'Notes and status lines'],
  ['Card title', '20px / 700', 'h2'],
  ['Screen title', '26px / 700', 'h1'],
  ['Big number', '64px / 700', 'Glance card counts'],
  ['Clock', '104px / 700', 'Patient home'],
  ['Reminder heading', '72px / 700', 'Your pills are ready'],
  ['Status bar', '36px high; 14px / 700', 'Clock, next dose, low stock, lock, Wi-Fi on every screen'],
  ['Icon rail', '66px wide; 52 × 52px buttons; 16px radius', 'Patients, Stock, Schedule, Alerts, Setup, Sign out'],
  ['Screen padding', '12px; 10px gap between blocks', 'Inside the frame'],
  ['Card', '26px radius; 14px 16px padding', 'White, black (feature) or lime'],
  ['Small radius', '16px', 'Rows, tiles, keypad keys, go-somewhere buttons'],
  ['Button height', '52px; 16px / 700', 'All buttons'],
  ['Do-it button', 'Black pill', 'Save, Dispense now, Sign in, Done'],
  ['Go-somewhere button', 'Lime tile, 16px radius, arrow in a 34px white circle', 'Edit schedule, History, Use my voice'],
  ['Quiet button', 'Outlined or pale pill', 'Back, Cancel, Sign out'],
  ['On/off', '56 × 34px switch inside a 52px pill', 'Child lock'],
  ['Large button', '88px high; 28px / 700', 'Check my pill cup'],
  ['Round button', '44px circle', 'Back arrow, close'],
  ['Adherence ring', '48px (strip and side column); 5px stroke', 'Share of this week’s doses taken'],
  ['Patient strip chip', '56px high pill', 'Caregiver home, scrolls sideways'],
  ['Glance grid', '3 columns (1.25 : 1 : 1) × 2 rows; first card spans both rows', 'Caregiver home'],
  ['Side column', '410px wide; over the right of the home screen', 'One patient: Doses, Schedule, Stock, Wellbeing tabs'],
  ['Dose row', '52px min height; 16px radius', 'Black = taken, lime = up next, orange = overdue, pale = later'],
  ['Level tube', '46px wide, fully rounded', 'Pill stock, one per chamber'],
  ['Schedule card', '3 cards on a timeline; medicine tile 64px high', 'Tap a medicine to add a pill, 0 to 3'],
  ['Setup', '214px section list + rows 56px high', 'People, Dose times, Medicines, Reminder voice, Dispenser check, Child lock'],
  ['Sign-in card', '226px wide; 84px avatar', 'Swipe row; caregivers black, patients white'],
  ['Keypad', '330px wide; 3 × 4 keys', 'Caregiver PIN'],
  ['Cup photo', 'Fills the screen; answer card along the bottom', 'Pill cup check'],
  ['Alert banner', '40px button inside an orange strip', 'Caregiver home when a dose is overdue'],
  ['Motion', 'None', 'No transitions or animations on the device'],
];
