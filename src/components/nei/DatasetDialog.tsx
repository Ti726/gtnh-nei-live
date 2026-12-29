import { useState } from "react";
import { Database, FileUp, RotateCcw, Check, ExternalLink, HardDrive } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { DatasetManifest } from "@contracts/types";
import type { SourceMode } from "@/hooks/use-gtnh-dataset";

export function DatasetDialog({ open, onOpenChange, manifest, source, cached, onImport, onCommunity, onRefresh, checking }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  manifest: DatasetManifest | null;
  source: SourceMode;
  cached: boolean;
  onImport: (data: File, atlas: File | null) => Promise<void>;
  onCommunity: () => void;
  onRefresh: () => void;
  checking: boolean;
}) {
  const [dataFile, setDataFile] = useState<File | null>(null);
  const [atlasFile, setAtlasFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const importFiles = async () => {
    if (!dataFile) return;
    setBusy(true);
    setMessage(null);
    try {
      await onImport(dataFile, atlasFile);
      setMessage("本地导出已载入，配方索引已更新。");
      setDataFile(null);
      setAtlasFile(null);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    } finally { setBusy(false); }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="dataset-dialog">
        <DialogHeader>
          <DialogTitle className="dialog-title"><Database size={20} />数据集与同步</DialogTitle>
          <DialogDescription>公共镜像自动检查更新；自己的导出仅保存在当前浏览器。</DialogDescription>
        </DialogHeader>
        <section className="source-section">
          <div className="section-label">当前数据源</div>
          <div className="source-row">
            <span className={`status-light ${source === "local" || manifest?.reachable ? "online" : "offline"}`} />
            <div><strong>{source === "local" ? "我的 NEI 导出" : manifest?.name ?? "GTNH 社区完整导出"}</strong><p>{source === "local" ? "本地文件 · 手动更新" : `GTNH ${manifest?.packVersion ?? "2.9"} · ${manifest?.sourceLabel ?? "NESQL"}`}</p></div>
            {source === "local" ? <button className="text-button" onClick={onCommunity}>切回公共数据</button> : <span className="source-badge">公共</span>}
          </div>
          <div className="cache-note"><HardDrive size={15} />{cached ? "完整数据与图标已缓存，可离线查询" : "在线数据源；完成下载后会自动缓存"}</div>
          {source === "community" && <button className="secondary-button full-button" onClick={onRefresh} disabled={checking}><RotateCcw size={16} className={checking ? "spin" : ""} />{checking ? "正在检查上游版本" : "立即检查数据更新"}</button>}
        </section>
        <section className="source-section import-section">
          <div className="section-label">导入自己的 NESQL 导出</div>
          <p className="section-help">选择处理后的 <code>data.bin</code> 与 <code>atlas.webp</code>。图标图集可留空，此时使用文字图标。</p>
          <label className="file-picker"><FileUp size={18} /><span>{dataFile ? dataFile.name : "选择 data.bin（必需）"}</span><input type="file" accept=".bin,application/octet-stream" onChange={(e) => setDataFile(e.target.files?.[0] ?? null)} /></label>
          <label className="file-picker"><FileUp size={18} /><span>{atlasFile ? atlasFile.name : "选择 atlas.webp（可选）"}</span><input type="file" accept=".webp,image/webp" onChange={(e) => setAtlasFile(e.target.files?.[0] ?? null)} /></label>
          <button className="primary-button full-button" disabled={!dataFile || busy} onClick={importFiles}>{busy ? "正在写入本地数据…" : "导入并切换数据源"}</button>
          {message && <p className="import-message" role="status">{message}</p>}
        </section>
        <footer className="dataset-footer">
          <span><Check size={14} />不会上传你的存档或导出文件</span>
          <a href="https://wiki.gtnewhorizons.com/wiki/Not_Enough_Items" target="_blank" rel="noreferrer">GTNH 官方 NEI 指南<ExternalLink size={13} /></a>
        </footer>
      </DialogContent>
    </Dialog>
  );
}
