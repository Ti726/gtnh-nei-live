import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bookmark, Boxes, CircleHelp, Database, Github, History, RefreshCw, Search, Settings2, X } from "lucide-react";
import { COMMUNITY_DATASET, type DatasetManifest } from "@contracts/types";
import { trpc } from "@/providers/trpc";
import { useGtnhDataset } from "@/hooks/use-gtnh-dataset";
import type { DetailResult, GoodsSummary } from "@/types/gtnh";
import { CatalogPanel, type CatalogMode } from "@/components/nei/CatalogPanel";
import { DetailPanel } from "@/components/nei/DetailPanel";
import { DatasetDialog } from "@/components/nei/DatasetDialog";
import { HelpDialog } from "@/components/nei/HelpDialog";
import "./App.css";

const FALLBACK_MANIFEST: DatasetManifest = { ...COMMUNITY_DATASET, etag: null, lastModified: null, reachable: false, checkedAt: new Date(0) };

function readStoredItems(key: string): GoodsSummary[] {
  try { return JSON.parse(localStorage.getItem(key) ?? "[]"); } catch { return []; }
}

async function copyText(text: string) {
  if (navigator.clipboard) return navigator.clipboard.writeText(text);
  const textarea = document.createElement("textarea");
  textarea.value = text;
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
}

