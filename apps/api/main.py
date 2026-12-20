import hashlib
import json
import logging
import os
import secrets
import time
from collections import Counter
from threading import Lock

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import Depends, FastAPI, HTTPException, Path, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError

import arcade
import campaign
from labs import Attempt, evaluate
from models import Login, Reward, Session, User

app = FastAPI(title="LevelUp Universe AI", version="0.1.0")


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError):
    # Omit input values, including passwords, from validation responses.
    return JSONResponse(
        status_code=422, content={"detail": "Check your entries and try again."}
    )


hasher = PasswordHasher()
dummy = hasher.hash(secrets.token_hex())
limits = Counter()
lock = Lock()
window = 0


def db_session():
    with Session() as db:
        yield db


DB = Depends(db_session)


@app.middleware("http")
async def protect(req: Request, call_next):
    global window
    if req.method != "GET":
        if (
            req.headers.get("x-levelup") != "1"
            or req.headers.get("sec-fetch-site") == "cross-site"
        ):
            return Response(
                '{"detail":"Origin rejected"}', 403, media_type="application/json"
            )
        auth = req.url.path in ("/api/login", "/api/register", "/api/delete")
        with lock:
            minute = int(time.time() / 60)
            if window != minute:
                limits.clear()
                window = minute
            key = (req.client.host if req.client else "", auth)
            limits[key] += 1
            if limits[key] > (12 if auth else 90):
                return Response(
                    '{"detail":"Try again in one minute"}',
                    429,
                    media_type="application/json",
                )
        if req.method == "POST":
            # Every application request is a small JSON object. Require a bounded frame.
            length = req.headers.get("content-length", "")
            if (
                not length.isdecimal()
                or len(length) > 6
                or int(length) > 16384
                or "transfer-encoding" in req.headers
            ):
                return JSONResponse({"detail": "Request must fit within 16 KiB."}, 413)
    res = await call_next(req)
    res.headers["Cache-Control"] = "no-store"
    logging.getLogger("uvicorn.error").info(
        json.dumps(
            {"method": req.method, "path": req.url.path, "status": res.status_code}
        )
    )
    return res


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def current(req, db):
    login = db.get(Login, digest(req.cookies.get("lu", "")))
    if login and login.expires > time.time():
        return db.get(User, login.uid)


def required(req: Request, db=DB):
    u = current(req, db)
    if not u:
        raise HTTPException(401, "Please sign in again")
    return u


AUTH = Depends(required)


def state(u, db):
    if not u:
        return None
    rewards = db.scalars(
        select(Reward).where(Reward.uid == u.id).order_by(Reward.earned)
    ).all()
    xp = sum(r.xp for r in rewards)
    clears = [
        int(r.lab.split("/")[1])
        for r in rewards
        if r.lab.startswith("sql/") and r.lab.count("/") == 1
    ]
    done = [r.lab for r in rewards if "/" not in r.lab]
    if len(clears) >= 10 and "sql" not in done:
        done.append("sql")
    return {
        "clears": clears,
        "arcade": [r.lab for r in rewards if r.lab.startswith(("flight/", "venture/"))],
        "profile": json.loads(u.profile) if u.profile else None,
        "xp": xp,
        "level": 1 + xp // 100,
        "done": done,
    }


class Credentials(BaseModel):
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)


class Profile(BaseModel):
    name: str = Field(pattern=r"^\S.{0,39}$")
    avatar: str = Field(pattern="^(Orbit|Nova|Luna)$")
    interest: str = Field(max_length=50)
    goal: str = Field(max_length=120)
    language: str = Field(max_length=40)
    knowledge: str = Field(max_length=40)
    target: int = Field(ge=0, le=180)


@app.get("/api/health")
def health(db=DB):
    db.execute(
        select(User.id, Login.token, Reward.lab)
        .select_from(User)
        .outerjoin(Login, Login.uid == User.id)
        .outerjoin(Reward, Reward.uid == User.id)
        .limit(0)
    )
    return {"ok": True}


@app.get("/api/me")
def me(req: Request, db=DB):
    return state(current(req, db), db)


