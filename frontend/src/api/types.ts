// 백엔드 API가 돌려주는 데이터 모양

export type Status = {
  store_name: string;
  onboarded: boolean;
  has_sales: boolean;
  last_sales_date: string | null;
  today: string;
  is_sample: boolean;
  offline?: boolean; // 백엔드 연결이 안 돼서 샘플 데이터로 보는 중
};

export type MenuSummary = {
  id: number;
  name: string;
  category: "dessert" | "drink";
  is_baked: boolean;
  is_active: boolean;
  price: number;
  shelf_life_days: number | null;
  batch_size: number;
};

export type RecipeLine = {
  ingredient_id: number;
  name: string;
  unit: string;
  amount: number;
  tomorrow_amount: number;
};

export type MenuDetail = MenuSummary & {
  recipe: RecipeLine[];
  tomorrow_qty: number;
  tomorrow_label: string;
};

export type Ingredient = { id: number; name: string; unit: string; pack_label: string; pack_name: string };

export type SalesSummary = {
  file_name: string;
  start: string | null;
  end: string | null;
  days: number;
  total_rows: number;
  total_qty: number;
  daily_avg: number;
  matched_menu_count: number;
  file_menu_count: number;
  unknown_menus: string[];
  errors: { row: number; message: string }[];
  error_count: number;
  saved_rows?: number;
};

export type ForecastItem = {
  menu_id: number;
  name: string;
  category: "dessert" | "drink";
  is_baked: boolean;
  predicted: number;
  low: number;
  high: number;
  days_used: number;
  basis: Basis;
  adopted: number | null;
};

export type Basis = "same_weekday" | "recent_days" | "no_data";

export type Forecast = {
  target_date: string;
  date_label: string;
  weekday: string;
  basis: Basis;
  weeks_used: number;
  weeks_wanted: number;
  weekday_effect: number | null;
  accuracy: number | null;
  items: ForecastItem[];
};

export type InventoryRow = {
  item_type: "menu" | "ingredient";
  item_id: number;
  name: string;
  qty: number;
  from_date: string | null;
  pack_name?: string;
};

export type Inventory = {
  date: string;
  date_label: string;
  saved: boolean;
  desserts: InventoryRow[];
  ingredients: InventoryRow[];
};

export type OrderLine = {
  ingredient_id: number;
  name: string;
  pack_name: string;
  need_amount: number;
  unit: string;
  need_packs: number;
  stock_packs: number;
  stock_entered: boolean;
  order_packs: number;
  days_left: number | null;
};

export type SupplierOrder = {
  supplier_id: number | null;
  name: string;
  note: string;
  order_cycle: "daily" | "weekly";
  items: OrderLine[];
};

export type Orders = {
  target_date: string;
  stock_date: string | null;
  suppliers: SupplierOrder[];
  order_supplier_count: number;
  order_item_count: number;
  missing_stock: boolean;
};

export type Briefing = {
  store_name: string;
  is_sample: boolean;
  offline?: boolean;
  today: string;
  tomorrow: string;
  tomorrow_label: string;
  is_weekend: boolean;
  has_sales: boolean;
  last_sales_date: string | null;
  bake: ForecastItem[];
  bake_adopted: boolean;
  orders: {
    supplier_count: number;
    item_count: number;
    lines: { name: string; order_packs: number; pack_name: string }[];
    missing_stock: boolean;
  };
  leftovers: { menu_id: number; name: string; qty: number; shelf_life_days: number | null }[];
  closing_entered_today: boolean;
  yesterday: {
    date: string;
    date_label: string;
    status: "ok" | "no_sales";
    source?: "saved" | "recomputed";
    items: { menu_id: number; name: string; recommended: number; actual: number; verdict: string }[];
  };
};

export type PromoChannel = "instagram" | "daangn" | "naver";

export type Promo = {
  leftover: { menu_id: number; name: string; qty: number; shelf_life_days: number | null } | null;
  tomorrow_label?: string;
  set?: { drink: string | null; price: number };
  drafts: Record<PromoChannel, string[]> | null;
};
