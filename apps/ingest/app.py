from fastapi import FastAPI, UploadFile, File, HTTPException
from pathlib import Path

app = FastAPI(title="Grocery Ingest Service", version="1.0.0")

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/ocr/receipt")
async def parse_receipt(file: UploadFile = File(...)):
    # Demo stub: validates upload and returns predictable sample lines.
    # Replace with Tesseract, PaddleOCR, or a hosted OCR provider for real OCR.
    if not file.filename:
        raise HTTPException(status_code=400, detail="Filename required")
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="Empty upload")
    return {
        "mode": "demo_stub",
        "items": [
            {"name": "Amul Milk", "qty": 1, "unit": "L", "price": 64.0},
            {"name": "Tomato", "qty": 1, "unit": "KG", "price": 32.0},
            {"name": "Parle-G", "qty": 1, "unit": "PACK", "price": 10.0}
        ]
    }

@app.get("/barcode/{code}")
def barcode_lookup(code: str):
    # Demo-only mapping; not a live barcode database.
    if code.startswith("890"):
        return {"code": code, "name": "Amul Milk", "unit": "L", "category": "Dairy", "mode": "demo_stub"}
    return {"code": code, "name": "Unknown product", "unit": "PIECE", "category": "Misc", "mode": "demo_stub"}
