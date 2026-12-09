from __future__ import annotations

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import require_clergy
from app.database import get_db
from app.models import DeviceToken, NewsPost, NotificationLog, User
from app.schemas import BilingualText, NewsPostOut
from app.storage import ALLOWED_DOC_EXTS, MediaStorage

router = APIRouter(prefix="/api/v1/news", tags=["news"])


def _to_out(post: NewsPost) -> NewsPostOut:
    return NewsPostOut(
        id=post.id,
        title=BilingualText(uk=post.title_uk, en=post.title_en),
        body=BilingualText(uk=post.body_uk, en=post.body_en),
        category=post.category,
        pinned=post.pinned,
        pdf_url=post.pdf_url,
        author_name=post.author_name,
        created_at=post.created_at,
    )


@router.get("", response_model=list[NewsPostOut])
async def list_news(db: AsyncSession = Depends(get_db)) -> list[NewsPostOut]:
    rows = (
        await db.execute(select(NewsPost).order_by(NewsPost.pinned.desc(), NewsPost.created_at.desc()))
    ).scalars().all()
    return [_to_out(r) for r in rows]


@router.post("", response_model=NewsPostOut, status_code=status.HTTP_201_CREATED)
async def create_news(
    title_uk: str = Form(...),
    title_en: str = Form(...),
    body_uk: str = Form(...),
    body_en: str = Form(...),
    category: str = Form("announcement"),
    pinned: bool = Form(False),
    send_notification: bool = Form(False),
    pdf_file: UploadFile | None = File(default=None),
    user: User = Depends(require_clergy),
    db: AsyncSession = Depends(get_db),
) -> NewsPostOut:
    pdf_url: str | None = None
    if pdf_file and pdf_file.filename:
        storage = MediaStorage()
        pdf_url = await storage.save_upload(pdf_file, "bulletins", ALLOWED_DOC_EXTS)

    post = NewsPost(
        title_uk=title_uk.strip(),
        title_en=title_en.strip(),
        body_uk=body_uk.strip(),
        body_en=body_en.strip(),
        category=category.strip().lower(),
        pinned=pinned,
        pdf_url=pdf_url,
        author_name=user.full_name,
    )
    db.add(post)

    if send_notification:
        devices_count = (await db.execute(select(func.count(DeviceToken.id)))).scalar() or 0
        db.add(
            NotificationLog(
                title_uk=post.title_uk,
                title_en=post.title_en,
                body_uk=post.body_uk[:180],
                body_en=post.body_en[:180],
                target_topic="news",
                sent_by=user.full_name,
                recipient_count=devices_count,
            )
        )

    await db.commit()
    await db.refresh(post)
    return _to_out(post)


@router.delete("/{post_id}", status_code=status.HTTP_204_NO_CONTENT, response_class=Response)
async def delete_news(
    post_id: str,
    _: User = Depends(require_clergy),
    db: AsyncSession = Depends(get_db),
) -> Response:
    row = (await db.execute(select(NewsPost).where(NewsPost.id == post_id))).scalar_one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="News post not found")
    await db.delete(row)
    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
