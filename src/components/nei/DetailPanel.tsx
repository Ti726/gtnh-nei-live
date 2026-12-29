import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Bookmark, Check, ChevronLeft, ChevronRight, Link2, SearchX } from "lucide-react";
import type { DetailResult, GoodsSummary } from "@/types/gtnh";
import { COMMON_NAME_ZH } from "@/lib/format";
import { ItemIcon } from "./ItemIcon";
import { RecipeCard } from "./RecipeCard";

const RECIPES_PER_PAGE = 20;

export function DetailPanel({ selected, detail, loading, mode, atlasUrl, bookmarked, canGoBack, onBack, onModeChange, onBookmark, onSelect, onShare }: {
  selected: GoodsSummary | null;
  detail: DetailResult | null;
  loading: boolean;
  mode: "production" | "consumption";
  atlasUrl: string | null;
  bookmarked: boolean;
  canGoBack: boolean;
  onBack: () => void;
  onModeChange: (mode: "production" | "consumption") => void;
  onBookmark: () => void;
  onSelect: (item: GoodsSummary) => void;
  onShare: () => Promise<void>;
}) {
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(0);
  const [copied, setCopied] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const categories = useMemo(() => Array.from(new Set(detail?.recipes.map((recipe) => recipe.typeName) ?? [])), [detail]);
  const recipes = category === "all" ? detail?.recipes ?? [] : detail?.recipes.filter((recipe) => recipe.typeName === category) ?? [];
  const pageCount = Math.max(1, Math.ceil(recipes.length / RECIPES_PER_PAGE));
  const currentPage = Math.min(page, pageCount - 1);
  const pageStart = currentPage * RECIPES_PER_PAGE;
  const visibleRecipes = recipes.slice(pageStart, pageStart + RECIPES_PER_PAGE);
  useEffect(() => { scrollRef.current?.scrollTo({ top: 0 }); }, [currentPage, category, selected?.id, mode]);
  const changeCategory = (next: string) => { setCategory(next); setPage(0); };
  if (!selected) return <section className="detail-empty"><SearchX size={32} /><h2>选择一个物品开始</h2><p>点击物品查看配方，点击配方中的材料继续追踪。</p></section>;
  return (
    <section className="detail-panel">
      <header className="item-header">
        <div className="item-heading-row">
          {(canGoBack) && <button type="button" className="icon-button back-button" onClick={onBack} aria-label="返回上一页"><ArrowLeft size={20} /></button>}
          <ItemIcon item={selected} atlasUrl={atlasUrl} size={64} className="selected-item-icon" />
          <div className="item-title-block">
            <div className="item-overline">{selected.kind === "fluid" ? "FLUID / 流体" : selected.kind === "oredict" ? "ORE DICTIONARY / 矿物词典" : "ITEM / 物品"}</div>
            <h1>{selected.name}</h1>
            {COMMON_NAME_ZH[selected.name] && <span className="zh-name">{COMMON_NAME_ZH[selected.name]}</span>}
            <p>{selected.mod}<span>·</span><code>{selected.internalName}</code></p>
          </div>
          <div className="item-actions">
            <button type="button" className={`icon-button ${bookmarked ? "active" : ""}`} onClick={onBookmark} aria-label={bookmarked ? "取消收藏" : "收藏物品"} title={bookmarked ? "取消收藏（F）" : "收藏（F）"}><Bookmark size={19} fill={bookmarked ? "currentColor" : "none"} /></button>
            <button type="button" className="icon-button" onClick={async () => { await onShare(); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }} aria-label="复制物品链接" title="复制物品链接">{copied ? <Check size={19} /> : <Link2 size={19} />}</button>
          </div>
        </div>
        <div className="recipe-mode-tabs" role="tablist" aria-label="配方查询方向">
          <button type="button" role="tab" aria-selected={mode === "production"} className={mode === "production" ? "active" : ""} onClick={() => onModeChange("production")}><span className="keycap">R</span>配方 <span className="tab-count">{mode === "production" && detail ? detail.recipes.length : ""}</span></button>
          <button type="button" role="tab" aria-selected={mode === "consumption"} className={mode === "consumption" ? "active" : ""} onClick={() => onModeChange("consumption")}><span className="keycap">U</span>用途 <span className="tab-count">{mode === "consumption" && detail ? detail.recipes.length : ""}</span></button>
        </div>
      </header>
      {categories.length > 1 && <div className="category-tabs"><button className={category === "all" ? "active" : ""} onClick={() => changeCategory("all")}>全部机器 <span>{detail?.recipes.length}</span></button>{categories.map((name) => <button key={name} className={category === name ? "active" : ""} onClick={() => changeCategory(name)}>{name}<ChevronRight size={13} /></button>)}</div>}
      <div className="recipes-scroll" ref={scrollRef}>
        {loading ? (
          <div className="recipe-loading">{[0, 1].map((n) => <div className="recipe-skeleton" key={n}><span /><div /><div /></div>)}</div>
        ) : recipes.length ? (
          <>
            <div className="recipe-list">
              {visibleRecipes.map((recipe, index) => <RecipeCard key={recipe.id} recipe={recipe} index={pageStart + index} atlasUrl={atlasUrl} onSelect={onSelect} />)}
            </div>
            {pageCount > 1 && (
              <nav className="recipe-pagination" aria-label="配方分页">
                <button type="button" className="secondary-button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={16} />上一页</button>
                <span><strong>{pageStart + 1}–{Math.min(pageStart + RECIPES_PER_PAGE, recipes.length)}</strong> / {recipes.length.toLocaleString("zh-CN")} 条<small>第 {currentPage + 1} / {pageCount} 页</small></span>
                <button type="button" className="secondary-button" disabled={currentPage >= pageCount - 1} onClick={() => setPage(currentPage + 1)}>下一页<ChevronRight size={16} /></button>
              </nav>
            )}
          </>
        ) : (
          <div className="no-recipes"><SearchX size={28} /><h2>{mode === "production" ? "未找到获取配方" : "未找到相关用途"}</h2><p>该物品可能由世界生成、任务或特殊机制获得，也可能不被当前导出器覆盖。</p><button className="secondary-button" onClick={() => onModeChange(mode === "production" ? "consumption" : "production")}>查看{mode === "production" ? "用途" : "配方"}</button></div>
        )}
      </div>
    </section>
  );
}
