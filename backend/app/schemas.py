"""API로 주고받는 데이터 모양 (Pydantic).

여기 적힌 규칙(예: 0 이상)에 맞지 않는 값이 오면 FastAPI가 자동으로 거절해요.
"""
import datetime as dt
from typing import Literal

from pydantic import BaseModel, Field


class StoreIn(BaseModel):
    store_name: str = Field(min_length=1, max_length=50)


class MenuSelectionIn(BaseModel):
    menu_ids: list[int] = Field(min_length=1)


class RecipeItemIn(BaseModel):
    ingredient_id: int
    amount: float = Field(gt=0)  # 0이나 음수는 안 돼요


class MenuUpdateIn(BaseModel):
    price: int = Field(ge=0)
    shelf_life_days: int | None = Field(default=None, ge=0)
    batch_size: int = Field(ge=1)
    recipe: list[RecipeItemIn]


class InventoryItemIn(BaseModel):
    item_type: Literal["menu", "ingredient"]
    item_id: int
    qty: int = Field(ge=0)


class InventoryIn(BaseModel):
    date: dt.date
    items: list[InventoryItemIn]


class AdoptIn(BaseModel):
    date: dt.date | None = None
