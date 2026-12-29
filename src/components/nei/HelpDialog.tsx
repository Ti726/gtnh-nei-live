import { BookOpen, Command, ExternalLink, Github, Keyboard, ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function HelpDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="help-dialog"><DialogHeader><DialogTitle className="dialog-title"><BookOpen size={20} />使用与数据说明</DialogTitle><DialogDescription>像 NEI 一样追踪配方，也为键盘与触屏做了适配。</DialogDescription></DialogHeader>
    <section className="help-section"><h3><Keyboard size={17} />快捷键</h3><div className="shortcut-grid"><span><kbd>/</kbd>聚焦搜索</span><span><kbd>R</kbd>查看配方</span><span><kbd>U</kbd>查看用途</span><span><kbd>F</kbd>收藏物品</span><span><kbd>Esc</kbd>清除／返回</span><span><kbd>@mod</kbd>模组筛选</span></div></section>
    <section className="help-section"><h3><Command size={17} />当前边界</h3><p>物品与配方来自社区 NESQL 导出，并非 GTNH 官方实时服务。公共镜像每分钟检查版本；自己的导出需要手动重新导入。收藏、历史和缓存只保存在当前浏览器。</p></section>
    <section className="help-section"><h3><ShieldCheck size={17} />许可与署名</h3><p>二进制读取逻辑基于 ShadowTheAge/gtnh（MIT），已保留许可证。Minecraft、GTNH 与各模组的名称和图标权利归各自作者。本项目是非官方社区工具。</p></section>
    <div className="help-links"><a href="https://wiki.gtnewhorizons.com/wiki/Not_Enough_Items" target="_blank" rel="noreferrer">官方 NEI Wiki<ExternalLink size={14} /></a><a href="https://github.com/Ti726/gtnh-nei-live" target="_blank" rel="noreferrer"><Github size={14} />项目仓库</a><a href="https://github.com/ShadowTheAge/gtnh" target="_blank" rel="noreferrer">上游数据项目<ExternalLink size={14} /></a></div>
  </DialogContent></Dialog>;
}
