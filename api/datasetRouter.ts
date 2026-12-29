import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { datasetSources } from "@db/schema";
import { COMMUNITY_DATASET } from "@contracts/types";
import { eq } from "drizzle-orm";

async function ensureDataset() {
  const db = getDb();
  const existing = await db.select().from(datasetSources).where(eq(datasetSources.id, COMMUNITY_DATASET.id)).limit(1);
  if (existing[0]) return existing[0];
  await db.insert(datasetSources).values({ ...COMMUNITY_DATASET, isDefault: true }).onDuplicateKeyUpdate({
    set: { name: COMMUNITY_DATASET.name, packVersion: COMMUNITY_DATASET.packVersion },
  });
  const rows = await db.select().from(datasetSources).where(eq(datasetSources.id, COMMUNITY_DATASET.id)).limit(1);
  return rows[0];
}

export const datasetRouter = createRouter({
  manifest: publicQuery.query(async () => {
    const row = await ensureDataset();
    let reachable = false;
    let etag = row.etag;
    let lastModified = row.lastModified;
    try {
      const response = await fetch(COMMUNITY_DATASET.dataUrl, {
        method: "HEAD",
        signal: AbortSignal.timeout(10000),
      });
      reachable = response.ok;
      if (response.ok) {
        etag = response.headers.get("etag") ?? etag;
        lastModified = response.headers.get("last-modified") ?? lastModified;
        await getDb().update(datasetSources).set({ etag, lastModified, lastCheckedAt: new Date() })
          .where(eq(datasetSources.id, COMMUNITY_DATASET.id));
      }
    } catch {
      // Cached browser data remains usable when the upstream mirror is offline.
    }
    return {
      ...COMMUNITY_DATASET,
      etag,
      lastModified,
      reachable,
      checkedAt: new Date(),
    };
  }),
});
