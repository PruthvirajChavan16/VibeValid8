"""
Train Isolation Forest model for anomaly detection
Exports to ONNX format for use in browser
"""

import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
import joblib
import json
import os

# Feature names matching frontend FieldFeatures
FEATURE_NAMES = [
    'length',
    'digitRatio',
    'alphaRatio',
    'specialCharRatio',
    'avgKeystrokeInterval',
    'pasteCount',
    'typingSpeed',
    'timeSpent',
    'entropy',
    'hasRapidTyping',
    'hasIrregularPattern',
]

def generate_synthetic_data(n_samples=1000, anomaly_ratio=0.1):
    """
    Generate synthetic training data
    In production, this would come from real user data
    """
    np.random.seed(42)
    data = []
    labels = []

    # Normal typing patterns
    n_normal = int(n_samples * (1 - anomaly_ratio))
    for _ in range(n_normal):
        length = np.random.randint(5, 50)
        digit_ratio = np.random.uniform(0, 0.3)
        alpha_ratio = np.random.uniform(0.5, 0.9)
        special_ratio = 1 - digit_ratio - alpha_ratio
        avg_interval = np.random.uniform(100, 500)  # ms
        paste_count = np.random.choice([0, 1], p=[0.9, 0.1])
        typing_speed = np.random.uniform(2, 8)  # chars/sec
        time_spent = length / typing_speed * 1000  # ms
        entropy = np.random.uniform(0.4, 0.8)
        has_rapid = 0
        has_irregular = 0

        features = [
            length,
            digit_ratio,
            alpha_ratio,
            special_ratio,
            avg_interval,
            paste_count,
            typing_speed,
            time_spent,
            entropy,
            has_rapid,
            has_irregular,
        ]
        data.append(features)
        labels.append(1)  # normal

    # Anomalous patterns (automation, copy-paste, etc.)
    n_anomaly = n_samples - n_normal
    for _ in range(n_anomaly):
        length = np.random.randint(10, 100)
        digit_ratio = np.random.uniform(0, 1)
        alpha_ratio = np.random.uniform(0, 1)
        special_ratio = 1 - digit_ratio - alpha_ratio
        avg_interval = np.random.choice([
            np.random.uniform(10, 50),  # very fast
            np.random.uniform(1000, 5000),  # very slow
        ])
        paste_count = np.random.choice([2, 3, 4], p=[0.5, 0.3, 0.2])
        typing_speed = np.random.choice([
            np.random.uniform(20, 50),  # too fast
            np.random.uniform(0.1, 0.5),  # too slow
        ])
        time_spent = np.random.choice([
            np.random.uniform(100, 500),  # too fast
            np.random.uniform(10000, 50000),  # too slow
        ])
        entropy = np.random.choice([
            np.random.uniform(0, 0.2),  # low entropy (repetitive)
            np.random.uniform(0.9, 1.0),  # very high entropy
        ])
        has_rapid = 1
        has_irregular = np.random.choice([0, 1], p=[0.3, 0.7])

        features = [
            length,
            digit_ratio,
            alpha_ratio,
            special_ratio,
            avg_interval,
            paste_count,
            typing_speed,
            time_spent,
            entropy,
            has_rapid,
            has_irregular,
        ]
        data.append(features)
        labels.append(-1)  # anomaly

    return np.array(data), np.array(labels)

def train_model():
    """
    Train Isolation Forest model
    """
    print("Generating synthetic training data...")
    X, y = generate_synthetic_data(n_samples=2000, anomaly_ratio=0.15)

    print(f"Training data shape: {X.shape}")
    print(f"Anomaly ratio: {(y == -1).sum() / len(y):.2%}")

    # Normalize features
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    # Train Isolation Forest
    print("Training Isolation Forest...")
    model = IsolationForest(
        contamination=0.15,
        random_state=42,
        n_estimators=100,
    )
    model.fit(X_scaled)

    # Evaluate
    predictions = model.predict(X_scaled)
    accuracy = (predictions == y).sum() / len(y)
    print(f"Training accuracy: {accuracy:.2%}")

    # Save model and scaler
    os.makedirs('models', exist_ok=True)
    joblib.dump(model, 'models/isolation_forest.pkl')
    joblib.dump(scaler, 'models/scaler.pkl')

    # Save feature names
    with open('models/feature_names.json', 'w') as f:
        json.dump(FEATURE_NAMES, f)

    print("Model saved to models/isolation_forest.pkl")
    print("Scaler saved to models/scaler.pkl")
    print("Feature names saved to models/feature_names.json")

    # Note: ONNX export would require onnxruntime and skl2onnx
    # For now, we use heuristic fallback in the frontend
    print("\nNote: ONNX export not implemented. Frontend will use heuristic fallback.")
    print("To export to ONNX, install: pip install skl2onnx onnxruntime")

    return model, scaler

if __name__ == "__main__":
    train_model()

