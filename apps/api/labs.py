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


def query(sql, reads, *, variation=False, tables=None, features=None):
    db = sqlite3.connect(":memory:")
    try:
        if tables:
            # Names and columns come only from the trusted catalog.
            for table, source in tables.items():
                cols = source["columns"]
                db.execute(f"CREATE TABLE {table} ({','.join(cols)})")
                db.executemany(
                    f"INSERT INTO {table} VALUES ({','.join('?' for _ in cols)})",
                    source["rows"],
                )
        else:
            db.executescript("""CREATE TABLE customers(id INTEGER,name TEXT);
            INSERT INTO customers VALUES (1,'Ada'),(2,'Kai'),(3,'Luz');
            CREATE TABLE orders(customer_id INTEGER,total INTEGER);
            INSERT INTO orders VALUES (1,30),(2,45),(1,25),(3,10);""")
            if variation:
                # Test the JOIN against different names, totals and order counts.
                db.executescript("""UPDATE customers SET name='Sol' WHERE id=1;
                UPDATE orders SET total=18 WHERE customer_id=2;
                INSERT INTO orders VALUES (3,32),(1,6);""")
        db.setlimit(sqlite3.SQLITE_LIMIT_LENGTH, 4096)
        db.setlimit(sqlite3.SQLITE_LIMIT_VARIABLE_NUMBER, 0)
        db.setlimit(sqlite3.SQLITE_LIMIT_VDBE_OP, 4096)
        db.setlimit(sqlite3.SQLITE_LIMIT_COLUMN, 12)
        db.setlimit(sqlite3.SQLITE_LIMIT_EXPR_DEPTH, 24)
        end = time.monotonic() + 0.1
        db.set_progress_handler(lambda: time.monotonic() > end, 100)

        db.setlimit(sqlite3.SQLITE_LIMIT_COMPOUND_SELECT, 4)

        allowed_tables = set(tables) if tables else {"customers", "orders"}
        functions = {
            "sum",
            "count",
            "avg",
            "min",
            "max",
            "round",
            "row_number",
            "rank",
            "dense_rank",
            "lag",
            "lead",
            "first_value",
            "last_value",
            "coalesce",
            "ifnull",
            "nullif",
            "abs",
            "upper",
            "lower",
            "length",
            "substr",
        }

        def allow(action, table, col, schema, source):
            if features is not None:
                if action == sqlite3.SQLITE_FUNCTION:
                    features.add(col)
                if source:
                    features.add("nested")
            if action == sqlite3.SQLITE_READ:
                reads.add(table)
            ok = (
                action == sqlite3.SQLITE_SELECT
                or action == sqlite3.SQLITE_READ
                and table in allowed_tables
                or action == sqlite3.SQLITE_FUNCTION
                and col in functions
            )
            return sqlite3.SQLITE_OK if ok else sqlite3.SQLITE_DENY

        db.set_authorizer(allow)
        if features is not None:
            plan = db.execute("EXPLAIN QUERY PLAN " + sql).fetchall()
            if any("SUBQUERY" in row[3] for row in plan):
                features.add("nested")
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
    except (sqlite3.Error, ValueError, MemoryError):
        raise HTTPException(
            400,
            "Check SQL syntax, table names and limits. Only read-only sample queries are allowed.",
        )
    finally:
        db.close()


def evaluate(a):
    if a.lab == "gravity":
        g = {"Earth": 9.81, "Moon": 1.62, "Mars": 3.71, "Jupiter": 24.79}[a.planet]
        try:
            time_s = math.sqrt(2 * a.height / g)
            guess = float(a.answer)
            return {
                "correct": guess == round(time_s, 1) or abs(guess - time_s) <= 0.005
            }
        except ValueError:
            return {"correct": False}
    if a.lab == "business":
        units = max(0, 200 - 4 * a.price + a.marketing // 10)
        profit = units * (a.price - a.cost) - a.marketing
        try:
            correct = a.cost == 10 and profit >= 1700 and float(a.answer) == profit
        except ValueError:
            correct = False
        return {"correct": correct}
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
    if data["correct"] and a.step == 3:
        alternate = query(a.answer, set(), variation=True)
        data["correct"] = sorted(alternate["rows"], key=str) == [
            ("Kai", 18),
            ("Luz", 42),
            ("Sol", 61),
        ]
    return data
