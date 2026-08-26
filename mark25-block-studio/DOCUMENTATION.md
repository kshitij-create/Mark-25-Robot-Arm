# Mark25 Block Studio

Educational robotic-arm programming platform built with Next.js 14, Blockly, and Three.js.

## Overview

Mark25 Block Studio lets students program a Mark25 robotic arm using visual blocks, preview movements in a 3D viewer, and send commands to real hardware via Web Serial.

## Quick Start

```bash
npm install
npm run dev
```

The server prints three URLs on startup:

- **Local:** `http://localhost:3000`
- **Network:** `http://<LAN-IP>:3000`
- **mDNS:** `http://mark25.local:3000`

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server via `server.js` |
| `npm run build` | Build Next.js for production |
| `npm start` | Start production server via `server.js` |

## Environment Variables

Set in `.env.local` (not committed):

| Variable | Description |
|----------|-------------|
| `JWT_SECRET` | Secret key for signing JWTs |
| `PORT` | HTTP port (default `3000`) |
| `MDNS_HOSTNAME` | mDNS hostname without `.local` (default `mark25`) |

## Project Structure

```
mark25-block-studio/
├── server.js              Custom Node server (Next.js + mDNS)
├── app/                   Next.js App Router pages and API routes
├── components/            React UI components
├── lib/                   Shared utilities (db, auth, blockly, kinematics, serial)
├── firmware/              ESP32-S3 Arduino sketch
├── data/                  JSON-file database (auto-created)
└── styles/                Global CSS
```

## Roles

- **Super Admin** — creates schools, platform-wide management
- **School Admin** — manages student roster, views activity
- **Student** — uses the Blockly studio to program the arm

## Status

Scaffolding only — business logic will be implemented in subsequent prompts.
