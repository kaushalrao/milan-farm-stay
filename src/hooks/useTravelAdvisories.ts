"use client";

import { useCallback, useEffect, useState } from "react";
import { ADVISORY_CONFIG } from "@/config/site";
import type { AdvisoryFeedStatus, AdvisoryResponse, TravelAdvisory } from "@/types/advisory";
import {
  isAdvisoryCacheFresh,
  isAdvisoryCacheStale,
  readCachedAdvisories,
  writeCachedAdvisories,
} from "@/utils/advisories";

export interface UseTravelAdvisoriesResult {
  status: AdvisoryFeedStatus;
  advisories: TravelAdvisory[];
  fetchedAt: string | null;
  isStale: boolean;
  isLoading: boolean;
  hasMounted: boolean;
  refresh: () => void;
}

let inFlightPromise: Promise<AdvisoryResponse> | null = null;
let memoryCache: AdvisoryResponse | null = null;

async function fetchTravelAdvisoriesShared(bypassCache = false): Promise<AdvisoryResponse> {
  if (inFlightPromise && !bypassCache) {
    return inFlightPromise;
  }

  inFlightPromise = (async () => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      ADVISORY_CONFIG.requestTimeoutMs + 1500
    );

    try {
      const response = await fetch("/api/travel-advisories", {
        signal: controller.signal,
        cache: bypassCache ? "no-store" : "default",
        headers: { Accept: "application/json" },
      });

      const data = (await response.json()) as AdvisoryResponse;
      if (!response.ok || data.status === "unavailable") {
        throw new Error(`Advisory feed unavailable (${response.status})`);
      }

      memoryCache = data;
      writeCachedAdvisories(data);
      return data;
    } finally {
      window.clearTimeout(timeoutId);
      inFlightPromise = null;
    }
  })();

  return inFlightPromise;
}

export function useTravelAdvisories(): UseTravelAdvisoriesResult {
  const [hasMounted, setHasMounted] = useState(false);
  const [status, setStatus] = useState<AdvisoryFeedStatus>("unavailable");
  const [advisories, setAdvisories] = useState<TravelAdvisory[]>([]);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [isStale, setIsStale] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadAdvisories = useCallback(async (forceNetwork = false) => {
    const cached = memoryCache ?? readCachedAdvisories();
    const hasUsableCache = Boolean(cached && !isAdvisoryCacheStale(cached.fetchedAt));

    if (cached && hasUsableCache) {
      // Never falsely show "clear" if offline; only preserve cached alerts while offline
      const isOnline = typeof navigator === "undefined" ? true : navigator.onLine;
      if (isOnline || cached.advisories.length > 0) {
        setStatus(cached.status);
        setAdvisories(cached.advisories);
        setFetchedAt(cached.fetchedAt);
        setIsStale(!isAdvisoryCacheFresh(cached.fetchedAt));
      }
    }

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      if (!hasUsableCache || (cached && cached.advisories.length === 0)) {
        setStatus("unavailable");
        setAdvisories([]);
        setFetchedAt(cached?.fetchedAt ?? null);
        setIsStale(true);
      }
      setIsLoading(false);
      return;
    }

    if (!forceNetwork && cached && isAdvisoryCacheFresh(cached.fetchedAt)) {
      setStatus(cached.status);
      setAdvisories(cached.advisories);
      setFetchedAt(cached.fetchedAt);
      setIsStale(false);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const minFeedbackDelay = forceNetwork
      ? new Promise((resolve) => window.setTimeout(resolve, 450))
      : Promise.resolve();
    try {
      const [fresh] = await Promise.all([
        fetchTravelAdvisoriesShared(forceNetwork),
        minFeedbackDelay,
      ]);
      setStatus(fresh.status);
      setAdvisories(fresh.advisories);
      setFetchedAt(fresh.fetchedAt);
      setIsStale(false);
    } catch {
      await minFeedbackDelay;
      if (cached && hasUsableCache && cached.advisories.length > 0) {
        setStatus("alerts");
        setAdvisories(cached.advisories);
        setFetchedAt(cached.fetchedAt);
        setIsStale(true);
      } else {
        setStatus("unavailable");
        setAdvisories([]);
        setFetchedAt(cached?.fetchedAt ?? null);
        setIsStale(true);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const mountTimer = window.setTimeout(() => {
      setHasMounted(true);
      void loadAdvisories(false);
    }, 0);
    return () => window.clearTimeout(mountTimer);
  }, [loadAdvisories]);

  const refresh = useCallback(() => {
    void loadAdvisories(true);
  }, [loadAdvisories]);

  return {
    status,
    advisories,
    fetchedAt,
    isStale,
    isLoading,
    hasMounted,
    refresh,
  };
}
