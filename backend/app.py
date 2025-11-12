"""
FastAPI backend for VibeValid8 sync endpoint
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import base64
import json
from db import init_db, upsert_record, get_record

app = FastAPI(title="VibeValid8 API")

# CORS middleware for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database on startup
@app.on_event("startup")
async def startup_event():
    init_db()
    print("Database initialized")

# Request/Response models
class FieldData(BaseModel):
    value: str
    features: Dict[str, Any]
    validation: Dict[str, Any]

class RecordPayload(BaseModel):
    local_id: str
    form_name: str
    fields: Dict[str, FieldData]
    data_hash: str
    encrypted_data: str  # base64
    iv: str  # base64
    meta: Dict[str, Any]
    version: int

class SyncRequest(BaseModel):
    records: List[RecordPayload]

class SyncResultItem(BaseModel):
    local_id: str
    status: str  # 'success', 'conflict', 'error'
    error: Optional[str] = None

class SyncResponse(BaseModel):
    success: bool
    results: List[SyncResultItem]

class ModelVersionResponse(BaseModel):
    version: str
    model_url: Optional[str] = None

@app.get("/")
async def root():
    return {"message": "VibeValid8 API", "version": "1.0.0"}

@app.get("/model/version", response_model=ModelVersionResponse)
async def get_model_version():
    """
    Return the current model version and optional URL
    """
    return {
        "version": "1.0.0",
        "model_url": None  # Can be set to actual model URL when available
    }

@app.post("/sync", response_model=SyncResponse)
async def sync_records(request: SyncRequest):
    """
    Sync offline records to server
    - Receives encrypted records
    - Stores them in SQLite
    - Returns success/conflict status for each record
    """
    results: List[SyncResultItem] = []

    for record in request.records:
        try:
            # Decode base64 data
            encrypted_data = base64.b64decode(record.encrypted_data)
            iv = base64.b64decode(record.iv)

            # Check if record already exists
            existing = get_record(record.local_id)

            if existing:
                # Conflict resolution: last-write-wins based on version
                existing_version = existing.get('version', 0)
                if record.version <= existing_version:
                    results.append(SyncResultItem(
                        local_id=record.local_id,
                        status='conflict',
                        error=f'Version conflict: server has version {existing_version}, client sent {record.version}'
                    ))
                    continue

            # Store record
            db_record = {
                'local_id': record.local_id,
                'version': record.version,
                'data_hash': record.data_hash,
                'encrypted_data': encrypted_data,
                'iv': iv,
                'meta': {
                    **record.meta,
                    'form_name': record.form_name,
                    'fields': {k: v.dict() for k, v in record.fields.items()},
                },
                'modified_at': record.meta.get('modifiedAt', 0),
            }

            upsert_record(db_record)

            results.append(SyncResultItem(
                local_id=record.local_id,
                status='success'
            ))

        except Exception as e:
            results.append(SyncResultItem(
                local_id=record.local_id,
                status='error',
                error=str(e)
            ))

    return SyncResponse(
        success=len([r for r in results if r.status == 'success']) > 0,
        results=results
    )

@app.get("/health")
async def health():
    return {"status": "healthy"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

