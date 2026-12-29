import { Bookmark, Clock3, Database, Search, PackageSearch } from "lucide-react";
import type { GoodsSummary } from "@/types/gtnh";
import { ItemIcon } from "./ItemIcon";

export type CatalogMode = "browse" | "bookmarks" | "recent";

export function CatalogPanel({ mode, items, total, selectedId, atlasUrl, kind, loading, onKindChange, onSelect, onLoadMore, hasMore }: {
  mode: CatalogMode;
  items: GoodsSummary[];
  total: number;
  selectedId?: string;
  atlasUrl: string | null;
  kind: string;
  loading: boolean;
  onKindChange: (kind: string) => void;
  onSelect: (item: GoodsSummary) => void;
  onLoadMore: () => void;
  hasMore: boolean;
}) {
  const title = mode === "browse" ? "物品索引" : mode === "bookmarks" ? "我的收藏" : "最近查看";
  return (
    <aside className="catalog-panel">
      <div className="catalog-heading"><div><span className="panel-overline">LIBRARY</span><h2>{title}</h2></div><span className="result-count">{total.toLocaleString("zh-CN")}</span></div>
      {mode === "browse" && <div className="kind-filter" aria-label="物品类型"><button className={kind === "all" ? "active" : ""} onClick={() => onKindChange("all")}>全部</button><button className={kind === "item" ? "active" : ""} onClick={() => onKindChange("item")}>物品</button><button className={kind === "fluid" ? "active" : ""} onClick={() => onKindChange("fluid")}>流体</button></div>}
      <div className="catalog-scroll">
        {loading && !items.length ? <div className="catalog-skeleton">{Array.from({ length: 9 }, (_, i) => <div key={i}><span /><p /></div>)}</div> : items.length ? <div className="catalog-list">{items.map((item) => <button type="button" key={item.id} className={`catalog-item ${selectedId === item.id ? "selected" : ""}`} onClick={() => onSelect(item)}><ItemIcon item={item} atlasUrl={atlasUrl} size={40} /><span className="catalog-item-copy"><strong>{item.name}</strong><span>{item.mod}</span></span>{item.kind === "fluid" && <span className="fluid-tag">流体</span>}</button>)}</div> : <div className="catalog-empty">{mode === "bookmarks" ? <Bookmark size={27} /> : mode === "recent" ? <Clock3 size={27} /> : <PackageSearch size={27} />}<h3>{mode === "bookmarks" ? "还没有收藏" : mode === "recent" ? "还没有查看记录" : "没有匹配结果"}</h3><p>{mode === "browse" ? "试试英文名、注册名，或用 @gregtech 筛选模组。" : "点击物品后，对应记录会出现在这里。"}</p></div>}
        {hasMore && <button type="button" className="load-more" onClick={onLoadMore}>加载更多 <Database size={14} /></button>}
      </div>
      {mode === "browse" && <div className="catalog-foot"><Search size={13} /><span>支持名称、Tooltip、注册名与 @模组 搜索</span></div>}
    </aside>
  );
}
