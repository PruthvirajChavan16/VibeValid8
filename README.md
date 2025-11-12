# VibeValid8 - Offline Form Validation System

An offline-first form system that detects and prevents corrupted data before syncing. Uses behavioral analysis (typing speed, paste detection, irregular formats) combined with rule-based and predictive validation.

## Features

- **Offline-First**: Works completely offline, stores data in IndexedDB with encryption
- **Behavioral Analysis**: Monitors keystroke intervals, paste events, typing speed
- **Two-Step Validation**:
  - Rule-based: regex, numeric ranges, required fields
  - Predictive: Heuristic-based anomaly detection (ONNX model support ready)
- **Encrypted Storage**: AES-GCM encryption for local data
- **Auto-Sync**: Automatically syncs when connection is restored
- **Conflict Resolution**: Last-write-wins with version checking
- **Dashboard**: View pending, flagged, and synced records

## Tech Stack

### Frontend
- React + Vite + TypeScript
- Dexie.js (IndexedDB wrapper)
- Web Crypto API (AES-GCM encryption)
- ONNX Runtime Web (optional, falls back to heuristic)

### Backend
- FastAPI (Python)
- SQLite (for demo)

### ML (Optional)
- scikit-learn IsolationForest
- Can be exported to ONNX for browser use

## Setup

### Prerequisites
- Node.js 18+ (⚠️ **Required for frontend** - see SETUP.md)
- Python 3.9+ (✅ **Installed**)
- npm or yarn

### Quick Start Scripts

**Backend:**
```bash
./start_backend.sh
```

**Frontend:**
```bash
./start_frontend.sh
```

### Manual Setup

#### Backend Setup (✅ Already Done)

Dependencies are installed. Start with:
```bash
cd backend
python3 -m uvicorn app:app --reload --port 8000
```

Backend runs on `http://localhost:8000`

#### Frontend Setup (⚠️ Requires Node.js)

**First, install Node.js:**
- Visit https://nodejs.org/ and download LTS version
- Or use Homebrew: `brew install node`

**Then:**
```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:3000`

**See SETUP.md for detailed instructions.**

### ML Training (Optional)

```bash
cd ml
pip install scikit-learn joblib numpy
python train_isolation_forest.py
```

This generates a model in `ml/models/` directory. To use ONNX in the browser, you'll need to convert it using `skl2onnx`.

## Usage

1. **Start Backend**: `cd backend && uvicorn app:app --reload`
2. **Start Frontend**: `cd frontend && npm run dev`
3. **Fill Form**: Enter data in the form fields
4. **Monitor Behavior**: The system tracks typing patterns in real-time
5. **Validation**: Fields are validated using rules and anomaly detection
6. **Save**: Form data is encrypted and stored locally
7. **Sync**: When online, data automatically syncs to the server

## Project Structure

```
Vibenity/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── FieldMonitor.tsx    # Input field with behavior monitoring
│   │   ├── libs/
│   │   │   ├── features.ts          # Feature extraction
│   │   │   ├── ValidationEngine.ts  # Rule + predictive validation
│   │   │   ├── dexieDB.ts           # IndexedDB storage + encryption
│   │   │   ├── SyncManager.ts      # Sync to backend
│   │   │   └── modelRunner.ts       # ONNX model runner
│   │   ├── App.tsx                  # Main app component
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
├── backend/
│   ├── app.py                       # FastAPI server
│   ├── db.py                        # SQLite database operations
│   └── requirements.txt
└── ml/
    └── train_isolation_forest.py    # ML model training
```

## API Endpoints

### `POST /sync`
Sync offline records to server.

**Request:**
```json
{
  "records": [
    {
      "local_id": "form-123",
      "form_name": "user-registration",
      "fields": {...},
      "data_hash": "...",
      "encrypted_data": "...",
      "iv": "...",
      "meta": {...},
      "version": 1
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "results": [
    {
      "local_id": "form-123",
      "status": "success"
    }
  ]
}
```

### `GET /model/version`
Get current model version.

**Response:**
```json
{
  "version": "1.0.0",
  "model_url": null
}
```

## Validation Features

### Rule-Based Validation
- Required fields
- Regex patterns
- Numeric ranges
- Email format
- Custom validators

### Predictive Validation (Anomaly Detection)
- Rapid typing detection
- Irregular keystroke patterns
- Paste event detection
- Typing speed analysis
- Entropy calculation
- Time-based heuristics

## Security

- **Local Encryption**: All form data is encrypted with AES-GCM before storage
- **Key Management**: Encryption keys stored in localStorage (in production, use secure key management)
- **Data Hashing**: SHA-256 hashes for integrity checking
- **Version Control**: Conflict resolution with version numbers

## Development

### Running in Development Mode

**Terminal 1 (Backend):**
```bash
cd backend
uvicorn app:app --reload
```

**Terminal 2 (Frontend):**
```bash
cd frontend
npm run dev
```

### Testing Offline Mode

1. Open browser DevTools
2. Go to Network tab
3. Enable "Offline" mode
4. Fill and submit forms
5. Disable "Offline" mode
6. Watch auto-sync happen

## Future Enhancements

- [ ] ONNX model export and loading
- [ ] Service Worker for true offline support
- [ ] Real-time collaboration
- [ ] Advanced conflict resolution strategies
- [ ] User authentication
- [ ] Analytics dashboard
- [ ] Model retraining pipeline

## License

MIT

