import type { CSSProperties } from "react";
import { Boxes, Droplets, Layers3 } from "lucide-react";
import type { GoodsSummary } from "@/types/gtnh";
import { cn } from "@/lib/utils";

export function ItemIcon({ item, atlasUrl, size = 40, className }: {
  item: GoodsSummary | null | undefined;
  atlasUrl: string | null;
  size?: number;
  className?: string;
}) {
  const valid = item && atlasUrl && item.iconId >= 0;
  const style: CSSProperties = valid ? {
    width: size,
    height: size,
    minWidth: size,
    backgroundImage: `url("${atlasUrl}")`,
    backgroundPosition: `${-(item.iconId % 256) * size}px ${-Math.floor(item.iconId / 256) * size}px`,
    backgroundSize: `${256 * size}px auto`,
    imageRendering: "pixelated",
  } : { width: size, height: size, minWidth: size };
  return (
    <span
      className={cn("item-icon", !valid && "item-icon-fallback", className)}
      style={style}
      role={!valid ? "img" : undefined}
      aria-label={!valid ? item?.name : undefined}
    >
      {!valid && (item?.kind === "fluid" ? <Droplets size={size * 0.5} /> : item?.kind === "oredict" ? <Layers3 size={size * 0.5} /> : <Boxes size={size * 0.5} />)}
    </span>
  );
}
