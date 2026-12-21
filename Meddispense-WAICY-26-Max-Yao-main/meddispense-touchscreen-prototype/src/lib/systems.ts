// Text for the "How it works" page. It describes the device design, not this simulated prototype.
export const needStats = {
  share: { value: '1 in 4', text: 'New Hampshire residents is 65 or older: over 23% of 1.4 million people (July 2025). It is the second-oldest state in the U.S.' },
  small: [
    { value: '+161.5%', text: 'more adults over 85 by 2050 than in 2025. By then 26.2% of residents will be 65 or older.' },
    { value: '8.9', text: 'fatal drug overdoses per 100,000 New Hampshire adults aged 65 and older.' },
  ],
};

export type DoseStep = { id: string; moment: string; name: string; does: string; problem: string; details: string[]; caption?: string; screen: string; demoLabel: string; demoNote: string };
export const doseSteps: DoseStep[] = [
  {
    id: 'voice', moment: 'Reminder', name: 'Voice Reminder',
    does: 'Speaks each reminder in the voice of a family member or caregiver.',
    problem: 'People living alone often ignore phone alerts. A voice they know is harder to ignore, and it makes the day less lonely.',
    details: ['The voice is cloned from a few seconds of recorded speech (zero-shot voice cloning). No retraining is needed.', 'A speaker encoder turns the recording into a voice embedding that holds its tone and timbre.', 'A text-to-speech model and a neural vocoder produce the audio on the Raspberry Pi 5.'],
    screen: 'voice', demoLabel: 'Open Reminder voice', demoNote: 'the reminder plays in this computer’s voice. Voice cloning is not connected.',
  },
  {
    id: 'signin', moment: 'Sign in', name: 'Sign-in and Child Lock',
    does: 'Two ways to sign in: tap a name and enter a PIN, or speak to the device.',
    problem: 'Shaky hands and poor eyesight make small screens hard to use. Ordinary dispensers also do nothing to keep pills away from children.',
    details: ['Every button is at least 52 px high with bold text, sized for tremors and low vision. Each kind of button has its own shape.', 'Voice sign-in matches the speaker’s voice to the saved owner, so a child or stranger is not let in.', 'The pill door opens only after a dose has dropped. Stock and settings need a caregiver.'],
    caption: 'Child lock: the pill path from the drums to the cup is enclosed, and the door stays shut between doses.',
    screen: 'voice-unlock', demoLabel: 'Open Voice sign-in', demoNote: 'the voice match is a fixed example. No microphone is used.',
  },
  {
    id: 'core', moment: 'Dispense', name: 'Dispensing Core',
    does: 'Drops the right number of each pill into one cup.',
    problem: 'Dispensers jam and miscount when a routine has many medicines, and someone has to keep fixing them.',
    details: ['Over 80 parts in two layers, modelled in SolidWorks.', 'Six drums, each turned by its own servo, so each medicine is dosed separately.', 'The funnel shape is borrowed from a stone mill: a wide Ø 220 mm opening that narrows to one 20 mm outlet.', 'Six laser gates count pills as they fall. Vibration motors shake the housing after each dose.'],
    caption: 'Schematic side view, not to scale.',
    screen: 'dispenser', demoLabel: 'Open Dispenser check', demoNote: 'the channel readings are examples. No dispenser is connected.',
  },
  {
    id: 'vision', moment: 'Pill cup check', name: 'Pill Cup Check',
    does: 'A camera photographs the cup and a small neural network decides whether the pills were taken.',
    problem: 'Without a check, nobody knows if a dispensed dose was actually taken. Checks that depend on the internet stop when the connection does.',
    details: ['A lightweight convolutional neural network runs on the Raspberry Pi 5. No cloud connection is needed.', 'Trained on 900 labelled photos, 300 for each answer, over 30 epochs.', 'An answer below 85% confidence counts as unsure and the check is repeated.', 'Each photo is kept as a record for the care team.'],
    caption: 'The photo is a real frame from the robot’s camera, taken from the training set.',
    screen: 'alarm', demoLabel: 'Open Pill cup check', demoNote: 'the photos are saved frames and the answer is chosen below the screen.',
  },
  {
    id: 'wellbeing', moment: 'Daily chat', name: 'Daily Chat and Wellbeing Check',
    does: 'While the pills drop, the dispenser chats with the person about their day for about five minutes. Face and voice during that chat are compared with their usual pattern.',
    problem: 'Early memory or mood changes go unnoticed when nobody visits every day, and cameras around the home feel intrusive.',
    details: ['The default voice asks how the day is going and follows up using what it remembers about the person. It ends gently: “I’ll leave you to it then!”', 'The chat is the check: nothing extra to do. It uses the camera and microphone already on the dispenser.', 'The recording goes to the caregiver’s app as an audio update they can open and listen to.', 'Transformer models turn facial expression and voice into embeddings. They are pre-trained on the CREMA-D, RAVDESS and FER-2013 emotion datasets.', 'Each reading is compared with that person’s own baseline over many days, so one tired morning does not raise an alarm.', 'A lasting shift sends a cautious notice and a log to family and the care team. It does not diagnose a condition.'],
    screen: 'chat', demoLabel: 'Open the daily chat', demoNote: 'the chat is a fixed script, the patient’s replies are examples, and nothing is analysed.',
  },
];

export const safetyPoints = [
  ['Pill check on the device', 'The camera model checks the cup after every dose without an internet connection, and a caregiver is alerted when pills are left or the cup is missing.'],
  ['Voice sign-in', 'Unlocking by voice helps people who cannot press small keys, and keeps out anyone whose voice is not saved, such as a child.'],
  ['Large buttons and text', 'Every control is sized for poor eyesight, tremors and reduced hand control.'],
  ['Reminders in a known voice', 'A familiar voice gets listened to. Face and voice readings taken at the same time can show early changes in health.'],
  ['Enclosed, jam-free pill path', 'Pills travel through closed funnels from the drums to the cup, so nobody can reach into the medicine.'],
] as const;
