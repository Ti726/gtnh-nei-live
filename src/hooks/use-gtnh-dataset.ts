import { useCallback, useEffect, useRef, useState } from "react";
import type { DatasetManifest } from "@contracts/types";
import { GtnhClient } from "@/lib/gtnh-client";
import { readCommunityCache, readLocalDataset, writeCommunityCache, writeLocalDataset } from "@/lib/dataset-cache";
import type { DatasetStats } from "@/types/gtnh";

export type SourceMode = "community" | "local";
export type LoadStage = "idle" | "cache" | "data" | "atlas" | "parse" | "ready" | "error";

async function fetchBuffer(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`下载失败（HTTP ${response.status}）`);
  return response.arrayBuffer();
}

export function useGtnhDataset(manifest: DatasetManifest | null) {
  const [client] = useState(() => new GtnhClient());
  const objectUrlRef = useRef<string | null>(null);
  const generationRef = useRef(0);
  const [source, setSource] = useState<SourceMode>(() => localStorage.getItem("gtnh-nei-source") === "local" ? "local" : "community");
  const [stage, setStage] = useState<LoadStage>("idle");
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<DatasetStats | null>(null);
  const [atlasUrl, setAtlasUrl] = useState<string | null>(null);
  const [cached, setCached] = useState(false);
  const [revision, setRevision] = useState(0);
  const manifestRef = useRef(manifest);
  const manifestSignature = manifest ? `${manifest.id}:${manifest.etag}:${manifest.reachable}` : "pending";
  useEffect(() => { manifestRef.current = manifest; }, [manifest]);

  const load = useCallback(async () => {
    const generation = ++generationRef.current;
    const currentManifest = manifestRef.current;
    setError(null);
    setStats(null);
    setStage("cache");
    setCached(false);
    try {
      let data: ArrayBuffer;
      let atlas: ArrayBuffer | null;
      if (source === "local") {
        const local = await readLocalDataset();
        if (!local) {
          localStorage.setItem("gtnh-nei-source", "community");
          setSource("community");
          return;
        }
        data = local.data;
        atlas = local.atlas;
        setCached(true);
      } else {
        if (!currentManifest) return;
        const cache = await readCommunityCache();
        const canUseCache = cache && (!currentManifest.reachable || cache.etag === currentManifest.etag);
        if (canUseCache) {
          data = cache.data;
          atlas = cache.atlas;
          setCached(true);
        } else {
          setStage("data");
          const dataPromise = fetchBuffer(currentManifest.dataUrl);
          setStage("atlas");
          const atlasPromise = fetchBuffer(currentManifest.atlasUrl);
          [data, atlas] = await Promise.all([dataPromise, atlasPromise]);
          try {
            await writeCommunityCache({ etag: currentManifest.etag, data: data.slice(0), atlas: atlas.slice(0) });
          } catch {
            // Storage quotas/private browsing must not prevent online use.
          }
        }
      }
      if (generationRef.current !== generation) return;
      setStage("parse");
      const nextAtlasUrl = atlas
        ? URL.createObjectURL(new Blob([atlas], { type: "image/webp" }))
        : source === "community" ? currentManifest?.atlasUrl ?? null : null;
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = nextAtlasUrl?.startsWith("blob:") ? nextAtlasUrl : null;
      setAtlasUrl(nextAtlasUrl);
      const nextStats = await client.initialize(data);
      if (generationRef.current !== generation) return;
      setStats(nextStats);
      setStage("ready");
    } catch (caught) {
      if (generationRef.current !== generation) return;
      setError(caught instanceof Error ? caught.message : String(caught));
      setStage("error");
    }
  }, [client, source]);

  useEffect(() => {
    const handle = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(handle);
  }, [load, manifestSignature, revision]);
  useEffect(() => () => {
    generationRef.current++;
    client.destroy();
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
  }, [client]);

  const importLocal = useCallback(async (dataFile: File, atlasFile: File | null) => {
    const [data, atlas] = await Promise.all([dataFile.arrayBuffer(), atlasFile?.arrayBuffer() ?? Promise.resolve(null)]);
    await writeLocalDataset(data, atlas);
    localStorage.setItem("gtnh-nei-source", "local");
    setSource("local");
    setRevision((value) => value + 1);
  }, []);

  const useCommunity = useCallback(() => {
    localStorage.setItem("gtnh-nei-source", "community");
    setSource("community");
    setRevision((value) => value + 1);
  }, []);

  return {
    client,
    source,
    stage,
    error,
    stats,
    atlasUrl,
    cached,
    loading: stage !== "ready" && stage !== "error",
    importLocal,
    useCommunity,
    reload: () => setRevision((value) => value + 1),
  };
}
