from __future__ import annotations

from typing import TYPE_CHECKING, Any
from uuid import UUID

from whipp_planner.catalog import recipe_cost
from whipp_planner.generate import generate_week
from whipp_planner.models import Preferences, WeekPlan

if TYPE_CHECKING:
    from mealie.schema.recipe.recipe import RecipeOut, RecipeSummary
    from mealie.schema.recipe.recipe_ingredient import RecipeIngredient

TAG_TO_DIET = {
    "vegan": "vegan",
    "vegetarian": "vegetarian",
    "pescatarian": "pescatarian",
    "gluten free": "glutenFree",
    "gluten-free": "glutenFree",
    "dairy free": "dairyFree",
    "dairy-free": "dairyFree",
    "nut free": "nutFree",
    "keto": "keto",
    "halal": "halal",
    "kosher": "kosher",
    "low fodmap": "lowFodmap",
}

TOOL_TO_APPLIANCE = {
    "oven": "oven",
    "stove": "hob",
    "hob": "hob",
    "stovetop": "hob",
    "air fryer": "airFryer",
    "airfryer": "airFryer",
    "microwave": "microwave",
    "rice cooker": "riceCooker",
    "slow cooker": "slowCooker",
    "crockpot": "slowCooker",
}

SLOT_ENTRY = {0: "dinner", 1: "lunch", 2: "breakfast"}


def _diet_tags(recipe: RecipeSummary) -> list[str]:
    out: list[str] = []
    for tag in recipe.tags or []:
        key = tag.name.lower().replace("_", " ")
        mapped = TAG_TO_DIET.get(key) or TAG_TO_DIET.get(key.replace("-", " "))
        if mapped:
            out.append(mapped)
    extras = getattr(recipe, "extras", None) or {}
    extra_diets = extras.get("diets") or extras.get("diet") or []
    if isinstance(extra_diets, str):
        extra_diets = [extra_diets]
    out.extend(str(d) for d in extra_diets)
    return out


def _appliances(recipe: RecipeSummary) -> list[str]:
    found: list[str] = []
    for tool in recipe.tools or []:
        key = tool.name.lower()
        mapped = TOOL_TO_APPLIANCE.get(key)
        if mapped and mapped not in found:
            found.append(mapped)
    return found or ["oven", "hob"]


def _minutes(recipe: RecipeSummary) -> int:
    seconds = recipe.total_time_seconds or recipe.perform_time_seconds
    if seconds:
        return max(1, int(seconds) // 60)
    return 30


def _ingredient(ing: RecipeIngredient, extras: dict[str, Any]) -> dict[str, Any]:
    name = (ing.food.name if ing.food else None) or ing.note or "item"
    unit = ing.unit.name if ing.unit else ""
    amount = float(ing.quantity or 0)
    price = 0.0
    if ing.food and ing.food.extras:
        try:
            price = float(ing.food.extras.get("price") or 0)
        except (TypeError, ValueError):
            price = 0.0
    if not price:
        try:
            price = float(extras.get("price") or 0)
        except (TypeError, ValueError):
            price = 0.0
    return {
        "name": name,
        "amount": amount,
        "unit": unit,
        "price": price,
        "aisle": "other",
        "allergens": [],
        "isStaple": False,
    }


def recipe_to_catalog(recipe: RecipeOut) -> dict[str, Any]:
    extras = recipe.extras or {}
    return {
        "id": str(recipe.id),
        "name": recipe.name,
        "serves": int(recipe.recipe_servings or 2) or 2,
        "kcal": 0,
        "timeMinutes": _minutes(recipe),
        "protein": 0,
        "carbs": 0,
        "fat": 0,
        "tags": [t.name for t in recipe.tags or []],
        "diets": _diet_tags(recipe),
        "priorities": [],
        "appliances": _appliances(recipe),
        "cuisine": (recipe.recipe_category[0].name if recipe.recipe_category else extras.get("cuisine") or ""),
        "proteinType": str(extras.get("proteinType") or extras.get("protein_type") or ""),
        "tier": str(extras.get("tier") or "everyday"),
        "familiarity": str(extras.get("familiarity") or "variety"),
        "family": bool(extras.get("family") or False),
        "spice": str(extras.get("spice") or "none"),
        "ingredients": [_ingredient(ing, extras) for ing in recipe.recipe_ingredient or []],
    }


def plan_from_recipes(recipes: list[RecipeOut], prefs: Preferences, seed: int | None = None) -> WeekPlan:
    catalog = [recipe_to_catalog(r) for r in recipes]
    return generate_week(catalog, prefs, seed=seed)


def recipe_scale(recipe: RecipeOut, people: int) -> float:
    serves = recipe.recipe_servings or 2
    return people / max(float(serves), 1.0)


def meal_cost(recipe: RecipeOut, people: int, shop: str) -> float:
    return recipe_cost(recipe_to_catalog(recipe), people, shop)


def uuid_of(recipe_id: str) -> UUID:
    return UUID(recipe_id)
