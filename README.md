# MedDispense

A home medication dispenser for older adults who live alone. It reminds them in a familiar voice, drops the right pills at the right time, checks with a camera that the pills were taken, and tells a caregiver when something is wrong.

Built by Max Yao for US Presidential SI Challenge 2026.

| | |
| --- | --- |
| **Website** | https://myaxone.github.io/Meddispense-WAICY-26-Max-Yao/ |
| **App demo, touchscreen** | https://myaxone.github.io/Meddispense-WAICY-26-Max-Yao/app/ |
| **App demo, phone** | https://myaxone.github.io/Meddispense-WAICY-26-Max-Yao/app/#phone |
| **Slides** | https://myaxone.github.io/Meddispense-WAICY-26-Max-Yao/slides/ (the website as a presentation, with the 3D model, AI drawings and live app demo; arrow keys to move, F for full screen, G for the slide list) |

![The MedDispense prototype](assets/prototype-front.jpg)

## What it does

| System | What it does |
| --- | --- |
| **Dispensing core** | Six chambers, each with its own servo-driven drum. A laser gate under each drum counts every pill, a funnel guides it to one pill box, and a vibration motor frees stuck pills. |
| **Pill cup check** | After each dose a camera photographs the pill box. A small neural network on the Raspberry Pi 5 answers one of three things: empty, pills still there, or no box. Trained on 900 labelled photos. |
| **Voice reminder** | Reminders are spoken in the voice of a family member, cloned from a few seconds of recorded speech. Caregivers can also leave voice messages that play after the reminder. |
| **Daily chat and wellbeing check** | While the pills drop, the dispenser chats with the person about their day. Face and voice during the chat are compared with that person's own baseline, and the recording goes to the caregiver as an audio update. |
| **App** | One interface on the dispenser's touchscreen and on a phone, for caregivers and patients. PIN or voice sign-in, and a child lock. |

## What is real and what is a demo

- **Real, on the robot:** the hardware, the servo control, the touchscreen program in Python, and the pill-cup model (`Meddispense/`).
- **Design prototype:** the app at `/app/` is a clickable prototype. Its results are fixed examples, and no robot, AI model or network is connected to it.
- **Stand-ins:** the voices on the website and in the app are sample voices, not cloned family voices. The daily chat follows a fixed script.
- **Not built yet:** voice cloning, the daily chat, the wellbeing model, and the link between a phone and the dispenser.

## What is in this repository

| Path | Contents |
| --- | --- |
| `index.html`, `assets/` | The project website (one page, served by GitHub Pages). |
| `app/` | The built app demo that the website links to. Generated from `meddispense-touchscreen-prototype/`; do not edit by hand. |
| `meddispense-touchscreen-prototype/` | Source of the app demo: React, TypeScript and Vite. Touchscreen and phone formats share one set of data. |
| `Meddispense/` | Code that runs on the robot: the touchscreen program, servo control, and the pill-cup check with its trained model. Also the 900 training photos (`empty/`, `has_pills/`, `no_container/`), the US Presidential SI Challenge 2026 slides and the video script. |
| `dispenser-robot-explorer/` | The 3D model of the dispenser: geometry read from the SolidWorks assembly, the Blender build, the take-apart animation, and the slide deck. |

## Run the app demo locally

```sh
cd meddispense-touchscreen-prototype
npm install
npm run dev        # http://localhost:8080  (phone app: http://localhost:8080/#phone)
npx bun test       # rules: dose alerts, schedule, stock, audio
```

To update the hosted copy after a change:

```sh
npx vite build --base=./
rm -rf ../app && cp -R dist ../app
```

## Run on the robot

The robot is a Raspberry Pi 5 with a 7-inch touchscreen, six servos, six laser gates and a USB camera.

```sh
cd Meddispense
python3 meddispensefinal.py              # on the robot, full screen
python3 meddispensefinal.py --simulate   # on a laptop, with a pretend robot
python3 pill_check.py                    # check the pill box once with the camera
```

`pill_check.py` needs `pill_model.tflite` and `labels.txt` from `pill_check_for_robot/` in the same folder.

## Hardware

- Raspberry Pi 5, 7-inch touchscreen, USB camera
- Six servo-driven drums and six laser-gate pill counters
- Vibration motor, funnel, and a pill box on magnetic rails
- About 80 parts, modelled in SolidWorks

## Contact

Max Yao · mdyhk2019@gmail.com
