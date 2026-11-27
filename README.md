# mealie-alt

Whipp-style weekly meal planning for [Mealie](https://github.com/mealie-recipes/mealie).

Whipp (the Android app `app.whipp`) does **not** call a model to invent dinners. The APK ships a local recipe bank plus store price indexes. Given a weekly grocery cap, household size, diets/dislikes, kitchen kit, and a supermarket, it filters that bank and scores remaining dishes with a weighted lottery, then rolls leftovers into a shopping list. Kroger/Walmart carts are a later cloud step; planning itself is on-device.

This repo ports that planner and maps its output onto Mealie's existing meal-plan and shopping-list APIs.

```bash
python3 -m whipp_planner \
  --catalog tests/fixtures/recipes.json \
  --store tesco \
  --budget 80 \
  --people 2 \
  --diet vegan \
  --dislike coriander
```

Push the plan into a running Mealie (recipes must already exist; map Whipp ids to Mealie UUIDs):

```bash
python3 -m whipp_planner \
  --catalog path/to/recipes.json \
  --store kroger \
  --budget 100 \
  --people 4 \
  --diet glutenFree \
  --week-start 2026-11-23 \
  --recipe-map recipe-map.json \
  --mealie https://mealie.example \
  --token "$MEALIE_TOKEN" \
  --shopping-list "$LIST_UUID"
```
