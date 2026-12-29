/// <reference lib="webworker" />
import { Repository, Goods, Item, Fluid, OreDict, Recipe, RecipeObject } from "../lib/gtnh/repository";
import { cleanNeiText } from "../lib/gtnh/text";
import type { DatasetStats, DetailResult, GoodsSummary, RecipeDetail, RecipeStack, SearchResult } from "../types/gtnh";

let repository: Repository | null = null;
let catalog: GoodsSummary[] = [];

function summarize(goods: RecipeObject): GoodsSummary {
  if (goods instanceof Goods) {
    return {
      id: goods.id,
      name: cleanNeiText(goods.name),
      mod: goods.mod,
      internalName: goods.internalName,
      iconId: goods.iconId,
      kind: goods instanceof Fluid ? "fluid" : "item",
      tooltip: goods.tooltip.map(cleanNeiText).filter(Boolean),
      nbt: goods.nbt,
      ...(goods instanceof Item ? { damage: goods.damage, stackSize: goods.stackSize } : {}),
    };
  }
  if (goods instanceof OreDict) {
    const first = goods.items[0];
    return {
      id: goods.id,
      name: cleanNeiText(goods.name),
      mod: "Ore Dictionary",
      internalName: goods.id,
      iconId: goods.iconId,
      kind: "oredict",
      tooltip: [`矿物词典 · ${goods.items.length} 个可替换物品`],
      ...(first ? { damage: first.damage, stackSize: first.stackSize } : {}),
    };
  }
  return { id: goods.id, name: goods.id, mod: "", internalName: goods.id, iconId: -1, kind: "item", tooltip: [] };
}

function mapRecipe(recipe: Recipe): RecipeDetail {
  const type = recipe.recipeType;
  const gt = recipe.gtRecipe;
  const crafters = [...type.singleblocks, ...type.multiblocks].filter(Boolean).slice(0, 16).map(summarize);
  if (!crafters.length && type.defaultCrafter) crafters.push(summarize(type.defaultCrafter));
  const items: RecipeStack[] = recipe.items.map((entry) => ({
    goods: summarize(entry.goods),
    ioType: entry.type,
    slot: entry.slot,
    amount: entry.amount,
    probability: entry.probability,
  }));
  return {
    id: recipe.id,
    typeName: cleanNeiText(type.name),
    category: cleanNeiText(type.category),
    crafters,
    durationTicks: gt?.durationTicks ?? 0,
    eut: gt?.voltage ?? 0,
    amperage: gt?.amperage ?? 0,
    voltageTier: gt?.voltageTier ?? -1,
    metadata: gt?.metadata.map((entry) => ({ key: entry.key, value: entry.value })) ?? [],
    items,
  };
}

function detail(id: string, mode: "production" | "consumption"): DetailResult | null {
  if (!repository) return null;
  const goods = repository.getById<RecipeObject>(id);
  if (!goods) return null;
  const sources: Goods[] = goods instanceof OreDict ? goods.items : goods instanceof Goods ? [goods] : [];
  const pointers = new Set<number>();
  for (const source of sources) {
    for (const pointer of (mode === "production" ? source.production : source.consumption)) pointers.add(pointer);
  }
  const recipes = Array.from(pointers, (pointer) => repository!.getObject(pointer, Recipe)).map(mapRecipe);
  recipes.sort((a, b) => a.typeName.localeCompare(b.typeName) || a.eut - b.eut || a.durationTicks - b.durationTicks);
  return { item: summarize(goods), recipes };
}

function search(query: string, kind: string, page: number): SearchResult {
  const normalized = query.trim().toLocaleLowerCase();
  const modMatch = normalized.match(/(?:^|\s)@([^\s]+)/);
  const modQuery = modMatch?.[1] ?? "";
  const textQuery = normalized.replace(/(?:^|\s)@[^\s]+/g, " ").trim();
  const words = textQuery.split(/\s+/).filter(Boolean);
  const filtered = catalog.filter((item) => {
    if (kind !== "all" && item.kind !== kind) return false;
    if (modQuery && !`${item.mod} ${item.internalName.split(":")[0]}`.toLocaleLowerCase().includes(modQuery)) return false;
    const haystack = `${item.name} ${item.internalName} ${item.tooltip.join(" ")}`.toLocaleLowerCase();
    return words.every((word) => haystack.includes(word));
  });
  filtered.sort((a, b) => {
    if (textQuery) {
      const an = a.name.toLocaleLowerCase();
      const bn = b.name.toLocaleLowerCase();
      const ae = an === textQuery ? 0 : an.startsWith(textQuery) ? 1 : 2;
      const be = bn === textQuery ? 0 : bn.startsWith(textQuery) ? 1 : 2;
      if (ae !== be) return ae - be;
    }
    return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
  });
  const pageSize = 80;
  return { items: filtered.slice(page * pageSize, (page + 1) * pageSize), total: filtered.length };
}

self.onmessage = (event: MessageEvent) => {
  const { requestId, type, payload } = event.data;
  try {
    if (type === "init") {
      const compressed = payload.data as ArrayBuffer;
      const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip"));
      new Response(stream).arrayBuffer().then((buffer) => {
        repository = Repository.load(buffer);
        const items = Array.from(repository.items, (pointer) => summarize(repository!.getObject(pointer, Item)));
        const fluids = Array.from(repository.fluids, (pointer) => summarize(repository!.getObject(pointer, Fluid)));
        catalog = [...items, ...fluids];
        const stats: DatasetStats = {
          items: repository.items.length,
          fluids: repository.fluids.length,
          recipes: repository.recipes.length,
          recipeTypes: repository.recipeTypes.length,
        };
        self.postMessage({ requestId, type: "result", payload: stats });
      }).catch((error) => self.postMessage({ requestId, type: "error", error: error.message }));
      return;
    }
    let result: unknown;
    if (type === "search") result = search(payload.query, payload.kind, payload.page);
    else if (type === "detail") result = detail(payload.id, payload.mode);
    else if (type === "exact") result = search(payload.query, "all", 0).items.filter((item) => item.name.toLocaleLowerCase() === payload.query.toLocaleLowerCase());
    else throw new Error(`Unknown worker request: ${type}`);
    self.postMessage({ requestId, type: "result", payload: result });
  } catch (error) {
    self.postMessage({ requestId, type: "error", error: error instanceof Error ? error.message : String(error) });
  }
};

export {};
