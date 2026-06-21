# RiskGuard – Vendor Risk Intelligence Platform

End-to-end vendor risk management platform: tracks vendors, links policy
exceptions to them, and computes a combined risk score from rule-based logic
(Node/Express) plus ML anomaly detection (Python Flask + IsolationForest).

```
riskguard/
 ├── backend/      Node.js + Express + MongoDB (Mongoose)
 ├── frontend/     React (Vite)
 └── ml-service/   Python Flask + scikit-learn IsolationForest
```

## How a request flows

1. User adds a vendor (or exception) in the React UI.
2. Express controller runs rule-based scoring (`utils/riskEngine.js`).
3. Express calls the Flask ML service (`/predict`) with the vendor's feature
   vector and gets back an anomaly score (0–1).
4. `finalScore = 0.7 * ruleScore + 0.3 * (mlScore * 100)` → risk level
   (`LOW` / `MEDIUM` / `HIGH`).
5. Vendor is saved with `riskScore` + `riskLevel`; dashboard/alerts reflect it
   immediately.

If the ML service is down, the backend logs a warning and falls back to
`mlScore = 0` so the app keeps working off rules alone.

## Prerequisites

- Node.js 18+
- Python 3.9+
- MongoDB running locally (or a connection string to a hosted instance)

## 1. Backend setup

```bash
cd backend
npm install
cp .env.example .env     # edit MONGO_URI / ML_SERVICE_URL if needed
npm run dev               # starts on http://localhost:5000
```

Seed the database (synthetic data by default):

```bash
npm run seed
# or, to import a CSV (e.g. the Kaggle supplier-risk-assessment dataset):
node scripts/seed.js /path/to/supplier-risk-assessment.csv
```

## 2. ML service setup

```bash
cd ml-service
python3 -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py              # starts on http://localhost:5001
```

## 3. Frontend setup

```bash
cd frontend
npm install
npm run dev                # starts on http://localhost:5173
```

Open http://localhost:5173 — the dashboard, vendor list, and exception
tracker all talk to the backend at `http://localhost:5000/api` by default
(override with `VITE_API_URL` in a `frontend/.env` file).

## Run order

Start in this order so risk scoring works end-to-end on first load:

1. MongoDB
2. ML service (`ml-service/app.py`)
3. Backend (`backend/server.js`)
4. (optional) seed data
5. Frontend (`frontend`)

## API reference

| Method | Route                | Description                              |
|--------|-----------------------|-------------------------------------------|
| POST   | `/api/vendors`         | Create vendor → runs full risk pipeline  |
| GET    | `/api/vendors`         | List vendors + alerts + summary          |
| GET    | `/api/vendors/:id`     | Vendor detail + its exceptions           |
| POST   | `/api/exceptions`      | Create exception, recalculates vendor    |
| GET    | `/api/exceptions`      | List exceptions + alerts + summary       |
| GET    | `/api/dashboard`       | Aggregated dashboard stats + alerts      |

## Risk rules (`backend/utils/riskEngine.js`)

**Vendor base score:** breach +50, PII/Financial data access +30, expired
certification +20, expired contract +40.

**Exception score:** expired +40, Admin type +30, reason under 10 chars +10.

**Combined:** any linked exception +20; if vendor base score > 50 **and**
a linked exception scores ≥ 40 → +40 more.

**Levels:** ≥80 HIGH · ≥40 MEDIUM · else LOW.

## Notes on the dataset

The project references the Kaggle "supplier-risk-assessment-dataset". The
seed script maps `supplier_name → name`, derives a certification-expiry
proxy from `compliance_score`, a breach proxy from `incident_count`, and a
data-access category from `financial_score`. If you don't have the CSV on
hand, running `npm run seed` with no arguments generates realistic synthetic
vendors and exceptions instead.
