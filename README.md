# 🧠 Human Authenticity Analyzer

> **LuxFace Analytics** — A real-time facial intelligence platform that analyzes emotion, age & gender, deepfake authenticity, and skin health — all in one unified system.

---

## 📌 Project Status

> **This repository is the canonical source of truth for the project.**
> Team members should fork or clone this repo as their starting point and work on feature branches in their own forks. Do **not** push breaking changes directly to this repo.

---

## ✨ Features

| Module | Description |
|---|---|
| 😄 **Emotion Detection** | Real-time 7-class emotion recognition (Happy, Sad, Angry, Fear, Disgust, Surprise, Neutral) |
| 👤 **Age & Gender** | Lightweight age regression and gender classification from webcam or uploaded image |
| 🔍 **Deepfake Detection** | Authenticity analysis using ELA (Error Level Analysis) + FFT frequency-domain spectral checks |
| 🩺 **Skin Analysis** | Skin tone classification (HSV color space) and blemish/clearness detection (Laplacian variance) |
| 🩹 **Bruise/Marks Detection** | Bounding-box detection of bruises, scars, and marks (OpenCV-based, YOLO-ready stub) |

---

## 🏗️ Architecture Overview

```
Browser (face-api.js TF.js)
  │
  ├── Client-side face gate  ─── loads weights from /frontend/public/models
  │
  └── ApiClient.ts (fetch) ──── HTTP POST multipart/form-data
        ├── → localhost:8000  (Main API — Skin Analysis)
        ├── → localhost:8001  (Age & Gender — DeepFace/FairFace)
        ├── → localhost:8002  (Emotion — DeepFace/FER2013)
        ├── → localhost:8003  (Bruise/Marks — OpenCV)
        └── → localhost:8004  (Deepfake — ELA + FFT)
```

For the full architecture diagram and data-flow documentation, see [`architecture.md`](./architecture.md).

---

## 🗂️ Repository Structure

```
human-authenticity-analyzer/
├── backend/
│   ├── api/                        # Main API gateway (port 8000) — skin analysis
│   ├── age-gender-service/         # Age & Gender microservice (port 8001)
│   ├── emotion-service/            # Emotion microservice (port 8002)
│   ├── bruise-detection-service/   # Bruise/Marks microservice (port 8003)
│   ├── deepfake-service/           # Deepfake microservice (port 8004)
│   └── venv/                       # Python virtual environment (not committed)
├── frontend/
│   ├── src/                        # Next.js app source (App Router)
│   ├── public/models/              # face-api.js TF.js model weights (static assets)
│   └── package.json
├── modules/                        # Standalone research/notebook modules per domain
│   ├── age-gender-detection/
│   ├── deepfake-detection/
│   ├── emotion-detection/
│   └── skin-analysis/
├── docs/
│   └── Architecture.pdf
├── architecture.md                 # Full system architecture & tech stack
├── components_models_datasets.txt  # Model & dataset reference per component
├── run.bat                         # One-click launcher (Windows CMD)
├── run.ps1                         # One-click launcher (PowerShell)
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites

| Tool | Version |
|---|---|
| Python | ≥ 3.10 |
| Node.js | ≥ 18.x |
| npm | ≥ 9.x |

### 1. Clone the Repository

```bash
git clone https://github.com/<your-username>/human-authenticity-analyzer.git
cd human-authenticity-analyzer
```

### 2. Set Up the Python Backend (Virtual Environment)

```bash
cd backend
python -m venv venv

# Activate (Windows CMD)
venv\Scripts\activate.bat

