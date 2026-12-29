export * from "./errors";

export type DatasetManifest = {
  id: string;
  name: string;
  packVersion: string;
  dataUrl: string;
  atlasUrl: string;
  projectUrl: string;
  sourceLabel: string;
  etag: string | null;
  lastModified: string | null;
  reachable: boolean;
  checkedAt: Date;
};

export const COMMUNITY_DATASET = {
  id: "shadowtheage-2.9",
  name: "GTNH 社区完整导出",
  packVersion: "2.9",
  dataUrl: "https://shadowtheage.github.io/gtnh/data/data.bin",
  atlasUrl: "https://shadowtheage.github.io/gtnh/data/atlas.webp",
  projectUrl: "https://github.com/ShadowTheAge/gtnh",
  sourceLabel: "ShadowTheAge / NESQL",
} as const;
