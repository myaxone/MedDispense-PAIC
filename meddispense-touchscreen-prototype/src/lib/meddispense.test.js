import { describe, expect, test } from 'bun:test';
import { adjustCount, validPin, validatePerson, requiresPin, overdueDose, cupResult, cupReadings, voiceUnlocked, cycleCount, lowStock, reminderClip, chatScript, chatClip, chatUpdate, messageToPlay, initialMessages, nextDose, waitLabel, adherence, initialTimes, initialMedicines, wellbeingWarning, reminderLine, dispenserSummary, pillDoorLocked } from './meddispense';
describe('touchscreen prototype rules', () => {
  test('family reminder names the loved one; standard voice does not', () => {
    expect(reminderLine('emily', 'Margaret', 'morning')).toBe('Hi Margaret, it’s Emily. Your morning pills are in the cup.');
    expect(reminderLine('standard', 'Margaret', 'morning')).toBe('Hello Margaret. Your morning pills are in the cup.');
  });
  test('dispenser summary counts jammed channels', () => {
    expect(dispenserSummary([false, false, false, false, false, false])).toBe('All 6 channels clear');
    expect(dispenserSummary([false, false, false, false, true, false])).toBe('1 channel needs attention');
    expect(dispenserSummary([true, false, false, false, true, false])).toBe('2 channels need attention');
  });
  test('child lock keeps the pill door shut unless a dose has dropped', () => {
    expect(pillDoorLocked(true, 'not-dispensed')).toBe(true);
    expect(pillDoorLocked(true, 'taken')).toBe(true);
    expect(pillDoorLocked(true, 'dispensed')).toBe(false);
    expect(pillDoorLocked(false, 'not-dispensed')).toBe(false);
  });
  test('combined review example creates a preventive warning', () => {
    expect(wellbeingWarning('review', true, true)).toBe(true);
  });
  test('both face and voice examples are required for a warning', () => {
    expect(wellbeingWarning('review', false, true)).toBe(false);
    expect(wellbeingWarning('review', true, false)).toBe(false);
    expect(wellbeingWarning('review', false, false)).toBe(false);
  });
  test('usual and inconclusive examples do not create health warnings', () => {
    expect(wellbeingWarning('usual', true, true)).toBe(false);
    expect(wellbeingWarning('unclear', true, true)).toBe(false);
  });
  test('pill counts stay between 0 and 3', () => {
    expect(adjustCount(0, -1)).toBe(0); expect(adjustCount(3, 1)).toBe(3);
    expect(adjustCount(1, 1)).toBe(2); expect(adjustCount(2, -1)).toBe(1);
  });
  test('PIN accepts 4 to 6 digits only', () => {
    expect(validPin('1234')).toBe(true); expect(validPin('123456')).toBe(true);
    expect(validPin('123')).toBe(false); expect(validPin('1234567')).toBe(false); expect(validPin('abcd')).toBe(false);
  });
  test('PIN confirmation must match', () => {
    expect(validatePerson('Alex', '1234', '4321')).not.toBe(''); expect(validatePerson('Alex', '1234', '1234')).toBe('');
  });
  test('patients require only a name, never a PIN', () => {
    expect(requiresPin('Patient')).toBe(false);
    expect(validatePerson('Alex', '', '', 'Patient')).toBe('');
    expect(validatePerson('', '', '', 'Patient')).toBe('Please enter a full name.');
  });
  test('caregivers still require a PIN', () => {
    expect(requiresPin('Caregiver')).toBe(true);
    expect(validatePerson('Alex', '', '', 'Caregiver')).not.toBe('');
  });
  test('alerts start only past 30 minutes from the original scheduled time', () => {
    expect(overdueDose('dispensed', '08:00', '07:59')).toBe(false);
    expect(overdueDose('dispensed', '08:00', '08:29')).toBe(false);
    expect(overdueDose('dispensed', '08:00', '08:30')).toBe(false);
    expect(overdueDose('dispensed', '08:00', '08:31')).toBe(true);
    expect(overdueDose('not-dispensed', '20:00', '20:31')).toBe(true);
  });
  test('taken doses never generate overdue alerts', () => {
    expect(overdueDose('taken', '08:00', '08:31')).toBe(false);
    expect(overdueDose('taken', '08:00', '23:59')).toBe(false);
  });
  test('empty cup marks a dispensed dose taken', () => { expect(cupResult('dispensed', 'empty')).toBe('taken'); });
  test('pills still in cup leave dose dispensed but not taken', () => { expect(cupResult('dispensed', 'has_pills')).toBe('dispensed'); });
  test('a missing cup leaves the dose dispensed but not taken', () => { expect(cupResult('dispensed', 'no_container')).toBe('dispensed'); });
  test('the cup check has the three answers of the pill model, each with its own screen and photo', () => {
    expect(Object.keys(cupReadings)).toEqual(['empty', 'has_pills', 'no_container']);
    expect(new Set(Object.values(cupReadings).map(r => r.screen)).size).toBe(3);
    expect(Object.values(cupReadings).filter(r => r.ok).length).toBe(1);
  });
  test('voice sign-in needs an attempt and a matching voice', () => {
    expect(voiceUnlocked(false, true)).toBe(false);
    expect(voiceUnlocked(true, false)).toBe(false);
    expect(voiceUnlocked(true, true)).toBe(true);
  });
  test('tapping a medicine on the schedule goes 0, 1, 2, 3 and back to 0', () => {
    expect([0, 1, 2, 3].map(cycleCount)).toEqual([1, 2, 3, 0]);
  });
  test('stock under 20 pills is low', () => {
    expect(lowStock([42, 28, 56, 18, 35, 12])).toEqual([3, 5]);
    expect(lowStock([20, 20, 20, 20, 20, 20])).toEqual([]);
  });
  test('next dose is the first time still ahead today', () => {
    expect(nextDose(['08:00', '12:00', '20:00'], '07:45')).toBe(0);
    expect(nextDose(['08:00', '12:00', '20:00'], '08:00')).toBe(1);
    expect(nextDose(['08:00', '12:00', '20:00'], '20:30')).toBe(-1);
  });
  test('waits read as minutes, then hours and minutes', () => { expect(waitLabel(15)).toBe('15 min'); expect(waitLabel(235)).toBe('3 h 55 min'); });
  test('a new patient starts with a full adherence ring', () => { expect(adherence('Someone New')).toBe(100); expect(adherence('Robert Chen')).toBe(71); });
  test('after the reminder, the newest unheard message plays; heard ones do not', () => {
    expect(messageToPlay(initialMessages['Margaret Ellis']).title).toBe('Good morning, Mum');
    expect(messageToPlay(initialMessages['Margaret Ellis'].map(m => ({ ...m, heard: true })))).toBeUndefined();
    expect(messageToPlay(undefined)).toBeUndefined();
  });
  test('sample clips exist only for Margaret’s morning reminder; other names use the spoken fallback', () => {
    expect(reminderClip('emily', 'Margaret', 'morning')).toBe('emily.mp3');
    expect(reminderClip('david', 'Margaret', 'morning')).toBe('david.mp3');
    expect(reminderClip('emily', 'Robert', 'morning')).toBeUndefined();
  });
  test('the daily chat opens with the patient’s name and closes by leaving them to it', () => {
    const script = chatScript('Margaret');
    expect(script[0].ai).toBe('Good morning, Margaret. How is your day going so far?');
    expect(script[script.length - 1].ai).toBe('I’ll leave you to it then! Excited to hear your next update.');
    expect(chatClip('Margaret', 0)).toBe('chat-1.mp3'); expect(chatClip('Robert', 0)).toBeUndefined();
  });
  test('a finished chat becomes an unheard audio update carrying its wellbeing reading', () => {
    const update = chatUpdate('review', 'Today · 8:05 AM');
    expect(update.kind).toBe('chat'); expect(update.heard).toBe(false); expect(update.scenario).toBe('review');
  });
  test('not-dispensed dose cannot be marked taken', () => { expect(cupResult('not-dispensed', 'empty')).toBe('not-dispensed'); });
  test('three requested dose times and six medicines', () => { expect(initialTimes).toEqual(['8:00 AM', '12:00 PM', '8:00 PM']); expect(initialMedicines.length).toBe(6); });
});
