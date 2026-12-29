export const VOLTAGE_TIERS = [
  "LV", "MV", "HV", "EV", "IV", "LuV", "ZPM", "UV", "UHV", "UEV", "UIV", "UMV", "UXV", "MAX",
];

export const RECIPE_IO = {
  itemInput: 0,
  oreDictInput: 1,
  fluidInput: 2,
  itemOutput: 3,
  fluidOutput: 4,
} as const;

export function formatAmount(value: number) {
  return new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 2 }).format(value);
}

export function formatEu(value: number) {
  const units = [[1e12, "T"], [1e9, "G"], [1e6, "M"], [1e3, "k"]] as const;
  for (const [divisor, suffix] of units) {
    if (Math.abs(value) >= divisor) return `${(value / divisor).toFixed(value / divisor >= 100 ? 0 : 1)}${suffix}`;
  }
  return formatAmount(value);
}

export function formatDuration(ticks: number) {
  const seconds = ticks / 20;
  if (seconds >= 60) return `${Math.floor(seconds / 60)}m ${(seconds % 60).toFixed(1)}s`;
  return `${seconds.toFixed(seconds < 1 ? 2 : 1)}s`;
}

export const COMMON_NAME_ZH: Record<string, string> = {
  "Steel Ingot": "钢锭",
  "Wrought Iron Ingot": "锻铁锭",
  "Electric Blast Furnace": "电力高炉",
  "Cupronickel Coil Block": "白铜线圈方块",
  "LV Machine Hull": "LV 机器外壳",
  "Tin Cable": "锡线缆",
  "Molten Polyethylene": "熔融聚乙烯",
  "Polyethylene Bar": "聚乙烯棒",
};

export const METADATA_ZH: Record<string, string> = {
  coil_heat: "线圈温度",
  cleanroom: "需要洁净室",
  low_gravity: "需要低重力",
  amperage: "电流",
  fuel_value: "燃料热值",
  fuel_type: "燃料类型",
  special_value: "特殊值",
};

export function metadataLabel(key: string, value: number) {
  if (key === "cleanroom" && value === 1) return "需要洁净室";
  if (key === "low_gravity" && value === 1) return "需要低重力";
  if (key === "coil_heat") return `线圈温度 ${formatAmount(value)} K`;
  return `${METADATA_ZH[key] ?? key} ${formatAmount(value)}`;
}
