import math
import sqlite3
import time
from typing import Literal

from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field


class Attempt(BaseModel):
    model_config = ConfigDict(extra="forbid")
    lab: Literal["gravity", "business", "sql"]
    answer: str = Field(min_length=1, max_length=1200)
    height: int = Field(default=20, ge=1, le=100)
    planet: Literal["Earth", "Moon", "Mars", "Jupiter"] = "Earth"
    price: int = Field(default=20, ge=1, le=60)
    marketing: int = Field(default=0, ge=0, le=500)
    cost: int = Field(default=10, ge=1, le=30)
    step: int = Field(default=0, ge=0, le=3)


def query(sql, reads):
    with_db = sqlite3.connect(":memory:")
    try:
        db = with_db
        db.executescript("""CREATE TABLE customers(id INTEGER,name TEXT);
        INSERT INTO customers VALUES (1,'Ada'),(2,'Kai'),(3,'Luz');
        CREATE TABLE orders(customer_id INTEGER,total INTEGER);
        INSERT INTO orders VALUES (1,30),(2,45),(1,25),(3,10);""")
        db.setlimit(sqlite3.SQLITE_LIMIT_LENGTH, 4096)
        db.setlimit(sqlite3.SQLITE_LIMIT_COLUMN, 12)
        db.setlimit(sqlite3.SQLITE_LIMIT_EXPR_DEPTH, 24)
        end = time.monotonic() + 0.1
        db.set_progress_handler(lambda: time.monotonic() > end, 100)

        db.setlimit(sqlite3.SQLITE_LIMIT_COMPOUND_SELECT, 4)

        def allow(action, table, col, *_):
            if action == sqlite3.SQLITE_READ:
                reads.add(table)
            ok = (
                action == sqlite3.SQLITE_SELECT
                or action == sqlite3.SQLITE_READ
                and table in ("customers", "orders")
                or action == sqlite3.SQLITE_FUNCTION
                and col in ("sum", "count", "avg", "min", "max")
            )
            return sqlite3.SQLITE_OK if ok else sqlite3.SQLITE_DENY

        db.set_authorizer(allow)
        cursor = db.execute(sql)
        rows = cursor.fetchmany(51)
        if any(
            isinstance(x, bytes) or isinstance(x, float) and not math.isfinite(x)
            for row in rows
            for x in row
        ):
            raise HTTPException(400, "Use text or finite numbers.")
        if len(rows) > 50 or not cursor.description:
            raise HTTPException(400, "Use a SELECT returning up to 50 rows.")
        return {"columns": [x[0] for x in cursor.description], "rows": rows}
    except (sqlite3.Error, ValueError):
        raise HTTPException(
            400,
            "Check SQL syntax, table names and limits. Only read-only sample queries are allowed.",
        )
    finally:
        with_db.close()


def evaluate(a):
    if a.lab == "gravity":
        g = {"Earth": 9.81, "Moon": 1.62, "Mars": 3.71, "Jupiter": 24.79}[a.planet]
        try:
            return {
                "correct": abs(float(a.answer) - math.sqrt(2 * a.height / g)) <= 0.051
            }
        except ValueError:
            return {"correct": False}
    if a.lab == "business":
        units = max(0, 200 - 4 * a.price + a.marketing // 10)
        profit = units * (a.price - a.cost) - a.marketing
        return {"correct": a.cost == 10 and profit >= 1700 and a.answer == str(profit)}
    reads = set()
    data = query(a.answer, reads)
    expected = [
        [(1, "Ada"), (2, "Kai"), (3, "Luz")],
        [(30,), (45,)],
        [(1, 55), (2, 45), (3, 10)],
        [("Ada", 55), ("Kai", 45), ("Luz", 10)],
    ]
    required = [{"customers"}, {"orders"}, {"orders"}, {"customers", "orders"}]
    data["correct"] = required[a.step] <= reads and sorted(
        data["rows"], key=str
    ) == sorted(expected[a.step], key=str)
    return data
