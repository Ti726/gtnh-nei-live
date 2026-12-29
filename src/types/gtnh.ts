export type GoodsKind = "item" | "fluid" | "oredict";

export type GoodsSummary = {
  id: string;
  name: string;
  mod: string;
  internalName: string;
  iconId: number;
  kind: GoodsKind;
  tooltip: string[];
  damage?: number;
  stackSize?: number;
  nbt?: string | null;
};

export type RecipeStack = {
  goods: GoodsSummary;
  ioType: number;
  slot: number;
  amount: number;
  probability: number;
};

export type RecipeDetail = {
  id: string;
  typeName: string;
  category: string;
  crafters: GoodsSummary[];
  durationTicks: number;
  eut: number;
  amperage: number;
  voltageTier: number;
  metadata: { key: string; value: number }[];
  items: RecipeStack[];
};

export type SearchResult = {
  items: GoodsSummary[];
  total: number;
};

export type DetailResult = {
  item: GoodsSummary;
  recipes: RecipeDetail[];
};

export type DatasetStats = {
  items: number;
  fluids: number;
  recipes: number;
  recipeTypes: number;
};
