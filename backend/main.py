from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from deep_translator import MyMemoryTranslator
import sqlite3
from pathlib import Path

app = FastAPI(title="VaaniAI Backend")

# Allow React frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database
BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "vaaniai.db"


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def initialize_database():
    conn = get_connection()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS applications (
            id TEXT PRIMARY KEY,
            applicant TEXT,
            form_type TEXT,
            village TEXT,
            submitted TEXT,
            status TEXT,
            confidence INTEGER,
            language TEXT
        )
    """)

    count = conn.execute(
        "SELECT COUNT(*) FROM applications"
    ).fetchone()[0]

    if count == 0:
        sample_data = [
            ("KVA-1001", "Ramesh Kumar", "Income Certificate",
             "Mysuru", "2026-12-10", "Needs review", 92, "Kannada"),

            ("KVA-1002", "Lakshmi Devi", "Caste Certificate",
             "Mandya", "2026-12-11", "Approved", 98, "Kannada"),

            ("KVA-1003", "Suresh", "Residence Certificate",
             "Bengaluru", "2026-12-12", "Pending", 85, "Kannada"),

            ("KVA-1004", "Anitha", "Income Certificate",
             "Tumakuru", "2026-12-13", "Pending", 90, "Kannada")
        ]

        conn.executemany("""
            INSERT INTO applications VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, sample_data)

    conn.commit()
    conn.close()


@app.on_event("startup")
def startup():
    initialize_database()


# Request models
class NewApplication(BaseModel):
    id: str
    applicant: str
    form_type: str
    village: str
    submitted: str
    status: str = "Pending"
    confidence: int = 100
    language: str = "Kannada"


class StatusUpdate(BaseModel):
    status: str


class TranslationRequest(BaseModel):
    text: str


# Home
@app.get("/")
def home():
    return {"message": "Welcome to VaaniAI Backend"}


# Health check
@app.get("/api/health")
def health():
    return {"status": "ok"}


# Get applications
@app.get("/api/applications")
def get_applications():
    conn = get_connection()

    rows = conn.execute(
        "SELECT * FROM applications ORDER BY submitted DESC"
    ).fetchall()

    conn.close()

    return [dict(row) for row in rows]


# Dashboard statistics
@app.get("/api/stats")
def get_stats():
    conn = get_connection()

    total = conn.execute(
        "SELECT COUNT(*) FROM applications"
    ).fetchone()[0]

    approved = conn.execute(
        "SELECT COUNT(*) FROM applications WHERE status = 'Approved'"
    ).fetchone()[0]

    pending = conn.execute(
        "SELECT COUNT(*) FROM applications WHERE status = 'Pending'"
    ).fetchone()[0]

    review = conn.execute(
        "SELECT COUNT(*) FROM applications WHERE status = 'Needs review'"
    ).fetchone()[0]

    conn.close()

    return {
        "total": total,
        "approved": approved,
        "pending": pending,
        "needsReview": review
    }


# Add new application
@app.post("/api/applications")
def add_application(payload: NewApplication):
    conn = get_connection()

    try:
        conn.execute("""
            INSERT INTO applications
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            payload.id,
            payload.applicant,
            payload.form_type,
            payload.village,
            payload.submitted,
            payload.status,
            payload.confidence,
            payload.language
        ))

        conn.commit()

        return {"message": "Application added successfully"}

    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=400,
            detail="Application ID already exists"
        )

    finally:
        conn.close()


# Update application status
@app.patch("/api/applications/{application_id}/status")
def update_status(application_id: str, payload: StatusUpdate):
    conn = get_connection()

    cursor = conn.execute("""
        UPDATE applications
        SET status = ?
        WHERE id = ?
    """, (payload.status, application_id))

    conn.commit()

    if cursor.rowcount == 0:
        conn.close()
        raise HTTPException(
            status_code=404,
            detail="Application not found"
        )

    conn.close()

    return {"message": "Status updated successfully"}


# Kannada to English translation
@app.post("/api/translate")
def translate_text(payload: TranslationRequest):

    if not payload.text.strip():
        raise HTTPException(
            status_code=400,
            detail="Please provide Kannada text"
        )

    try:
        translator = MyMemoryTranslator(
            source="kannada",
            target="english"
        )

        translated_text = translator.translate(payload.text)

        return {
            "original_text": payload.text,
            "translated_text": translated_text,
            "source_language": "Kannada",
            "target_language": "English"
        }

    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail=f"Translation failed: {str(error)}"
        )