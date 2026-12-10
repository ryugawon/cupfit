"""DB 테이블 정의. (표 하나 = 클래스 하나)"""
from datetime import date

from sqlalchemy import Boolean, Date, Float, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class StoreSetting(Base):
    """가게 설정 (가게 이름 등)을 '이름=값' 형태로 저장."""

    __tablename__ = "store_settings"
    key: Mapped[str] = mapped_column(String(50), primary_key=True)
    value: Mapped[str] = mapped_column(String(200))


class Supplier(Base):
    """거래처. 예: 우유 대리점, 베이킹 재료몰"""

    __tablename__ = "suppliers"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True)
    note: Mapped[str] = mapped_column(String(100), default="")  # 예: "마감 22:00"
    order_cycle: Mapped[str] = mapped_column(String(10), default="daily")  # daily | weekly
    sort_order: Mapped[int] = mapped_column(Integer, default=0)


class Ingredient(Base):
    """원재료. 재고·발주는 포장 단위(팩·개·봉)로 셉니다."""

    __tablename__ = "ingredients"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True)  # 예: 우유
    unit: Mapped[str] = mapped_column(String(10))  # 레시피 단위: g | ml | 개
    pack_size: Mapped[float] = mapped_column(Float)  # 포장 하나에 든 양 (예: 1000)
    pack_label: Mapped[str] = mapped_column(String(20))  # 화면 표시용 (예: 1L)
    pack_name: Mapped[str] = mapped_column(String(10))  # 포장 세는 말 (예: 팩)
    supplier_id: Mapped[int | None] = mapped_column(ForeignKey("suppliers.id"))
    sort_order: Mapped[int] = mapped_column(Integer, default=0)

    supplier: Mapped[Supplier | None] = relationship()


class Menu(Base):
    __tablename__ = "menus"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True)
    category: Mapped[str] = mapped_column(String(10))  # dessert | drink
    is_baked: Mapped[bool] = mapped_column(Boolean, default=False)  # 매장에서 미리 굽는 디저트
    is_active: Mapped[bool] = mapped_column(Boolean, default=False)  # 우리 가게에서 파는 메뉴
    price: Mapped[int] = mapped_column(Integer, default=0)
    shelf_life_days: Mapped[int | None] = mapped_column(Integer)  # 보관 기간(일)
    batch_size: Mapped[int] = mapped_column(Integer, default=1)  # 1회 만드는 개수
    sort_order: Mapped[int] = mapped_column(Integer, default=0)

    recipe_items: Mapped[list["RecipeItem"]] = relationship(
        back_populates="menu", cascade="all, delete-orphan"
    )


class RecipeItem(Base):
    """레시피 한 줄: 메뉴를 1회(batch_size개) 만들 때 재료를 얼마나 쓰는지."""

    __tablename__ = "recipe_items"
    __table_args__ = (UniqueConstraint("menu_id", "ingredient_id"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    menu_id: Mapped[int] = mapped_column(ForeignKey("menus.id"))
    ingredient_id: Mapped[int] = mapped_column(ForeignKey("ingredients.id"))
    amount: Mapped[float] = mapped_column(Float)

    menu: Mapped[Menu] = relationship(back_populates="recipe_items")
    ingredient: Mapped[Ingredient] = relationship()


class Sale(Base):
    """하루 메뉴별 판매 수량. 같은 날짜+메뉴는 한 줄만 있어요."""

    __tablename__ = "sales"
    __table_args__ = (UniqueConstraint("date", "menu_id"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    date: Mapped[date] = mapped_column(Date, index=True)
    menu_id: Mapped[int] = mapped_column(ForeignKey("menus.id"))
    qty: Mapped[int] = mapped_column(Integer)


class InventoryCount(Base):
    """마감 재고. item_type이 menu면 디저트 개수, ingredient면 포장 개수."""

    __tablename__ = "inventory_counts"
    __table_args__ = (UniqueConstraint("date", "item_type", "item_id"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    date: Mapped[date] = mapped_column(Date, index=True)
    item_type: Mapped[str] = mapped_column(String(20))  # menu | ingredient
    item_id: Mapped[int] = mapped_column(Integer)
    qty: Mapped[int] = mapped_column(Integer)


class Forecast(Base):
    """저장해 둔 예측. 다음 날 '어제 추천 vs 실제' 비교에 씁니다."""

    __tablename__ = "forecasts"
    __table_args__ = (UniqueConstraint("target_date", "menu_id"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    target_date: Mapped[date] = mapped_column(Date, index=True)
    menu_id: Mapped[int] = mapped_column(ForeignKey("menus.id"))
    predicted: Mapped[int] = mapped_column(Integer)
    low: Mapped[int] = mapped_column(Integer)
    high: Mapped[int] = mapped_column(Integer)
    adopted: Mapped[int | None] = mapped_column(Integer)  # 사장님이 '채택'한 수량
