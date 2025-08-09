# CancerRegistry.ai (Simulation)

AI-Powered Global Cancer Registry — demo app (Flask) with anonymous case uploads, search, experts directory, and analytics. Verification is simulated against a mock directory.

## Features
- Doctor login + verification screen (simulated against `DoctorDirectory.json`)
- Dashboard with recent cases, personal/global charts, and AI-predicted outcomes (heuristic)
- Add anonymized patient cases (focus on Hodgkin's and Non-Hodgkin's lymphoma)
- Search cases worldwide with filters, contact provider
- Connect with Experts (simple messaging)
- Analytics: subtype distribution + region heatmap (Leaflet + OSM)
- Notifications and Profile pages

## Tech
- Flask, SQLAlchemy, SQLite
- Jinja templates, Chart.js, Leaflet

## Run locally
```
cd /workspace/cancer_registry
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```
App runs on http://localhost:8000

## Test users (mock directory)
- MD-1001 @ Global Cancer Center (North America)
- MD-1002 @ St. Mary Hospital (Europe)
- MD-1003 @ Beijing Oncology Institute (Asia)
- MD-1004 @ Lagos Medical Center (Africa)
- MD-1005 @ Sao Paulo Oncology Clinic (South America)
- MD-1006 @ Sydney Cancer Institute (Oceania)

Use the corresponding region and hospital to pass verification.

## Notes
- All data is anonymized and synthetic. Directory and AI predictions are simulated for demonstration.