export default function App() {
  const manifestQuery = trpc.dataset.manifest.useQuery(undefined, { refetchInterval: 60_000, staleTime: 45_000, retry: 1 });
  const activeManifest = manifestQuery.data ?? (manifestQuery.isError ? FALLBACK_MANIFEST : null);
  const dataset = useGtnhDataset(activeManifest);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [catalogMode, setCatalogMode] = useState<CatalogMode>("browse");
  const [items, setItems] = useState<GoodsSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState<GoodsSummary | null>(null);
  const [detail, setDetail] = useState<DetailResult | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [mode, setMode] = useState<"production" | "consumption">("production");
  const [mobileDetail, setMobileDetail] = useState(false);
  const [navStack, setNavStack] = useState<{ item: GoodsSummary; mode: "production" | "consumption" }[]>([]);
  const [bookmarks, setBookmarks] = useState<GoodsSummary[]>(() => readStoredItems("gtnh-nei-bookmarks"));
  const [recent, setRecent] = useState<GoodsSummary[]>(() => readStoredItems("gtnh-nei-recent"));
  const [datasetOpen, setDatasetOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const bootstrapRef = useRef(false);
  const detailSequence = useRef(0);

  useEffect(() => { localStorage.setItem("gtnh-nei-bookmarks", JSON.stringify(bookmarks)); }, [bookmarks]);
  useEffect(() => { localStorage.setItem("gtnh-nei-recent", JSON.stringify(recent.slice(0, 40))); }, [recent]);

  const selectItem = useCallback((item: GoodsSummary, nextMode: "production" | "consumption" = "production", userInitiated = true) => {
    if (userInitiated && selected && selected.id !== item.id) setNavStack((stack) => [...stack.slice(-19), { item: selected, mode }]);
    setSelected(item);
    setMode(nextMode);
    setMobileDetail(userInitiated);
    if (userInitiated) {
      setRecent((list) => [item, ...list.filter((entry) => entry.id !== item.id)].slice(0, 40));
      window.history.replaceState(null, "", `${window.location.pathname}#item=${encodeURIComponent(item.id)}`);
    }
  }, [selected, mode]);

  const goBack = useCallback(() => {
    const previous = navStack.at(-1);
    if (previous) {
      setNavStack((stack) => stack.slice(0, -1));
      setSelected(previous.item);
      setMode(previous.mode);
      window.history.replaceState(null, "", `${window.location.pathname}#item=${encodeURIComponent(previous.item.id)}`);
    } else setMobileDetail(false);
  }, [navStack]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      bootstrapRef.current = false;
      setSelected(null);
      setDetail(null);
      setNavStack([]);
      setMobileDetail(false);
    }, 0);
    return () => window.clearTimeout(handle);
  }, [dataset.source, dataset.stats?.recipes]);

  useEffect(() => {
    if (!dataset.stats || bootstrapRef.current) return;
    bootstrapRef.current = true;
    const sharedId = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("item");
    if (sharedId) {
      void dataset.client.detail(sharedId, "production").then((result) => {
        if (result) {
          selectItem(result.item, "production", false);
          setMobileDetail(true);
        }
      });
    } else {
      void dataset.client.exact("Steel Ingot").then(async (exact) => {
        const fallback = exact[0] ?? (await dataset.client.search("", "item", 0)).items[0];
        if (fallback) selectItem(fallback, "production", false);
      });
    }
  }, [dataset.stats, dataset.client, selectItem]);

  useEffect(() => {
    if (!dataset.stats || catalogMode !== "browse") return;
    const handle = window.setTimeout(() => {
      setSearching(true);
      void dataset.client.search(query, kind, 0).then((result) => {
        setItems(result.items);
        setTotal(result.total);
        setSearching(false);
      }).catch(() => setSearching(false));
    }, 180);
    return () => window.clearTimeout(handle);
  }, [query, kind, catalogMode, dataset.stats, dataset.client]);

  useEffect(() => {
    if (!selected || !dataset.stats) return;
    const sequence = ++detailSequence.current;
    const handle = window.setTimeout(() => {
      setDetailLoading(true);
      void dataset.client.detail(selected.id, mode).then((result) => {
        if (detailSequence.current !== sequence) return;
        setDetail(result);
        setDetailLoading(false);
      }).catch(() => { if (detailSequence.current === sequence) setDetailLoading(false); });
    }, 0);
    return () => window.clearTimeout(handle);
  }, [selected?.id, mode, dataset.stats, dataset.client, selected]);

  const displayedItems = useMemo(() => {
    if (catalogMode === "browse") return items;
    const source = catalogMode === "bookmarks" ? bookmarks : recent;
    const needle = query.toLocaleLowerCase().trim();
    return source.filter((item) => (!needle || `${item.name} ${item.internalName}`.toLocaleLowerCase().includes(needle)) && (kind === "all" || item.kind === kind));
  }, [catalogMode, items, bookmarks, recent, query, kind]);

  const loadMore = async () => {
    if (catalogMode !== "browse") return;
    setSearching(true);
    const result = await dataset.client.search(query, kind, Math.floor(items.length / 80));
    setItems((current) => [...current, ...result.items]);
    setTotal(result.total);
    setSearching(false);
  };

  const toggleBookmark = useCallback(() => {
    if (!selected) return;
    setBookmarks((list) => list.some((item) => item.id === selected.id) ? list.filter((item) => item.id !== selected.id) : [selected, ...list]);
  }, [selected]);

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const typing = target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;
      if (event.key === "/" && !typing) { event.preventDefault(); searchRef.current?.focus(); return; }
      if (event.key === "Escape") {
        if (query) setQuery("");
        else if (mobileDetail) goBack();
        return;
      }
      if (typing || event.metaKey || event.ctrlKey || event.altKey || !selected) return;
      if (event.key.toLocaleLowerCase() === "r") setMode("production");
      if (event.key.toLocaleLowerCase() === "u") setMode("consumption");
      if (event.key.toLocaleLowerCase() === "f") toggleBookmark();
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [query, mobileDetail, goBack, selected, toggleBookmark]);

  const changeCatalogMode = (next: CatalogMode) => {
    setCatalogMode(next);
    setMobileDetail(false);
    setKind("all");
  };

  if (dataset.loading && !dataset.stats) {
    const stageText = { idle: "等待数据源", cache: "检查本地缓存", data: "下载配方数据 · 约 18 MB", atlas: "准备完整配方与图标 · 约 44 MB", parse: "建立物品与配方索引", ready: "准备完成", error: "载入失败" }[dataset.stage];
    return <main className="dataset-loading"><div className="loading-frame"><div className="brand-mark large"><Boxes size={30} /></div><span className="loading-kicker">GT NEW HORIZONS</span><h1>NEI<span>/LIVE</span></h1><p>{stageText}</p><div className="loading-track"><span /></div><small>首次载入后会保存在本机，可离线查询</small></div></main>;
  }

  if (dataset.error && !dataset.stats) {
    return <main className="dataset-loading"><div className="loading-frame error-frame"><Database size={32} /><h1>数据集载入失败</h1><p>{dataset.error}</p><button className="primary-button" onClick={dataset.reload}><RefreshCw size={16} />重新载入</button><button className="text-button" onClick={() => setDatasetOpen(true)}>管理数据源</button></div><DatasetDialog open={datasetOpen} onOpenChange={setDatasetOpen} manifest={activeManifest} source={dataset.source} cached={dataset.cached} onImport={dataset.importLocal} onCommunity={dataset.useCommunity} onRefresh={() => void manifestQuery.refetch()} checking={manifestQuery.isFetching} /></main>;
  }

  const navItems: { id: CatalogMode; label: string; icon: typeof Boxes }[] = [
    { id: "browse", label: "物品", icon: Boxes },
    { id: "bookmarks", label: "收藏", icon: Bookmark },
    { id: "recent", label: "最近", icon: History },
  ];

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => changeCatalogMode("browse")} aria-label="返回物品索引"><span className="brand-mark"><Boxes size={20} /></span><span className="brand-word">NEI<span>/LIVE</span></span><span className="brand-sub">GTNH</span></button>
        <div className="global-search"><Search size={18} /><input ref={searchRef} value={query} onChange={(event) => { setQuery(event.target.value); setMobileDetail(false); }} placeholder="搜索物品、流体或 @模组…" aria-label="搜索物品和流体" />{query ? <button onClick={() => setQuery("")} aria-label="清空搜索"><X size={16} /></button> : <kbd>/</kbd>}</div>
        <div className="topbar-actions">
          <button className="dataset-pill" onClick={() => setDatasetOpen(true)}><span className={`status-light ${dataset.source === "local" || activeManifest?.reachable ? "online" : "offline"}`} /><span>{dataset.source === "local" ? "本地导出" : `GTNH ${activeManifest?.packVersion ?? "2.9"}`}</span><Settings2 size={15} /></button>
          <a className="icon-button desktop-action" href="https://github.com/Ti726/gtnh-nei-live" target="_blank" rel="noreferrer" aria-label="打开 GitHub 仓库"><Github size={19} /></a>
          <button className="icon-button" onClick={() => setHelpOpen(true)} aria-label="使用帮助"><CircleHelp size={19} /></button>
        </div>
      </header>
      <div className="workspace">
        <nav className="side-rail" aria-label="主导航">
          <div className="rail-main">{navItems.map(({ id, label, icon: Icon }) => <button key={id} className={catalogMode === id ? "active" : ""} onClick={() => changeCatalogMode(id)}><Icon size={20} /><span>{label}</span>{id === "bookmarks" && bookmarks.length > 0 && <b>{bookmarks.length}</b>}</button>)}</div>
          <button className={datasetOpen ? "active" : ""} onClick={() => setDatasetOpen(true)}><Database size={20} /><span>数据</span></button>
        </nav>
        <div className={`catalog-wrap ${mobileDetail ? "mobile-hidden" : ""}`}><CatalogPanel mode={catalogMode} items={displayedItems} total={catalogMode === "browse" ? total : displayedItems.length} selectedId={selected?.id} atlasUrl={dataset.atlasUrl} kind={kind} loading={searching} onKindChange={setKind} onSelect={(item) => selectItem(item)} onLoadMore={() => void loadMore()} hasMore={catalogMode === "browse" && items.length < total} /></div>
        <main className={`detail-wrap ${!mobileDetail ? "mobile-hidden" : ""}`}><DetailPanel key={`${selected?.id ?? "none"}:${mode}`} selected={selected} detail={detail} loading={detailLoading} mode={mode} atlasUrl={dataset.atlasUrl} bookmarked={selected ? bookmarks.some((item) => item.id === selected.id) : false} canGoBack={navStack.length > 0 || mobileDetail} onBack={goBack} onModeChange={setMode} onBookmark={toggleBookmark} onSelect={(item) => selectItem(item)} onShare={() => copyText(`${window.location.origin}${window.location.pathname}#item=${encodeURIComponent(selected?.id ?? "")}`)} /></main>
      </div>
      <footer className="statusbar"><div><span className={`status-light ${dataset.source === "local" || activeManifest?.reachable ? "online" : "offline"}`} />{dataset.source === "local" ? "本地数据" : activeManifest?.reachable ? "公共镜像已连接" : "离线／缓存模式"}<span>·</span>{dataset.stats ? `${(dataset.stats.items + dataset.stats.fluids).toLocaleString("zh-CN")} 物品与流体` : ""}<span>·</span>{dataset.stats?.recipes.toLocaleString("zh-CN")} 配方</div><span className="status-right">{dataset.cached ? "已缓存" : "在线"}<span>·</span>每分钟检查更新</span></footer>
      <nav className="mobile-nav" aria-label="移动端导航">{navItems.map(({ id, label, icon: Icon }) => <button key={id} className={catalogMode === id && !mobileDetail ? "active" : ""} onClick={() => changeCatalogMode(id)}><Icon size={20} /><span>{label}</span></button>)}<button onClick={() => setDatasetOpen(true)}><Database size={20} /><span>数据</span></button></nav>
      <DatasetDialog open={datasetOpen} onOpenChange={setDatasetOpen} manifest={activeManifest} source={dataset.source} cached={dataset.cached} onImport={dataset.importLocal} onCommunity={dataset.useCommunity} onRefresh={() => void manifestQuery.refetch()} checking={manifestQuery.isFetching} />
      <HelpDialog open={helpOpen} onOpenChange={setHelpOpen} />
    </div>
  );
}