# Activate (PowerShell)
venv\Scripts\Activate.ps1
```

Install dependencies for each microservice:

```bash
pip install -r age-gender-service/requirements.txt
pip install -r emotion-service/requirements.txt
pip install -r bruise-detection-service/requirements.txt
pip install -r deepfake-service/requirements.txt
```

> **Note:** Each microservice has its own `requirements.txt`. The core packages are `fastapi`, `uvicorn`, `deepface`, `tf-keras`, `opencv-python-headless`, and `numpy`.

### 3. Set Up the Frontend

```bash
cd frontend
npm install
```

### 4. Launch All Services

**Windows (CMD — recommended):**

```bat
run.bat
```

**Windows (PowerShell):**

```powershell
.\run.ps1
```

This will open separate terminal windows for:

| Window | Service | Port |
|---|---|---|
| Main API | FastAPI skin analysis gateway | `8000` |
| Age & Gender | FastAPI microservice | `8001` |
| Emotion | FastAPI microservice | `8002` |
| Bruise/Marks | FastAPI microservice | `8003` |
| Deepfake | FastAPI microservice | `8004` |
| Frontend | Next.js dev server | `3000` |

Once running, open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🖥️ Running Services Individually (Manual Terminal)

Open **6 separate PowerShell terminals** from the project root and run one command per terminal. Each command activates the virtual environment and starts the service in a single line.

> **Replace** `<PROJECT_ROOT>` with the full path where you cloned the repo.
> Example: `C:\Users\DELL\Documents\human-authenticity-analyzer`

---

### Terminal 1 — Main API (Skin Analysis) · Port 8000

```powershell
cd <PROJECT_ROOT>\backend; .\venv\Scripts\Activate.ps1; python api/main.py
```

---

### Terminal 2 — Age & Gender Service · Port 8001

```powershell
cd <PROJECT_ROOT>\backend; .\venv\Scripts\Activate.ps1; python age-gender-service/main.py
```

---

### Terminal 3 — Emotion Service · Port 8002

```powershell
cd <PROJECT_ROOT>\backend; .\venv\Scripts\Activate.ps1; python emotion-service/main.py
```

---

### Terminal 4 — Bruise & Marks Detection Service · Port 8003

```powershell
cd <PROJECT_ROOT>\backend; .\venv\Scripts\Activate.ps1; python bruise-detection-service/main.py
```

---

### Terminal 5 — Deepfake Detection Service · Port 8004

```powershell
cd <PROJECT_ROOT>\backend; .\venv\Scripts\Activate.ps1; python deepfake-service/main.py
```

---

### Terminal 6 — Frontend (Next.js Dev Server) · Port 3000

```powershell
cd <PROJECT_ROOT>\frontend; npm run dev
```

---

### ✅ How to know each service is ready

| Terminal | Service | Port | Ready when you see |
|---|---|---|---|
| 1 | Main API | `8000` | `Uvicorn running on http://0.0.0.0:8000` |
| 2 | Age & Gender | `8001` | `Uvicorn running on http://0.0.0.0:8001` |
| 3 | Emotion | `8002` | `Uvicorn running on http://0.0.0.0:8002` |
| 4 | Bruise & Marks | `8003` | `Uvicorn running on http://0.0.0.0:8003` |
| 5 | Deepfake | `8004` | `Uvicorn running on http://0.0.0.0:8004` |
| 6 | Frontend | `3000` | `Local: http://localhost:3000` |

> **Tip:** Each FastAPI service exposes an interactive API playground at `/docs`.
> e.g. http://localhost:8001/docs — use it to test endpoints directly without the frontend.

---

## 🧱 Tech Stack

### Frontend

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 5 |
| UI Library | React 19 |
| Styling | Tailwind CSS v4 |
| Animations | Framer Motion 12 |
| Icons | Lucide React |
| Client-side AI | `@vladmandic/face-api` v1.7 (TensorFlow.js) |
| State | React hooks + `sessionStorage` |

### Backend

| Layer | Technology |
|---|---|
| Framework | FastAPI (Python) |
| Server | Uvicorn (ASGI) |
| Image Processing | OpenCV (`opencv-python-headless`) |
| Numerical Computing | NumPy |
| Deep Learning | DeepFace + `tf-keras` |
| File Uploads | `python-multipart` |

---

## 🤖 AI Models & Datasets

### Client-side Models (loaded from `/frontend/public/models`)

| Model | Purpose |
|---|---|
| `ssdMobilenetv1` | Primary face detection |
| `tinyFaceDetector` | Lightweight face detection (fallback) |
| `faceLandmark68Net` | 68-point facial landmark mapping |
| `faceExpressionNet` | 7-class emotion recognition |
| `ageGenderNet` | Age regression + gender classification |

### Training Datasets

| Module | Datasets |
|---|---|
| Emotion | FER2013, AffectNet, RAF-DB |
| Age & Gender | IMDB-WIKI, UTKFace, Adience |
| Deepfake | FaceForensics++, DFDC |
| Skin Tone | Fitzpatrick17k, DDI, ACNE04 |

---

## 🔑 Key Architecture Patterns

### Dual-Layer Face Detection
- **Client-side gate** (face-api.js): Validates a human face *before* making any API call — prevents wasted requests.
- **Server-side inference** (DeepFace / OpenCV): Heavy ML runs on the backend for high accuracy.

### Graceful Fallback
If `DeepFace` fails to import (e.g., missing GPU), every service falls back to a **seeded NumPy heuristic** — the UI never crashes.

### Session-based Result Transfer
Results are stored in `sessionStorage` post-analysis. The `/results/<module>` page reads from it, decoupling analysis from display.

### Microservice Independence
Each analysis module is a **fully independent FastAPI service** on its own port with its own `requirements.txt`. Start/stop any service without affecting others.

---

## 👥 Team Collaboration Guide

> This repository is maintained as the **source of truth**. Here is the recommended workflow for the team:

```
[This Repo — Source of Truth]
        │
        ▼
[Team Lead forks → their own GitHub repo]
        │
        ├── feature/emotion-upgrade     (Member A)
        ├── feature/deepfake-model-v2   (Member B)
        ├── feature/skin-yolo           (Member C)
        └── fix/age-regression-bias     (Member D)
```

1. **Team Lead** clones/forks this repo and pushes to their own GitHub repo.
2. **Each team member** clones the lead's repo and creates a feature branch per module.
3. Members open **Pull Requests** into the lead's `main` branch for review.
4. Once stable, the lead may optionally back-port improvements here as a reference update.

> **Important:** Do **not** commit `backend/venv/`, `frontend/node_modules/`, `frontend/.next/`, or any model weight files downloaded at runtime. These are gitignored.

---

## 📄 License

This project is intended for academic and research use. Refer to your team's agreed license terms.

---

*Built with love by the LuxFace Analytics team.*
