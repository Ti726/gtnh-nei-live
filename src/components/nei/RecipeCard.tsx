import { ArrowRight, Zap, Clock3, CircuitBoard } from "lucide-react";
import type { RecipeDetail, RecipeStack } from "@/types/gtnh";
import { RECIPE_IO, VOLTAGE_TIERS, formatAmount, formatDuration, formatEu, metadataLabel } from "@/lib/format";
import { ItemIcon } from "./ItemIcon";
import type { GoodsSummary } from "@/types/gtnh";

function Stack({ stack, atlasUrl, onSelect }: { stack: RecipeStack; atlasUrl: string | null; onSelect: (item: GoodsSummary) => void }) {
  const isFluid = stack.ioType === RECIPE_IO.fluidInput || stack.ioType === RECIPE_IO.fluidOutput;
  const notConsumed = (stack.ioType === RECIPE_IO.itemInput || stack.ioType === RECIPE_IO.oreDictInput) && stack.amount === 0;
  return (
    <button type="button" className="stack-tile" onClick={() => onSelect(stack.goods)} title={`${stack.goods.name}\n${stack.goods.mod}${notConsumed ? "\n该物品在配方中不消耗" : ""}`}>
      <span className="stack-icon-wrap">
        <ItemIcon item={stack.goods} atlasUrl={atlasUrl} size={40} />
        {stack.probability < 1 && <span className="probability">{Math.round(stack.probability * 100)}%</span>}
      </span>
      <span className="stack-name">{stack.goods.name}</span>
      <span className={`stack-amount ${notConsumed ? "not-consumed" : ""}`}>{notConsumed ? "不消耗" : `${formatAmount(stack.amount)}${isFluid ? " L" : " ×"}`}</span>
      {stack.ioType === RECIPE_IO.oreDictInput && <span className="oredict-label">矿物词典</span>}
    </button>
  );
}

export function RecipeCard({ recipe, atlasUrl, onSelect, index }: {
  recipe: RecipeDetail;
  atlasUrl: string | null;
  onSelect: (item: GoodsSummary) => void;
  index: number;
}) {
  const inputs = recipe.items.filter((item) => item.ioType <= RECIPE_IO.fluidInput);
  const outputs = recipe.items.filter((item) => item.ioType >= RECIPE_IO.itemOutput);
  const totalEu = recipe.eut * Math.max(recipe.amperage, 1) * recipe.durationTicks;
  return (
    <article className="recipe-card">
      <header className="recipe-heading">
        <div className="recipe-machine">
          <ItemIcon item={recipe.crafters[0]} atlasUrl={atlasUrl} size={32} />
          <div>
            <h3>{recipe.typeName}</h3>
            <span>{recipe.category || "GregTech"}</span>
          </div>
        </div>
        <span className="recipe-index">#{String(index + 1).padStart(2, "0")}</span>
      </header>
      <div className="recipe-metrics">
        {recipe.eut > 0 && <span><Zap size={14} />{formatAmount(recipe.eut)} EU/t</span>}
        {recipe.voltageTier >= 0 && <span><CircuitBoard size={14} />{VOLTAGE_TIERS[recipe.voltageTier] ?? `T${recipe.voltageTier}`}{recipe.amperage > 1 ? ` · ${recipe.amperage}A` : ""}</span>}
        {recipe.durationTicks > 0 && <span><Clock3 size={14} />{formatDuration(recipe.durationTicks)} · {formatAmount(recipe.durationTicks)}t</span>}
        {totalEu > 0 && <span className="metric-total">总计 {formatEu(totalEu)} EU</span>}
      </div>
      <div className="recipe-flow">
        <div className="recipe-io">
          <span className="io-label">输入 / INPUT</span>
          <div className="stack-grid">{inputs.map((stack, i) => <Stack key={`${stack.goods.id}-${stack.slot}-${i}`} stack={stack} atlasUrl={atlasUrl} onSelect={onSelect} />)}</div>
        </div>
        <div className="flow-arrow" aria-hidden="true"><ArrowRight size={22} /><span>{recipe.durationTicks ? formatDuration(recipe.durationTicks) : "制作"}</span></div>
        <div className="recipe-io recipe-output">
          <span className="io-label">输出 / OUTPUT</span>
          <div className="stack-grid">{outputs.map((stack, i) => <Stack key={`${stack.goods.id}-${stack.slot}-${i}`} stack={stack} atlasUrl={atlasUrl} onSelect={onSelect} />)}</div>
        </div>
      </div>
      {recipe.metadata.length > 0 && <footer className="recipe-metadata">{recipe.metadata.map((entry) => <span key={entry.key}>{metadataLabel(entry.key, entry.value)}</span>)}</footer>}
    </article>
  );
}
