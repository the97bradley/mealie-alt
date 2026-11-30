from datetime import UTC, datetime

from fastapi.testclient import TestClient

from mealie.schema.recipe.recipe_organizers import TagSave
from tests.integration_tests.user_household_tests.test_group_mealplan import create_recipe
from tests.utils import api_routes
from tests.utils.fixture_schemas import TestUser


def test_whipp_week_uses_tagged_recipes(api_client: TestClient, unique_user: TestUser):
    vegan = unique_user.repos.tags.create(TagSave(name="vegan", group_id=unique_user.group_id))
    vegan_recipes = [create_recipe(unique_user, tags=[vegan]) for _ in range(3)]
    create_recipe(unique_user)

    payload = {
        "weekStart": datetime.now(UTC).date().isoformat(),
        "budget": 80,
        "people": 2,
        "store": "walmart",
        "diets": ["vegan"],
        "cookingDays": [0, 1, 2],
        "mealsPerDay": 1,
        "seed": 7,
    }
    response = api_client.post(api_routes.households_mealplans_whipp, json=payload, headers=unique_user.token)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["people"] == 2
    assert body["store"] == "walmart"
    assert len(body["entries"]) == 3
    vegan_ids = {str(r.id) for r in vegan_recipes}
    for entry in body["entries"]:
        assert entry["recipeId"] in vegan_ids
        assert entry["entryType"] == "dinner"
