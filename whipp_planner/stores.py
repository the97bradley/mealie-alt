"""US grocery stores and price index, from app.whipp.core.Store."""

from __future__ import annotations

STORE_MARKET = {
    "walmart": "us",
    "kroger": "us",
    "target": "us",
    "aldiUS": "us",
    "publix": "us",
    "safeway": "us",
    "wholeFoods": "us",
    "wegmans": "us",
    "traderJoes": "us",
    "costco": "us",
    "heb": "us",
    "meijer": "us",
    "stopShop": "us",
    "foodLion": "us",
    "winco": "us",
    "staterBros": "us",
    "sprouts": "us",
    "shopRite": "us",
    "bjs": "us",
    "giant": "us",
    "weis": "us",
    "marketBasket": "us",
    "priceRite": "us",
    "groceryOutlet": "us",
    "amazonFresh": "us",
}

STORE_INDEX = {
    "walmart": 0.87,
    "kroger": 1.0,
    "target": 0.92,
    "aldiUS": 0.8,
    "publix": 1.05,
    "safeway": 0.95,
    "wholeFoods": 1.22,
    "wegmans": 0.94,
    "traderJoes": 1.0,
    "costco": 0.72,
    "heb": 0.87,
    "meijer": 0.96,
    "stopShop": 1.02,
    "foodLion": 0.98,
    "winco": 0.84,
    "staterBros": 1.01,
    "sprouts": 1.2,
    "shopRite": 0.97,
    "bjs": 0.73,
    "giant": 0.98,
    "weis": 0.98,
    "marketBasket": 0.85,
    "priceRite": 0.81,
    "groceryOutlet": 0.9,
    "amazonFresh": 0.85,
}


def market_for(shop: str) -> str:
    return STORE_MARKET.get(shop, "us")


def index_for(shop: str) -> float:
    return STORE_INDEX.get(shop, 1.0)
