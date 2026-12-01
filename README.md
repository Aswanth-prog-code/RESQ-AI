# RESQ AI — Intelligent Disaster Assessment & Emergency Response Platform

RESQ AI is a full-stack disaster intelligence, geospatial situational awareness, and multi-agent emergency response platform. It pairs a high-contrast tactical landing experience with an interactive **Command Centre** powered by **Google Maps Platform**, **Google Gemini AI**, and a browser-native **Voice & Text Tactical Assistant**.

> **Note on Sample Telemetry:** Built-in map incidents, infrastructure parcels, UAV feeds, and flood polygons are clearly labeled as **DEMO DATA** (simulated Cyclone Vajra / Brahmaputra Delta scenario) for safe demonstration and evaluation.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Problem Statement](#problem-statement)
- [Objectives](#objectives)
- [Features](#features)
- [Technologies Used](#technologies-used)
- [Project Structure](#project-structure)
- [Installation and Setup](#installation-and-setup)
- [How to Run the Application](#how-to-run-the-application)
- [API Endpoints](#api-endpoints)
- [Security & Environment Hygiene](#security--environment-hygiene)

---

## Project Overview

During severe floods and cyclones, emergency coordinators must fuse fragmented satellite imagery, drone telemetry, field reports, and road-closure updates within minutes. **RESQ AI** unifies these workflows into one responsive web platform consisting of:

1. **Platform Landing Page**: Explains the multi-sensor ingestion pipeline (Optical, SAR, UAV, DEM), interactive before/after flood comparison, multi-agent workflow, and agency briefing request modal.
2. **RESQ AI Command Centre**: A real-time operational workspace featuring an interactive Google Map with severity-coded markers, multimodal aerial/UAV computer vision analysis, 6-agent AI orchestration, OASIS CAP v1.2 situation report (SITREP) generation, and a floating voice/text assistant synchronized directly with the map.

---

## Problem Statement

Disaster response teams frequently suffer from:
- **Fragmented situational data** split across static maps, isolated spreadsheets, and raw UAV feeds.
- **High cognitive load** when filtering critical vs. moderate incidents during rapidly evolving flood surges.
- **Slow manual triage and reporting**, delaying life-saving dispatch routing and standardized Situation Reports.
- **Hands-busy field/ops constraints**, where operators need rapid spoken queries and instant visual map focus rather than complex manual filtering.

---

## Objectives

- Deliver an intuitive, responsive disaster command interface with dark-mode operational clarity.
- Visualize disaster zones, rescue corridors, flood polygons, and severity levels (`CRITICAL`, `HIGH`, `MODERATE`, `LOW`) on an interactive **Google Maps Platform** map.
- Enable **secure server-side Gemini AI** capabilities for voice/text triage commands, aerial imagery damage inference, multi-agent consensus orchestration, and CAP v1.2 SITREP generation—with automatic exponential-backoff retry and fallback resilience.
- Provide **hands-free Voice Assistant** control using the Web Speech API (`SpeechRecognition` & `SpeechSynthesis`) tightly coupled to map filtering and marker highlighting.
- Keep all private credentials (`GEMINI_API_KEY`) strictly on the backend and never expose secrets to client code.

---

## Features

- **Interactive Google Maps Platform Dashboard**
  - Powered by `@vis.gl/react-google-maps` with `AdvancedMarker`, custom severity `Pin` markers, and detailed `InfoWindow` overlays.
  - Switchable base map layers (Hybrid, Satellite, Roadmap, Terrain), flood inundation polygons, rescue corridors, and live traffic toggle.
  - Severity filters (`ALL`, `CRITICAL`, `HIGH`, `MODERATE`, `LOW`), geodesic distance ruler, and GeoJSON export.
  - Clearly labeled **DEMO DATA** incident markers with EMS-98 damage grading, affected summaries, and recommended dispatch actions.
- **AI Voice & Text Tactical Assistant**
  - Browser Web Speech API (`SpeechRecognition`) speech-to-text with microphone permission handling, live interim transcript stream, listening animation, and `Start` / `Stop` / `Stop Speaking` controls.
  - Text command fallback and one-click sample disaster commands (e.g., *"Show high severity disaster locations."*, *"What is the most affected area?"*).
  - Browser `SpeechSynthesis` spoken AI answers with mute/unmute toggle.
  - **Map Sync**: Voice/text queries dynamically filter map severity, highlight matching pins, and pan/focus the map onto the relevant incident without inventing locations.
- **Multimodal Satellite & UAV Vision Inference (`/api/analyze-imagery`)**
  - Upload aerial/satellite images or test sample reconnaissance feeds (`drone-recon`, `sar-delta`, `brahmaputra-map`) to detect trapped civilians, flooded infrastructure, water depth estimates, and bounding boxes.
- **6-Agent Consensus Orchestration & CAP SITREP (`/api/orchestrate-agents`, `/api/generate-sitrep`)**
  - Generates structured operational directives across specialized agents and OASIS CAP v1.2 Situation Reports.
- **Resilient Backend AI Handling**
  - Server-side `@google/genai` client using `gemini-4-hydrogen` with automatic exponential-backoff retries and fallback to `gemini-3.1-flash-lite` on temporary `503` high-demand errors.

---

## Technologies Used

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React, Motion
- **Mapping & Geospatial**: Google Maps Platform (`@vis.gl/react-google-maps`, `@types/google.maps`)
- **Voice & Speech**: Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) & `SpeechSynthesis`
- **Backend**: Node.js, Express 4, `tsx`, `dotenv`
- **AI / Multimodal**: Google Gemini API via `@google/genai` (`gemini-4-hydrogen` primary, `gemini-3.1-flash-lite` fallback)

---

## Project Structure

```text
├── index.html                  # HTML entry point & metadata
├── metadata.json               # App manifest & permissions
├── package.json                # Dependencies & npm scripts
├── server.ts                   # Express API server + Vite dev/static middleware
├── tsconfig.json               # TypeScript configuration
├── vite.config.ts              # Vite + Tailwind CSS configuration
├── .env.example                # Required environment variable template (no secrets)
├── .gitignore                  # Git exclusion rules
└── src/
    ├── App.tsx                 # Root view switcher (Landing <-> Command Centre)
    ├── main.tsx                # React mount & global error/quota guard
    ├── index.css               # Tailwind CSS theme tokens
    ├── assets/images/          # Satellite, SAR, and UAV reconnaissance imagery
    ├── data/resqData.ts        # Grounded DEMO DATA incidents, corridors & agents
    ├── types/resq.ts           # Shared TypeScript interfaces
    └── components/
        ├── PlatformLanding.tsx # Public landing page & sensor showcase
        ├── AgencyBriefingModal.tsx
        ├── ResilientImage.tsx
        ├── ResqEmblem.tsx
        └── command/
            ├── CommandCentre.tsx        # Main Command Centre shell & state
            ├── CartographicMapSection.tsx # Google Maps interactive dashboard
            ├── VisionAndUavSection.tsx  # Satellite/UAV CV inference & feeds
            └── VoiceAssistantPanel.tsx  # Floating AI Voice & Text Assistant
```

---

## Installation and Setup

### 1. Prerequisites
- **Node.js** `v20+` (recommended `v22+`) and **npm**
- A **Google Gemini API Key** (from Google AI Studio)
- A **Google Maps JavaScript API Key** (with Maps JavaScript API enabled in Google Cloud)

### 2. Clone & Install Dependencies

```bash
git clone <your-github-repo-url>
cd <repo-folder>
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your own keys locally:

```bash
cp .env.example .env
```

Edit `.env`:

```env
GEMINI_API_KEY="your_actual_gemini_api_key"
VITE_GOOGLE_MAPS_API_KEY="your_actual_google_maps_api_key"
PORT=3000
APP_URL="http://localhost:3000"
```

> **Important:** `.env` is excluded by `.gitignore`. Never commit your `.env` file or real API keys to GitHub.

---

## How to Run the Application

### Development Mode (Express Backend + Vite Frontend on Port 3000)

```bash
npm run dev
```

Open `http://localhost:3000` in Chrome or Edge (recommended for full Web Speech API voice input and speech synthesis support).

### Type-Check & Production Build

```bash
npm run lint
npm run build
```

### Production Mode

```bash
NODE_ENV=production npm start
```

---

## API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Backend health, Gemini configuration status, and active model chain |
| `POST` | `/api/voice-command` | Processes voice/text queries with Gemini and returns spoken text + map filter/highlight actions |
| `POST` | `/api/analyze-imagery` | Multimodal Gemini Vision damage & flood detection over uploaded or sample aerial imagery |
| `POST` | `/api/orchestrate-agents` | Runs 6-agent disaster consensus synthesis |
| `POST` | `/api/generate-sitrep` | Generates an OASIS CAP v1.2 Situation Report |
| `POST` | `/api/briefing-request` | Submits agency briefing contact requests from the landing page |

---

## Security & Environment Hygiene

- `GEMINI_API_KEY` is accessed **only** on the Node.js/Express backend (`server.ts`) and is never bundled into `src/` or returned in API responses.
- Upstream error messages are sanitized before logging or returning to the client.
- `.env*` files are blocked from HTTP serving by Express and ignored by Git via `.gitignore`.
