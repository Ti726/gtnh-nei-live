import { build } from "esbuild";
import path from "node:path";

await build({
  entryPoints: ["api/boot.ts"],
  platform: "node",
  bundle: true,
  format: "esm",
  outdir: "dist",
  nodePaths: [path.resolve("node_modules")],
  banner: {
    js: "import { createRequire } from 'module';const require = createRequire(import.meta.url);",
  },
});