@app.post("/api/login")
@app.post("/api/register")
def enter(a: Credentials, req: Request, res: Response, db=DB):
    email = a.email.lower()
    if req.url.path.endswith("register"):
        u = User(email=email, password=hasher.hash(a.password))
        db.add(u)
        try:
            db.flush()
        except IntegrityError:
            raise HTTPException(409, "Cannot register this email. Try signing in.")
    else:
        u = db.scalar(select(User).where(User.email == email))
        try:
            hasher.verify(u.password if u else dummy, a.password)
        except VerifyMismatchError:
            raise HTTPException(401, "Invalid email or password")
        if not u:
            raise HTTPException(401, "Invalid credentials")
    # Rotate the current browser session. Keep other devices signed in.
    db.execute(
        delete(Login).where(
            (Login.token == digest(req.cookies.get("lu", "")))
            | ((Login.uid == u.id) & (Login.expires <= int(time.time())))
        )
    )
    token = secrets.token_urlsafe(32)
    db.add(Login(token=digest(token), uid=u.id, expires=int(time.time()) + 604800))
    db.commit()
    res.set_cookie(
        "lu",
        token,
        httponly=True,
        samesite="lax",
        secure=os.getenv("SECURE_COOKIE") == "1",
        max_age=604800,
    )
    return state(u, db)


@app.post("/api/profile")
def save(p: Profile, u=AUTH, db=DB):
    u.profile = p.model_dump_json()
    db.commit()
    return state(u, db)


class Deletion(BaseModel):
    password: str = Field(min_length=1, max_length=128)


@app.post("/api/delete")
def erase(data: Deletion, res: Response, u=AUTH, db=DB):
    try:
        hasher.verify(u.password, data.password)
    except VerifyMismatchError:
        raise HTTPException(403, "Incorrect password. Account unchanged.")
    # Session and XP rows are removed by the foreign keys in the same transaction.
    db.delete(u)
    db.commit()
    res.delete_cookie("lu")


@app.post("/api/logout")
def leave(req: Request, res: Response, db=DB):
    db.execute(delete(Login).where(Login.token == digest(req.cookies.get("lu", ""))))
    db.commit()
    res.delete_cookie("lu")


@app.post("/api/check")
def check(a: Attempt, req: Request, db=DB):
    result = evaluate(a)
    u = current(req, db)
    award = 0
    if result["correct"] and u and u.profile and (a.lab != "sql" or a.step == 3):
        uid = u.id
        db.add(Reward(uid=u.id, lab=a.lab, xp=50, earned=int(time.time())))
        try:
            db.commit()
            award = 50
        except IntegrityError:
            db.rollback()
            if not db.get(Reward, (uid, a.lab)):
                raise HTTPException(409, "Progress changed. Refresh and try again.")
    return dict(**result, user=state(u, db), award=award)


def payout(req, db, correct, rewards):
    """A separate unique ledger entry for each clear and method."""
    u = current(req, db)
    award = 0
    if correct and u and u.profile:
        uid = u.id
        for key, amount in rewards:
            if db.get(Reward, (uid, key)):
                continue
            try:
                with db.begin_nested():
                    db.add(Reward(uid=uid, lab=key, xp=amount, earned=int(time.time())))
                award += amount
            except IntegrityError:
                if not db.get(Reward, (uid, key)):
                    raise HTTPException(409, "Refresh and retry.")
        db.commit()
    return {"award": award, "user": state(u, db)}


@app.get("/api/campaign/{number}")
def mission(req: Request, number: int = Path(ge=1, le=campaign.TOTAL), db=DB):
    user = current(req, db)
    methods = (
        []
        if not user
        else [
            key.split("/")[-1]
            for key in db.scalars(
                select(Reward.lab).where(
                    Reward.uid == user.id, Reward.lab.like(f"sql/{number}/%")
                )
            )
        ]
    )
    return dict(**campaign.brief(number), methods=methods)


@app.post("/api/campaign")
def submit_sql(a: campaign.Submission, req: Request, db=DB):
    result = campaign.grade(a)
    key = f"sql/{a.number}"
    method = result.get("method")
    rewards = [(key, campaign.points(a.number))]
    if method and method != "Direct":
        rewards.append((key + "/" + method, 5))
    return {**result, **payout(req, db, result["correct"], rewards)}


@app.get("/api/arcade/{stage}")
def stage_info(stage: int = Path(ge=1, le=12)):
    return {"flight": arcade.flight(stage), "venture": arcade.market(stage)}


@app.post("/api/arcade")
def play(a: arcade.Flight | arcade.Venture, req: Request, db=DB):
    result = arcade.score(a)
    return {
        **result,
        **payout(req, db, result["correct"], [(f"{a.game}/{a.stage}", 30)]),
    }
