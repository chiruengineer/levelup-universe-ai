import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from labs import Attempt, evaluate
from main import app, db_session, limits
from models import Base


@pytest.fixture
def client(tmp_path):
    engine = create_engine("sqlite:///" + str(tmp_path / "test.db"))
    Base.metadata.create_all(engine)

    def override():
        with sessionmaker(engine, expire_on_commit=False)() as s:
            yield s

    app.dependency_overrides[db_session] = override
    limits.clear()
    with TestClient(app, headers={"X-Levelup": "1"}) as c:
        yield c
    app.dependency_overrides.clear()
    engine.dispose()


account = {"email": "student@example.org", "password": "test-secret-123"}
profile = {
    "name": "Nova",
    "avatar": "Orbit",
    "interest": "Science",
    "goal": "",
    "language": "English",
    "knowledge": "Beginner",
    "target": 5,
}
drop = {"lab": "gravity", "answer": "2"}


def test_persistence(client):
    post = client.post
    assert post("/api/profile", json=profile).status_code == 401
    assert post("/api/check", json=drop).json()["award"] == 0
    r = post("/api/register", json=account)
    assert "httponly" in r.headers["set-cookie"].lower()
    assert post("/api/profile", json=profile).json()["profile"] == profile
    assert post("/api/check", json=drop).json()["award"] == 50
    assert post("/api/check", json=drop).json()["award"] == 0
    assert post("/api/logout").is_success
    assert client.get("/api/me").json() is None
    assert post("/api/login", json=account).json()["xp"] == 50
    assert post("/api/delete").is_success
    assert post("/api/login", json=account).status_code == 401


def test_limits(client):
    client.headers.clear()
    assert client.post("/api/check", json=drop).status_code == 403
    client.headers["X-Levelup"] = "1"
    for _ in range(13):
        r = client.post("/api/login", json={})
    assert r.status_code == 429


@pytest.mark.parametrize(
    "sql",
    [
        "delete from orders",
        "select * from users",
        "attach 'x' as y",
        "select randomblob(10)",
        "pragma database_list",
        "select 1; select 2",
        "select 1e999",
    ],
)
def test_sql_limits(client, sql):
    assert (
        client.post("/api/check", json={"lab": "sql", "answer": sql}).status_code == 400
    )


def test_calculations():
    assert evaluate(Attempt(lab="gravity", planet="Moon", answer="5.0"))["correct"]
    assert not evaluate(Attempt(lab="gravity", planet="Mars", answer="5.0"))["correct"]
    assert evaluate(Attempt(lab="business", price=30, marketing=500, answer="2100"))[
        "correct"
    ]
    assert not evaluate(Attempt(lab="business", answer="2100"))["correct"]
    with pytest.raises(ValidationError):
        Attempt(**drop, xp=100)
    with pytest.raises(ValidationError):
        Attempt(**drop, height=-1)


@pytest.mark.parametrize(
    "step,sql",
    [
        (0, "select * from customers"),
        (1, "select total from orders where total >= 30"),
        (2, "select customer_id,sum(total) from orders group by customer_id"),
        (
            3,
            "select name,sum(total) from customers join orders on id=customer_id group by name",
        ),
    ],
)
def test_sql_lessons(step, sql):
    assert evaluate(Attempt(lab="sql", answer=sql, step=step))["correct"]
    assert not evaluate(
        Attempt(lab="sql", answer="select total from orders", step=step)
    )["correct"]


def test_account_isolation(client):
    client.post("/api/register", json=account)
    client.post("/api/profile", json=profile)
    assert client.post("/api/check", json=drop).json()["award"] == 50
    client.post("/api/logout")
    second = {**account, "email": "second@example.org"}
    assert client.post("/api/register", json=second).json()["xp"] == 0
    assert client.post("/api/check", json=drop).json()["award"] == 0
    assert client.post("/api/check", json={**drop, "uid": 1}).status_code == 422
    assert client.post("/api/delete").is_success
    assert client.post("/api/login", json=account).json()["xp"] == 50
