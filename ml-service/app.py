"""
RiskGuard ML Service
---------------------
Flask microservice that trains an IsolationForest model on synthetic
vendor risk data and exposes a /predict endpoint that returns an
anomaly score (0-1, higher = more anomalous/risky) for a given vendor
feature vector.

Run:
    pip install -r requirements.txt
    python app.py
"""

import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS
from sklearn.ensemble import IsolationForest, RandomForestRegressor

app = Flask(__name__)
CORS(app)

FEATURE_ORDER = ["breach", "dataAccess", "certExpired", "contractExpired", "exceptionCount"]

def generate_training_data(n_samples=500, seed=42):
    """
    Generate synthetic training data representing typical vendor feature
    distributions, so IsolationForest learns what "normal" looks like.
    """
    rng = np.random.default_rng(seed)

    breach = rng.binomial(1, 0.15, n_samples)
    data_access = rng.choice([0, 1, 2], size=n_samples, p=[0.5, 0.3, 0.2])
    cert_expired = rng.binomial(1, 0.2, n_samples)
    contract_expired = rng.binomial(1, 0.15, n_samples)
    exception_count = rng.poisson(lam=1.5, size=n_samples)

    return np.column_stack([breach, data_access, cert_expired, contract_expired, exception_count])

def train_anomaly_model(X_train):
    model = IsolationForest(
        n_estimators=150,
        contamination=0.15,
        random_state=42
    )
    model.fit(X_train)
    return model

def train_regression_model(X_train, seed=42):
    # breach=0, dataAccess=1, certExpired=2, contractExpired=3, exceptionCount=4
    # Calculate a proxy risk score: 
    # breach * 50 + (dataAccess > 0) * 30 + certExpired * 20 + contractExpired * 40 + exceptionCount * 10
    base_scores = (X_train[:, 0] * 50 +
                   (X_train[:, 1] > 0) * 30 +
                   X_train[:, 2] * 20 +
                   X_train[:, 3] * 40 +
                   X_train[:, 4] * 10)
    
    rng = np.random.default_rng(seed)
    noise = rng.normal(0, 5, len(X_train))
    y_train = np.clip(base_scores + noise, 0, 100)

    model = RandomForestRegressor(n_estimators=100, random_state=42)
    model.fit(X_train, y_train)
    return model

X_train_data = generate_training_data()
anomaly_model = train_anomaly_model(X_train_data)
regression_model = train_regression_model(X_train_data)

def to_feature_vector(payload):
    try:
        return np.array([[
            int(payload.get("breach", 0)),
            int(payload.get("dataAccess", 0)),
            int(payload.get("certExpired", 0)),
            int(payload.get("contractExpired", 0)),
            int(payload.get("exceptionCount", 0))
        ]])
    except (TypeError, ValueError) as exc:
        raise ValueError(f"Invalid feature payload: {exc}")

def normalize_anomaly_score(raw_score):
    """
    sklearn's decision_function returns roughly [-0.5, 0.5] where lower
    (more negative) = more anomalous. We flip and squash to [0, 1] where
    1 = highly anomalous / risky.
    """
    clipped = max(min(raw_score, 0.5), -0.5)
    normalized = (0.5 - clipped)  # now in [0, 1], higher = more anomalous
    return round(float(normalized), 4)

def get_risk_label(score):
    if score >= 80:
        return "HIGH"
    elif score >= 40:
        return "MEDIUM"
    return "LOW"

@app.route("/predict", methods=["POST"])
def predict():
    payload = request.get_json(silent=True) or {}

    try:
        features = to_feature_vector(payload)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    raw_decision = anomaly_model.decision_function(features)[0]
    anomaly_score = normalize_anomaly_score(raw_decision)
    
    predicted_risk = float(regression_model.predict(features)[0])
    predicted_risk = max(0.0, min(predicted_risk, 100.0))

    return jsonify({
        "anomalyScore": anomaly_score,
        "predictedRisk": round(predicted_risk, 2),
        "riskLabel": get_risk_label(predicted_risk)
    })

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001, debug=True)
