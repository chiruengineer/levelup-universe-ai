"""Replayable mission rules. Never accept scores from the client."""

import math
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class Turn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    price: int = Field(ge=5, le=40)
    stock: int = Field(ge=0, le=80)
    ads: int = Field(ge=0, le=100)


class Flight(BaseModel):
    model_config = ConfigDict(extra="forbid")
    game: Literal["flight"]
    stage: int = Field(ge=1, le=12)
    burn: int = Field(ge=0, le=30000)


class Venture(BaseModel):
    model_config = ConfigDict(extra="forbid")
    game: Literal["venture"]
    stage: int = Field(ge=1, le=12)
    turns: list[Turn] = Field(min_length=1, max_length=5)


def flight(stage):
    world, g = [("Moon", 1.62), ("Mars", 3.71), ("Earth", 9.81), ("Jupiter", 24.79)][
        (stage - 1) % 4
    ]
    height = 70 + stage * 8
    # One impulse opposing descent. Brake before impact without reversing.
    return {
        "world": world,
        "g": g,
        "height": height,
        "limit": round(math.sqrt(2 * g * height) * (0.52 - 0.018 * stage), 2),
    }


def market(stage):
    return {
        "goal": 1800 + stage * 110,
        "days": [
            {
                "demand": 80 + (stage * 11 + i * 19) % 41,
                "cost": 6 + (stage * 3 + i * 2) % 7,
            }
            for i in range(5)
        ],
    }


def score(a):
    if isinstance(a, Flight):
        cfg = flight(a.stage)
        remaining = cfg["height"] - cfg["g"] * (a.burn / 1000) ** 2 / 2
        speed = math.sqrt(2 * cfg["g"] * max(0, remaining))
        return {
            "correct": remaining > 0 and speed <= cfg["limit"],
            "speed": round(speed, 2),
            "late": remaining <= 0,
        }
    cfg = market(a.stage)
    cash = 500
    inventory = 0
    history = []
    for turn, day in zip(a.turns, cfg["days"]):
        spend = day["cost"] * turn.stock + turn.ads
        if spend > cash:
            from fastapi import HTTPException

            raise HTTPException(400, "Purchase exceeds cash. Reduce stock or ads.")
        inventory += turn.stock
        sold = min(inventory, max(0, day["demand"] - 3 * turn.price + turn.ads // 5))
        inventory -= sold
        cash += sold * turn.price - spend
        history.append({"sold": sold, "cash": cash, "inventory": inventory})
    return {"correct": len(history) == 5 and cash >= cfg["goal"], "history": history}
