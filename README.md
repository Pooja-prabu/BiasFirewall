# Bias Firewall

Bias Firewall is a local analysis tool for reviewing prompts, policies, and decision criteria for text signals that may relate to protected attributes or proxy variables.

The project includes a browser-based analysis studio, a Python detector service, and a separate Node.js API. The analysis studio currently sends text to the local detector and displays heuristic findings for human review.

## Frontend

The analysis studio lets you:

- Paste up to 50,000 characters for review.
- Try sample hiring and lending criteria.
- View a 0–100 bias indicator, detected protected attributes, and potential proxy variables.
- Review matched text, heuristic confidence values, and suggested decision points.
- Check whether the local detector is available.

### Screenshots

Add your screenshots of the current analysis studio here when they are ready.

## How analysis works

```text
Browser analysis studio
        │  POST /analyze
        ▼
Python FastAPI detector (:5001)
        ├── protected-attribute keyword and pattern checks
        ├── proxy-variable pattern checks
        └── weighted heuristic indicator (0–100)
```

The detector uses keyword and pattern-based rules; it does not determine intent, prove discrimination, or make decisions about people. Results can include false positives or miss context, so review findings before acting on them.

The Node.js API is a separate companion service. It provides routes for authentication, chat, bias reports, dashboards, logs, and retraining exports. It also contains an LLM pipeline with provider adapters for Google, NVIDIA, and GitHub Models. The current static analysis studio talks directly to the Python detector rather than to this API.

## Run locally

You will need Python 3.10 or newer and Node.js for the optional API.

### 1. Start the detector

From the repository root:

```bash
cd bias-detector-tool
python -m venv .venv
```

Activate the virtual environment:

```bash
# macOS / Linux
source .venv/bin/activate

# Windows PowerShell
.\.venv\Scripts\Activate.ps1
```

Install the Python dependencies and run the service:

```bash
python -m pip install -r requirements.txt
python -m uvicorn detector:app --host 127.0.0.1 --port 5001 --reload
```

The detector health endpoint is available at `http://127.0.0.1:5001/health`.

### 2. Serve the frontend

In a second terminal, from the repository root:

```bash
cd frontend
python -m http.server 5173
```

Open `http://localhost:5173`. Keep the detector running while using the analysis studio.

### 3. Run the Node.js API (optional)

In another terminal:

```bash
cd backend
npm ci
npm start
```

The API listens on `http://localhost:3000` by default. It uses a local SQLite database unless Supabase connection settings are provided. LLM and Supabase features require their respective credentials. Configure secrets through environment variables or a local `.env` file at the repository root; do not commit credentials.

## Detector API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Check detector status |
| `POST` | `/analyze` | Analyze text and return the indicator and findings |

Example request:

```json
{
  "text": "Review applicants from affluent neighborhoods with stable employment histories."
}
```

The analysis endpoint accepts text from 1 to 50,000 characters. Its response includes `input_bias_score`, `protected_attributes`, `proxy_variables`, and `decision_points`.

## Project layout

```text
frontend/                 Static analysis studio (HTML, CSS, JavaScript)
bias-detector-tool/       FastAPI detector and heuristic analysis rules
backend/                  Express API, pipeline, provider adapters, and database access
docs/                     API and implementation notes
start.sh                  Existing unified startup script
```

## Configuration

The Node.js API reads configuration from environment variables, including:

- `PORT` and `CORS_ORIGIN`
- `BIAS_DETECTOR_URL` and `BIAS_THRESHOLD`
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`
- `GOOGLE_API_KEY`, `NVIDIA_API_KEY`, and `GITHUB_API_KEY`
- `ENCRYPTION_SECRET`

Only provide the credentials needed for the services you configure. Keep secret values out of source control.
