import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy.orm import sessionmaker

from labs import Attempt, evaluate
from main import app, db_session, limits
from models import Base, make_engine


@pytest.fixture
def client(tmp_path):
    engine = make_engine("sqlite:///" + str(tmp_path / "test.db"))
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
    assert post("/api/delete", json={"password": account["password"]}).is_success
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
    assert client.post("/api/delete", json={"password": account["password"]}).is_success
    assert client.post("/api/login", json=account).json()["xp"] == 50


def test_delete_reauthentication_and_cascade(client):
    assert client.post("/api/register", json=account).is_success
    client.post("/api/profile", json=profile)
    client.post("/api/check", json=drop)
    assert client.post("/api/delete", json={}).status_code == 422
    assert client.post("/api/delete", json={"password": "incorrect"}).status_code == 403
    assert client.get("/api/me").json()["xp"] == 50
    assert client.post("/api/delete", json={"password": account["password"]}).is_success
    assert client.post("/api/register", json=account).json()["xp"] == 0


def test_rotation_and_logout(client):
    client.post("/api/register", json=account)
    old = client.cookies["lu"]
    client.post("/api/login", json=account)
    assert client.cookies["lu"] != old
    assert client.get("/api/me", headers={"cookie": "lu=" + old}).json() is None
    for _ in range(2):
        assert client.post("/api/logout", json={}).is_success


def test_request_boundaries(client):
    assert (
        client.post(
            "/api/check", json=drop, headers={"sec-fetch-site": "cross-site"}
        ).status_code
        == 403
    )
    assert client.post("/api/check", json={"answer": "a" * 17000}).status_code == 413
    assert client.get("/api/health").json() == {"ok": True}


@pytest.mark.parametrize(
    "planet,height,seconds",
    [
        ("Earth", 20, "2.02"),
        ("Moon", 100, "11.1"),
        ("Mars", 10, "2.3"),
        ("Jupiter", 1, "0.3"),
    ],
)
def test_worlds(planet, height, seconds):
    assert evaluate(
        Attempt(lab="gravity", planet=planet, height=height, answer=seconds)
    )["correct"]


def test_profit_and_join():
    assert evaluate(Attempt(lab="business", price=30, marketing=100, answer="1700.00"))[
        "correct"
    ]
    assert not evaluate(Attempt(lab="business", price=30, marketing=99, answer="1681"))[
        "correct"
    ]
    fixed = "select name,case name when 'Ada' then 55 when 'Kai' then 45 else 10 end from customers join orders on customer_id=id group by name"
    assert not evaluate(Attempt(lab="sql", step=3, answer=fixed))["correct"]


def test_full_campaign():
    from campaign import TOTAL, Submission, brief, contract, grade

    prompts = set()
    assert TOTAL >= 1000
    for n in range(1, TOTAL + 1):
        m = brief(n)
        assert m["prompt"] not in prompts and m["target"]["rows"], n
        prompts.add(m["prompt"])
        result = grade(Submission(number=n, sql=contract(n).solution))
        assert result["correct"], n


def test_campaign_scoring(client):
    def solve(sql, n=1):
        r = client.post("/api/campaign", json={"sql": sql, "number": n})
        assert r.is_success, r.text
        return r.json()

    query = "SELECT name FROM stations"
    assert solve(query)["award"] == 0
    client.post("/api/register", json=account)
    client.post("/api/profile", json=profile)
    assert solve("SELECT zone FROM stations")["award"] == 0
    assert solve(query)["award"] == 20
    assert solve(query + " -- JOIN WITH OVER UNION")["award"] == 0
    alt = "WITH x AS (SELECT name FROM stations) SELECT name FROM x"
    assert solve(alt)["award"] == 5
    assert solve(alt)["award"] == 0
    assert client.get("/api/campaign/1").json()["methods"] == ["CTE"]
    joined = "select shipments.id,stations.name from stations join shipments on site_id=stations.id"
    assert solve(joined, 501)["award"] == 50
    assert solve(joined, 501)["award"] == 0
    assert (
        solve(
            "select id,(select name from stations where id=site_id) from shipments", 501
        )["award"]
        == 5
    )
    state = client.get("/api/me").json()
    assert sorted(state["clears"]) == [1, 501] and state["xp"] == 80
    assert client.get("/api/campaign/1001").status_code == 422
    assert (
        client.post(
            "/api/campaign", json={"number": 2, "sql": "delete from shipments"}
        ).status_code
        == 400
    )


def test_all_arcade_stages():
    import math

    import arcade

    for stage in range(1, 13):
        f = arcade.flight(stage)
        impact = math.sqrt(2 * f["height"] / f["g"]) * 1000

        def land(t, stage=stage):
            return arcade.score(arcade.Flight(game="flight", stage=stage, burn=int(t)))

        assert not land(0)["correct"]
        assert land(impact * 0.99)["correct"]
        assert land(impact + 1)["late"]
        cash = 500
        turns = []
        for d in arcade.market(stage)["days"]:
            gain, price, stock = max(
                ((p - d["cost"]) * v - 100, p, v)
                for p in range(5, 41)
                for v in range(81)
                if v * d["cost"] + 100 <= cash and v <= d["demand"] - 3 * p + 20
            )
            turns.append(arcade.Turn(stock=stock, price=price, ads=100))
            cash += gain
        r = arcade.score(arcade.Venture(game="venture", stage=stage, turns=turns))
        assert r["correct"] and r["history"][-1]["cash"] == cash


def test_arcade_ledger(client):
    client.post("/api/register", json=account)
    client.post("/api/profile", json=profile)
    for award in [30, 0]:
        r = client.post(
            "/api/arcade", json={"game": "flight", "stage": 1, "burn": 9600}
        )
        assert r.json()["award"] == award
    assert (
        client.post(
            "/api/arcade",
            json={
                "game": "venture",
                "stage": 1,
                "turns": [{"price": 5, "stock": 80, "ads": 100}],
            },
        ).status_code
        == 400
    )
    assert client.get("/api/me").json()["arcade"] == ["flight/1"]
