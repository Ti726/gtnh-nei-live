import { createRouter, publicQuery } from "./middleware";
import { datasetRouter } from "./datasetRouter";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  dataset: datasetRouter,
});

export type AppRouter = typeof appRouter;
