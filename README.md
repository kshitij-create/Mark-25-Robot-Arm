# Mark-25 Block Studio

A visual robotics programming platform for teaching 6-axis robotic arm
control. Students snap together drag-and-drop blocks — no code required —
watch their program animate a live 3D simulation of the arm in the
browser, and optionally drive a **real physical arm** over USB if one is
connected. Built for multi-school deployment: every school gets its own
isolated roster, and teachers get a dashboard showing exactly what each
student has run.

Runs entirely on one machine with one command. No cloud account, no
external database, no cost.

---

## Features

- 🧩 **Real Blockly workspace** with a custom Mark-25 block set —
  movement, end-effector control, timing, and loops
- 🦾 **Live 3D simulation** (Three.js) that animates exactly what's
  programmed, joint by joint
- 🔌 **Optional real hardware control** over Web Serial to an ESP32-S3 —
  the same program that plays in simulation can drive a physical arm,
  with timing locked to the hardware's actual completion, not a guess
- 🧲 **Unified end-effector system** — swap between suction cup, gripper,
  screwdriver bit, and vacuum nozzle from a block, a manual click, or the
  physical hardware itself, and everything (3D model, badge, log) stays
  in sync no matter which
- 🏫 **Three-tier accounts** — Super Admin, School Admin, Student — with
  server-enforced isolation so one school can never see another's data
- 📊 **Teacher dashboard** — live online/offline status, login counts,
  and a full per-student run history (every joint move, every effector
  change, exact timestamps) and effector-calibration history
- 💾 **Save/load programs** tied to a student's account, not their device
- 🌐 **Local-network friendly** — reachable at `localhost`, your LAN IP,
  or the friendly `mark25.local` address via mDNS

---

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js (App Router) |
| Backend runtime | Node.js via a custom `server.js` |
| Database | Single JSON file, atomic writes, zero setup |
| Auth | bcrypt password hashing + JWT sessions |
| Visual programming | [Blockly](https://developers.google.com/blockly) |
| 3D visualization | [Three.js](https://threejs.org/) |
| Hardware link | Web Serial API ↔ ESP32-S3 (Chrome/Edge only) |
| Local discovery | mDNS via `multicast-dns` |

---

## Getting started

### Prerequisites
- Node.js 18+
- Chrome or Edge (required only for the hardware-connection features —
  everything else works in any modern browser)

### Install

```bash
git clone <repo-url> mark25-block-studio
cd mark25-block-studio
npm install
```

Create a `.env.local` file in the project root:

```
JWT_SECRET=<any long random string>
```

### Run

```bash
npm run dev
```

The terminal will print three URLs the app is reachable at
(`localhost:3000`, your LAN IP, and `mark25.local:3000`), and — **only on
the very first run** — a generated Super Admin username and password.
**Save that password immediately; it's never shown again.**

From there:
1. Sign in as Super Admin → create a school → note its School Code and
   the first admin's credentials.
2. Hand the School Code and admin login to that school's teacher.
3. Students register themselves using the School Code the teacher gives
   them.

> ⚠️ Only **one machine** should run the server per group of users
> sharing a roster — each running copy has its own independent database.

---

## Project structure

```
mark25-block-studio/
├── server.js              # boots Next.js + mDNS together — start here
├── app/
│   ├── login/              # the three role-based login screens
│   ├── studio/              # the student programming environment
│   ├── dashboard/            # super-admin and school-admin views
│   └── api/                   # all backend routes (auth, schools,
│                                  programs, runs, calibration)
├── components/
│   ├── auth/                 # login form
│   ├── studio/                 # Blockly workspace, 3D viewer, effector
│   │                             panel, serial console, run controls
│   └── dashboard/               # student table, detail panel, school list
├── lib/
│   ├── db.js                  # the only file that touches the database
│   ├── auth.js                  # hashing, JWT, session tracking
│   ├── withAuth.js                # route protection + school isolation
│   ├── blockly/                    # block definitions + the compiler
│   ├── kinematics/armModel.js        # joint names, limits, geometry
│   ├── effector/effectorController.js  # single source of truth for
│   │                                       effector state
│   └── serial/webSerialProtocol.js       # talks to the physical arm
├── firmware/
│   └── mark25_esp32s3_serial.ino    # flash onto the physical controller
├── data/mark25-data.json      # the database — auto-created, back it up
└── styles/globals.css         # every design token used across the app
```

For a deeper explanation of every file's role and how to customize each
part of the app, see **`PROJECT-HANDOFF.md`**. For the original
functional specification this project was built from, see
**`DOCUMENTATION.md`**.

---

## Testing

A quick regression pass worth running after setup or any change near
auth/database/serial code:

1. **School isolation** — with a School A admin token, try to fetch
   School B's roster. This must return `403`.
2. **Loop expansion** — a `repeat 3 times` block wrapping two moves
   should run six moves, not three.
3. **Effector consistency** — clicking any effector option should update
   the 3D model, the badge, and the log together, every time.
4. **Run history accuracy** — a run stopped early should log the exact
   number of steps that *finished*, not attempted, and be visually
   marked as incomplete.
5. **Save/load across devices** — a saved program should reload
   identically when logging in from a different browser.
6. **Hardware ack timing** *(if hardware is connected)* — each step
   should wait for a real `OK` from the ESP32-S3 before the next one
   sends, and a disconnected arm should log a timeout after 6 seconds
   rather than freezing.

The full ten-point checklist with exact steps lives in
`PROJECT-HANDOFF.md`.

---

## Hardware setup (optional)

The studio is fully usable — including Run/Stop against the 3D
simulation — with no hardware attached at all. To drive a real arm:

1. Flash `firmware/mark25_esp32s3_serial.ino` onto an ESP32-S3.
2. Wire in real motor-driving code for the five stub functions
   (`hw_moveJoint`, `hw_gripper`, `hw_homeAll`, `hw_setEffector`,
   `readEffectorIdFromHardware`) — each must be **blocking**, since the
   firmware signals completion the instant the function returns.
3. In the studio, click **Connect Hardware** (Chrome/Edge only) and pick
   the ESP32-S3 from the browser's device picker.

---

## Known limitations

- Local-network only by design — no cloud hosting.
- "Online" status reflects a valid session token, not an open tab; a
  closed tab still shows Online until the 12-hour token expires.
- The JSON-file database targets classroom scale (dozens to a few
  hundred students), not a full SQL database.
- Hardware motor control ships as a tested protocol/handshake skeleton —
  real motor-driving code must be wired in per your specific hardware.

---

## License

Add your chosen license here (e.g. MIT) before publishing.
