"""판매 엑셀 업로드 (화면 03).

1) /api/sales/preview : 파일을 읽어서 요약만 보여줘요 (저장 안 함)
2) /api/sales/upload  : 확인 후 실제로 저장해요
"""
from fastapi import APIRouter, Depends, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app import data
from app.db import get_db
from app.services.sales_import import SalesFileError, read_sales_excel

router = APIRouter(prefix="/api/sales", tags=["판매"])

MAX_FILE_BYTES = 10 * 1024 * 1024  # 10MB


async def _read(file: UploadFile, db: Session):
    content = await file.read()
    if len(content) > MAX_FILE_BYTES:
        raise HTTPException(413, "파일이 너무 커요 (최대 10MB)")
    names = data.menu_ids_by_name(db)
    if not names:
        raise HTTPException(400, "먼저 파는 메뉴를 골라주세요")
    try:
        return read_sales_excel(content, names)
    except SalesFileError as exc:
        raise HTTPException(400, str(exc)) from exc


@router.post("/preview")
async def preview(file: UploadFile, db: Session = Depends(get_db)):
    result = await _read(file, db)
    return {"file_name": file.filename, **result.summary()}


@router.post("/upload")
async def upload(file: UploadFile, db: Session = Depends(get_db)):
    result = await _read(file, db)
    saved = data.save_sales(db, result.daily)
    return {"file_name": file.filename, "saved_rows": saved, **result.summary()}
