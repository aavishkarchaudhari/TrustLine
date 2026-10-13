# TrustLine Backend Service

FastAPI-based fraud risk assessment engine for suspicious voice interactions. Orchestrates Trust Graph identity evaluation, Request Analysis, Behavioral Anomaly detection, Whisper ASR speech transcription, and remote Voice Analysis evidence scoring.

---

## 1. Environment Configuration

Copy `.env.example` to `backend/.env` (or project root `.env`). The backend reads settings via Pydantic `BaseSettings`:

```env
# Application Core
APP_NAME=trustline
ENVIRONMENT=development
MONGODB_URI=mongodb://localhost:27017/trustline
SECRET_KEY=your_jwt_secret_key_here
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=60
BACKEND_PORT=8000
FRONTEND_PORT=5173

# Speech Recognition (Whisper)
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_WHISPER_MODEL=whisper-1

# Colab-Hosted Voice Analysis API (TrustLine Audio Models)
TRUSTLINE_API_URL=https://pregnant-magnify-undoing.ngrok-free.dev
TRUSTLINE_HEALTH_URL=https://pregnant-magnify-undoing.ngrok-free.dev/health
TRUSTLINE_ANALYZE_URL=https://pregnant-magnify-undoing.ngrok-free.dev/analyze
TRUSTLINE_API_KEY=your_colab_api_key_here
```

### Security Guarantees:
- `TRUSTLINE_API_KEY` is loaded exclusively from environment variables and is never hardcoded.
- The API key is stripped from all client responses, logs, health checks, and database documents.

---

## 2. Voice-Analysis Pipeline Integration

The Google Colab runtime hosts synthetic audio anti-spoofing models (including AASIST and Dhwani). The backend integrates this service via `app.services.voice_analysis_service.VoiceAnalysisService`:

### Endpoints:
1. **Audio Assessment**: `POST /api/assessments/audio`
   - Accepts multipart form data with audio file (`.mp3`, `.wav`, `.m4a`, etc., max 25 MB).
   - Transcribes audio via OpenAI Whisper (or test ASR provider).
   - Asynchronously sends audio bytes to `TRUSTLINE_ANALYZE_URL` with header `X-API-Key: <TRUSTLINE_API_KEY>` and field `file`.
   - Strips any Colab filesystem CSV paths (`/content/...`) and preserves raw JSON model outputs (`summary`, `dhwani`, `aasist`) under `voice_analysis`.
   - Extracts spoof evidence safely without assuming arbitrary logit polarity or treating raw scores as probabilities.
   - Forwards evidence to `RiskEngine` where the `voice` group is capped at 10 points (Rule P3: voice spoof is evidence, never a definitive verdict).
   - Discards raw audio bytes immediately after processing (Privacy by default, Rule 10 & FR-PV-2).

2. **System Health Check**: `GET /api/health`
   - Returns service status, database connectivity (`connected` / `unavailable`), and voice service reachability (`reachable` / `unreachable` / `not_configured`).

3. **Voice Service Health Check**: `GET /api/health/voice`
   - Directly checks reachability of `TRUSTLINE_HEALTH_URL`.
   - Never exposes the API key.
   - Explicitly flags `model_inference_verified: false` to remind operators that remote endpoint reachability does not guarantee active GPU inference readiness.

---

## 3. Failure Handling & Graceful Degradation

If the remote Colab API or ngrok tunnel encounters issues, the backend enforces the following principles:

- **No Assessment Crashes**: If voice analysis times out, receives an HTTP 401/500, encounters a connection error, or receives non-JSON data, the overall fraud assessment still succeeds using all other available evidence sources (Trust Graph, Request Analyzer, Behavior Analyzer).
- **Zero Risk Penalty for Outages (Rule P5)**: Missing or failed voice analysis contributes `0` points to the fraud risk score and is explicitly recorded in `missing_data` (e.g. `"Voice authenticity analysis unavailable (timed out)"`).
- **No Fabricated Verdicts**: The system never fakes a successful analysis or assumes genuine/spoofed status when the remote service is unavailable.

---

## 4. How to Test the Integration

All automated unit and API integration tests use mocked HTTP responses (`unittest.mock` and `httpx.Response`). **Tests never make live network requests or consume paid API quotas.**

### Run all backend tests:
```bash
# Windows
.venv\Scripts\python.exe -m pytest

# Linux / macOS / Docker
pytest
# or via Docker
docker compose exec backend pytest
```

### Run voice analysis unit tests:
```bash
pytest tests/unit/test_voice_analysis_service.py
```
Tests cover:
- Successful spoof detection with score extraction and path stripping
- Successful genuine/bonafide classification (0.0 points)
- HTTP 401 invalid credentials handling
- Network connection timeout handling
- Unreachable ngrok tunnel handling
- Malformed / non-JSON responses
- Health check verification without credential leakage

### Run assessment API integration tests:
```bash
pytest tests/api/test_assessments.py
```

### Run import boundary lint tests:
Verifies that `app/core/` domain logic remains framework-free:
```bash
pytest tests/unit/test_import_rules.py
```

---

## 5. Limitations of Google Colab Runtime & ngrok Tunnel

When running models in Google Colab exposed through ngrok, keep the following operational constraints in mind:

1. **Ephemeral Tunnel URLs**:
   - Free ngrok sessions assign random subdomains (e.g., `https://pregnant-magnify-undoing.ngrok-free.dev`).
   - If the ngrok agent restarts or Colab is re-executed, a new URL is generated. You must update `TRUSTLINE_API_URL`, `TRUSTLINE_HEALTH_URL`, and `TRUSTLINE_ANALYZE_URL` in `.env` accordingly.

2. **Colab Execution Timeouts & Disconnection**:
   - Google Colab free runtimes disconnect after 90 minutes of browser inactivity or 12 hours of total run time.
   - When disconnected, backend requests to the voice service will immediately report `unreachable` or `timeout`.

3. **GPU Sleep & Cold-Start Latency**:
   - If no requests are received for several minutes, GPU memory pages may be swapped out or the Colab notebook may throttle CPU/GPU execution.
   - The first request after an idle period may take 15–30 seconds to complete inference. The backend timeout is configured to 45 seconds to accommodate cold starts.

4. **ngrok Free Tier Rate & Bandwidth Limits**:
   - Free ngrok tunnels enforce limits on concurrent connections and monthly data transfer.
   - Large audio uploads (approaching 25 MB) may throttle or trigger `429 Too Many Requests`.

5. **Colab File Paths Are Not Local**:
   - Output paths returned by Colab (such as `/content/.../*.csv`) exist solely on the temporary Colab virtual machine. The backend sanitizes and strips these paths, extracting only structured JSON metrics.
