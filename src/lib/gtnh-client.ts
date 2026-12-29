import type { DatasetStats, DetailResult, GoodsSummary, SearchResult } from "@/types/gtnh";

type Pending = { resolve: (value: unknown) => void; reject: (error: Error) => void };

export class GtnhClient {
  private worker: Worker | null = null;
  private sequence = 0;
  private pending = new Map<number, Pending>();

  private call<T>(type: string, payload: unknown, transfer: Transferable[] = []): Promise<T> {
    if (!this.worker) return Promise.reject(new Error("数据线程尚未启动"));
    const requestId = ++this.sequence;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(requestId, { resolve: resolve as (value: unknown) => void, reject });
      this.worker!.postMessage({ requestId, type, payload }, transfer);
    });
  }

  async initialize(data: ArrayBuffer): Promise<DatasetStats> {
    this.worker?.terminate();
    this.pending.forEach(({ reject }) => reject(new Error("数据集已切换")));
    this.pending.clear();
    this.worker = new Worker(new URL("../workers/gtnh.worker.ts", import.meta.url), { type: "module" });
    this.worker.onmessage = (event) => {
      const { requestId, type, payload, error } = event.data;
      const pending = this.pending.get(requestId);
      if (!pending) return;
      this.pending.delete(requestId);
      if (type === "error") pending.reject(new Error(error));
      else pending.resolve(payload);
    };
    this.worker.onerror = (event) => {
      const error = new Error(event.message || "数据解析线程异常");
      this.pending.forEach(({ reject }) => reject(error));
      this.pending.clear();
    };
    return this.call<DatasetStats>("init", { data }, [data]);
  }

  search(query: string, kind = "all", page = 0) {
    return this.call<SearchResult>("search", { query, kind, page });
  }

  detail(id: string, mode: "production" | "consumption"): Promise<DetailResult | null> {
    return this.call<DetailResult | null>("detail", { id, mode });
  }

  exact(query: string) {
    return this.call<GoodsSummary[]>("exact", { query });
  }

  destroy() {
    this.worker?.terminate();
    this.worker = null;
    this.pending.clear();
  }
}
