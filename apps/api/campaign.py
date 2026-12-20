"""Deterministic SQL campaign. Each tier has ten contracts across ten worlds."""

import random
import re
from collections import Counter
from dataclasses import dataclass

from pydantic import BaseModel, ConfigDict, Field

from labs import query

TIERS = [
    (
        "First contact",
        "SELECT",
        "Pick columns in the requested order. SELECT name FROM stations returns one name per row.",
    ),
    (
        "Signal hunt",
        "WHERE",
        "Use WHERE with AND, OR, BETWEEN or IN. Put text in single quotes.",
    ),
    (
        "Flight control",
        "ORDER BY",
        "Use ORDER BY a DESC, id ASC for high scores with a stable tie-break. LIMIT caps the rows.",
    ),
    (
        "Deep scan",
        "Aggregates",
        "COUNT(*) counts rows. SUM, MIN, MAX and AVG collapse a column. ROUND(value, 2) keeps two decimal places.",
    ),
    (
        "Trade routes",
        "GROUP BY",
        "Group by the category, then filter the totals with HAVING. WHERE runs before grouping.",
    ),
    (
        "Docking bay",
        "JOIN",
        "Join the parent id to the event's site_id. Qualify ambiguous columns with a table alias.",
    ),
    (
        "Lost colonies",
        "Subqueries",
        "Compare against (SELECT AVG(...) FROM ...). EXISTS asks whether a matching row exists.",
    ),
    (
        "Dark matter",
        "Conditional SQL",
        "Use CASE WHEN condition THEN value ELSE 0 END inside SUM. UNION removes duplicate rows.",
    ),
    (
        "Time fracture",
        "Window functions",
        "Use OVER (PARTITION BY site_id ORDER BY day, id) for chronological calculations within each site.",
    ),
    (
        "Event horizon",
        "Analytical SQL",
        "Layer results with WITH stage AS (SELECT ...). Calculate ranks inside the CTE and filter in the outer SELECT.",
    ),
]
WORLDS = [
    ("Helios", "stations", "shipments", "water", "fuel"),
    ("Triton", "ports", "landings", "cargo", "crew"),
    ("Vega", "markets", "trades", "ore", "silk"),
    ("Europa", "labs", "samples", "ice", "salt"),
    ("Kepler", "farms", "harvests", "rice", "corn"),
    ("Orion", "depots", "dispatches", "tools", "food"),
    ("Nyx", "mines", "loads", "gold", "iron"),
    ("Atlas", "cities", "contracts", "steel", "glass"),
    ("Io", "reactors", "deliveries", "cells", "cores"),
    ("Andromeda", "outposts", "rescues", "pods", "drones"),
]
TOTAL = len(TIERS) * len(WORLDS) * 10


class Submission(BaseModel):
    model_config = ConfigDict(extra="forbid")
    number: int = Field(ge=1, le=TOTAL)
    sql: str = Field(min_length=1, max_length=1200)


@dataclass(frozen=True)
class Contract:
    title: str
    prompt: str
    solution: str
    ordered: bool = False


