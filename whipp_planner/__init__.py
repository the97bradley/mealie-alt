"""On-device weekly meal planner recovered from Whipp (app.whipp).

The shipped Android client plans locally from a recipe catalog, store price
index, and user preferences. Cloud functions are only used later for Kroger
and Walmart cart matching.
"""

from .generate import generate_week
from .models import Preferences, WeekPlan

__all__ = ["Preferences", "WeekPlan", "generate_week"]