def dataset(number, variant=0):
    w = (number - 1) // 10 % 10
    _world, sites, events, a, b = WORLDS[w]
    rng = random.Random(number * 17 + variant)
    names = ["Echo", "Kite", "Rune", "Nova", "Flux", "Apex", "Bolt", "Halo"]
    rng.shuffle(names)
    site_rows = [
        (i, name, ("North", "East", "West")[i % 3], rng.randint(30, 90))
        for i, name in enumerate(names, 1)
    ]
    event_rows = [
        (
            i,
            (i - 1) % 6 + 1,
            (i - 1) // 3 + 1,
            (a, b)[(i + i // 6) % 2],
            rng.randint(2, 12),
            rng.randint(3, 15),
        )
        for i in range(1, 19)
    ]
    if variant:
        event_rows.extend([(19, 7, 7, a, 19, 9), (20, 4, 7, b, 1, 22)])
    return {
        sites: {"columns": ["id", "name", "zone", "capacity"], "rows": site_rows},
        events: {
            "columns": ["id", "site_id", "day", "kind", "units", "price"],
            "rows": event_rows,
        },
    }


def contract(number):
    tier, offset = divmod(number - 1, 100)
    w, i = divmod(offset, 10)
    _, s, e, a, b = WORLDS[w]
    k = 3 + w % 5
    d = 2 + w % 3
    n = 3 + w % 4
    zone = ["East", "West", "North"][w % 3]
    col = ["units", "price"][w % 2]

    def task(title, prompt, sql, ordered=False):
        return Contract(title, prompt, sql.replace("@S", s).replace("@E", e), ordered)

    join = "@S s JOIN @E e ON s.id=e.site_id"
    sequence = "PARTITION BY site_id ORDER BY day,id"
    if tier == 0:
        return [
            task("Roll call", f"Return every name from {s}.", "SELECT name FROM @S"),
            task(
                "Full manifest",
                f"Show every column of {e} in schema order.",
                "SELECT * FROM @E",
            ),
            task(
                "Coordinates",
                f"List name and zone from {s}.",
                "SELECT name,zone FROM @S",
            ),
            task(
                "Cargo tags",
                f"Show id, kind and units from {e}.",
                "SELECT id,kind,units FROM @E",
            ),
            task(
                "Territory",
                f"Return each zone once from {s}.",
                "SELECT DISTINCT zone FROM @S",
            ),
            task(
                "Supply lines",
                f"Find unique pairs of site_id and kind in {e}.",
                "SELECT DISTINCT site_id,kind FROM @E",
            ),
            task(
                "Double shift",
                f"Return name and twice the capacity for each row of {s}.",
                "SELECT name,capacity*2 FROM @S",
            ),
            task(
                "Invoice",
                f"For each row in {e}, show id and value (units × price).",
                "SELECT id,units*price FROM @E",
            ),
            task(
                "Reserve",
                f"List id and remaining capacity from {s} after reserving {k} per site.",
                f"SELECT id,capacity-{k} FROM @S",
            ),
            task(
                "Launch codes",
                f"Build one text column from {s} by joining zone, a dash and name, like East-Echo.",
                "SELECT zone||'-'||name FROM @S",
            ),
        ][i]
    if tier == 1:
        condition = [
            (f"units above {k}", f"units>{k}"),
            (f"kind is {a}", f"kind='{a}'"),
            (f"day {d} or later", f"day>={d}"),
            (
                f"price between {k} and {k + 6} inclusive",
                f"price BETWEEN {k} AND {k + 6}",
            ),
            (f"site_id in 1, 3 or {k + 1}", f"site_id IN (1,3,{k + 1})"),
            (f"kind is {b} and units at least {k}", f"kind='{b}' AND units>={k}"),
            (f"day before {d} or price over 10", f"day<{d} OR price>10"),
            (f"kind is not {a} and day is not {d}", f"kind!='{a}' AND day!={d}"),
            (f"value above {k * 6}", f"units*price>{k * 6}"),
            (
                f"day at least {d} and either price below {k} or units over 7",
                f"day>={d} AND (price<{k} OR units>7)",
            ),
        ][i]
        return task(
            [
                "Heavy lift",
                "Beacon",
                "New arrivals",
                "Price band",
                "Allies",
                "Special cargo",
                "Override",
                "Exclusion",
                "High value",
                "Intercept",
            ][i],
            f"From {e}, show id and {col} where " + condition[0] + ".",
            f"SELECT id,{col} FROM @E WHERE " + condition[1],
        )
    if tier == 2:
        order = [
            "units DESC",
            "price ASC",
            "day DESC",
            "site_id ASC, units DESC",
            "units*price DESC",
            "kind ASC, price DESC",
            "day ASC, price ASC",
            "price-units DESC",
            "units%3 ASC",
            "units*price DESC, units DESC",
        ][i]
        skip = i % 3 if i > 5 else 0
        return task(
            "Priority queue",
            f"From {e} return id, units, price. Sort by {order}, then id ASC. Skip {skip} rows and take {n}.",
            f"SELECT id,units,price FROM @E ORDER BY {order},id LIMIT {n} OFFSET {skip}",
            True,
        )
    metric, expr = [
        ("row count", "count(*)"),
        ("total units", "sum(units)"),
        ("highest price", "max(price)"),
        ("lowest units", "min(units)"),
        ("average price rounded to 2 decimals", "round(avg(price),2)"),
        ("total value", "sum(units*price)"),
        ("number of distinct sites", "count(distinct site_id)"),
        ("price spread (max minus min)", "max(price)-min(price)"),
        ("largest single value", "max(units*price)"),
        (
            "weighted mean price (total value / total units), rounded to 2 decimals",
            "round(1.0*sum(units*price)/sum(units),2)",
        ),
    ][i]
    if tier == 3:
        clause = ["", f" where kind='{a}'", f" where day>={d}", f" where units>={k}"][
            i % 4
        ]
        return task(
            "Telemetry",
            f"Calculate {metric} from {e}{clause}. Return one number.",
            f"SELECT {expr} FROM @E{clause}",
        )
    if tier == 4:
        group = ["kind", "day", "site_id", "site_id,kind"][i % 4]
        having = " HAVING count(*)>=2" if i >= 5 else ""
        return task(
            "Sector report",
            f"From {e}, group by {group}. Show {group} and {metric}."
            + (" Keep only groups of at least two rows." if having else ""),
            f"SELECT {group},{expr} FROM @E GROUP BY {group}{having}",
        )
    if tier == 5:
        first = [
            ("Return event id and site name.", "e.id,s.name", ""),
            ("Return site name and event kind for each event.", "s.name,e.kind", ""),
            (
                f"Return event id and site name for zone {zone}.",
                "e.id,s.name",
                f" WHERE s.zone='{zone}'",
            ),
            (
                f"List distinct site names with {a} events.",
                "distinct s.name",
                f" WHERE e.kind='{a}'",
            ),
            (
                "Return event id and site capacity minus that event's units.",
                "e.id,s.capacity-e.units",
                "",
            ),
            (
                f"List site name and total units for {b} events.",
                "s.name,sum(e.units)",
                f" WHERE e.kind='{b}' GROUP BY s.name",
            ),
            (
                "Return zone and total event value per zone.",
                "s.zone,sum(e.units*e.price)",
                " GROUP BY s.zone",
            ),
            (
                "Show name and highest price per active site.",
                "s.name,max(e.price)",
                " GROUP BY s.name",
            ),
            (
                "Show every site name and its event count including zeros.",
                "s.name,count(e.id)",
                " GROUP BY s.name",
            ),
            ("Return names of sites with no events.", "s.name", " WHERE e.id IS NULL"),
        ][i]
        return task(
            "Link the network",
            f"Connect {s}.id to {e}.site_id. "
            + first[0]
            + (" Only include matching rows." if i < 8 else ""),
            f"SELECT {first[1]} FROM "
            + (join.replace(" JOIN ", " LEFT JOIN ") if i >= 8 else join)
            + first[2],
        )
    if tier == 6:
        rule = [
            ("above the global average", f"{col}>(SELECT avg({col}) FROM @E)"),
            ("equal to the global maximum", f"{col}=(SELECT max({col}) FROM @E)"),
            (
                "above their site's average",
                f"{col}>(SELECT avg({col}) FROM @E y WHERE y.site_id=x.site_id)",
            ),
            (
                "equal to the cheapest (minimum) for that kind",
                f"{col}=(SELECT min({col}) FROM @E y WHERE y.kind=x.kind)",
            ),
            (
                "above the average for the same day",
                f"{col}>(SELECT avg({col}) FROM @E y WHERE y.day=x.day)",
            ),
            (
                "the second highest distinct value globally",
                f"{col}=(SELECT max({col}) FROM @E WHERE {col}<(SELECT max({col}) FROM @E))",
            ),
            (
                f"above the global average for {a} events",
                f"{col}>(SELECT avg({col}) FROM @E WHERE kind='{a}')",
            ),
            (
                "equal to their site's maximum",
                f"{col}=(SELECT max({col}) FROM @E y WHERE y.site_id=x.site_id)",
            ),
            (
                "below the average for all other sites",
                f"{col}<(SELECT avg({col}) FROM @E y WHERE y.site_id<>x.site_id)",
            ),
            (
                "equal to a value recorded at another site",
                f"EXISTS (SELECT 1 FROM @E y WHERE y.site_id<>x.site_id AND y.{col}=x.{col})",
            ),
        ][i]
        return task(
            "Outlier sweep",
            f"From {e} return id and {col} for rows whose {col} is {rule[0]}. Include ties.",
            f"SELECT id,{col} FROM @E x WHERE " + rule[1],
        )
    if tier == 7:
        if i >= 7:
            op = ["UNION", "INTERSECT", "EXCEPT"][i - 7]
            desc = ["either set or both", "both sets", "the first set only"][i - 7]
            return task(
                "Set operations",
                f"From {e}, set A is site IDs with {a} events. Set B is site IDs below 4 with price above {k}. Return distinct site_id in {desc}.",
                f"SELECT site_id FROM @E WHERE kind='{a}' {op} SELECT site_id FROM @E WHERE site_id<4 AND price>{k}",
            )
        cond = [
            f"units>{k}",
            f"kind='{a}'",
            f"day>={d}",
            f"price<={k}",
            f"units*price>{k * 7}",
            f"kind='{b}'",
            f"day<{d}",
        ][i]
        measure = ["1", "units", "units*price"][i % 3]
        return task(
            "Split ledger",
            f"From {e}, return each site_id and sum of {measure} for rows where {cond}. Use zero for nonmatches and include all sites present in this table.",
            f"SELECT site_id,sum(CASE WHEN {cond} THEN {measure} ELSE 0 END) FROM @E GROUP BY site_id",
        )
    if tier == 8:
        name, fn = [
            ("row number", "row_number()"),
            ("running sum", f"sum({col})"),
            ("previous value", f"lag({col})"),
            ("next value", f"lead({col})"),
            ("running maximum", f"max({col})"),
            ("running minimum", f"min({col})"),
            ("first value", f"first_value({col})"),
            ("two-row moving sum including current and previous", f"sum({col})"),
            ("running average rounded to two decimals", f"avg({col})"),
            ("change since previous row", f"lag({col})"),
        ][i]
        frame = " ROWS BETWEEN 1 PRECEDING AND CURRENT ROW" if i == 7 else ""
        calc = f"{fn} OVER ({sequence}{frame})"
        if i == 8:
            calc = f"round({calc},2)"
        if i == 9:
            calc = f"{col}-" + calc
        return task(
            "Temporal drift",
            f"From {e} show event id and {name} of {col} within each site in day then id order, both ascending. Keep missing neighbors NULL. Any output order.",
            f"SELECT id,{calc} FROM @E",
        )
    if i < 5:
        group = ["site_id", "day", "kind", "site_id", "day"][i]
        sort = ["units", "price", "units*price", "price", "units"][i]
        return task(
            "Elite extraction",
            f"From {e} return id and {group} for the top {1 + i % 2} events per {group} by {sort} descending. Break ties by lowest id.",
            f"WITH ranked AS (SELECT *,row_number() OVER(PARTITION BY {group} ORDER BY {sort} DESC,id) AS rn FROM @E) SELECT id,{group} FROM ranked WHERE rn<={1 + i % 2}",
        )
    agg = [
        "sum(units)",
        "sum(units*price)",
        "max(price)",
        "sum(price)",
        "max(units*price)",
    ][i - 5]
    return task(
        "Command transfer",
        f"Join {s} to {e}. For each zone return zone, winning site name and its {agg}. Only active sites compete. Highest score wins, ties go to alphabetically first name.",
        f"WITH scores AS (SELECT zone,name,{agg} AS score FROM {join} GROUP BY zone,name), ranked AS (SELECT *,row_number() OVER(PARTITION BY zone ORDER BY score DESC,name) AS rn FROM scores) SELECT zone,name,score FROM ranked WHERE rn=1",
    )


def points(number):
    return 20 + 5 * ((number - 1) // 100) + (25 if number % 10 == 0 else 0)


def brief(number):
    tier = (number - 1) // 100
    world = (number - 1) // 10 % 10
    task = contract(number)
    tables = dataset(number)
    target = query(task.solution, set(), tables=tables)
    return {
        "number": number,
        "total": TOTAL,
        "world": WORLDS[world][0],
        "title": task.title,
        "prompt": task.prompt,
        "tiers": [t[1] for t in TIERS],
        "tierName": TIERS[tier][0],
        "hint": TIERS[tier][2],
        "tables": tables,
        "target": target,
        "ordered": task.ordered,
        "xp": points(number),
    }


def signature(sql, reads, features):
    # Combine the compiled query's function and read events with unquoted keywords.
    clean = re.sub(
        r"""--[^\n]*|/\*.*?(?:\*/|$)|'(?:''|[^'])*'|"(?:""|[^"])*"|`[^`]*`|\[[^\]]*\]""",
        " ",
        sql,
        flags=re.DOTALL,
    )
    tokens = set(re.findall(r"[A-Z_]+", clean.upper()))
    if "OVER" in tokens and features & {
        "row_number",
        "rank",
        "dense_rank",
        "lag",
        "lead",
        "sum",
        "count",
        "avg",
        "min",
        "max",
        "first_value",
        "last_value",
    }:
        return "Window"
    if "WITH" in tokens and "nested" in features:
        return "CTE"
    if "nested" in features:
        return "Subquery"
    if len(reads) > 1 and "JOIN" in tokens:
        return "Join"
    if features & {"sum", "avg", "min", "max", "count"}:
        return "Aggregate"
    if tokens & {"UNION", "INTERSECT", "EXCEPT"}:
        return "Set"
    return "Direct"


def grade(attempt):
    task = contract(attempt.number)
    for variant in range(3):
        tables = dataset(attempt.number, variant)
        reads, features = set(), set()
        expected = query(task.solution, set(), tables=tables)
        actual = query(attempt.sql, reads, tables=tables, features=features)
        if variant == 0:
            result = actual
            method = signature(attempt.sql, reads, features)
        rows = actual["rows"]
        target = expected["rows"]
        if (
            not reads
            or len(actual["columns"]) != len(expected["columns"])
            or Counter(rows) != Counter(target)
            or (task.ordered and rows != target)
        ):
            if variant:
                reason = "The visible rows match, but fresh data changed the answer. Check filters, ties and hardcoded values."
            elif len(actual["columns"]) != len(expected["columns"]):
                reason = (
                    f"Return {len(expected['columns'])} columns in the requested order."
                )
            elif Counter(rows) == Counter(target):
                reason = "Right rows. Check sorting and tie-breaks."
            else:
                reason = f"{sum((Counter(target) - Counter(rows)).values())} missing rows · {sum((Counter(rows) - Counter(target)).values())} extra. Compare your output with the target."
            return dict(**result, correct=False, reason=reason)
    return dict(**result, correct=True, method=method)
