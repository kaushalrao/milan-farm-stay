import { defaultCache } from "@serwist/turbopack/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { ExpirationPlugin, NetworkFirst, Serwist } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: WorkerGlobalScope & typeof globalThis;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      matcher: ({ url }) => url.pathname === "/api/travel-advisories",
      handler: new NetworkFirst({
        cacheName: "travel-advisories-api",
        networkTimeoutSeconds: 3,
        plugins: [
          {
            fetchDidSucceed: async ({ response }) => {
              if (!response.ok) {
                throw new Error(`Travel advisories request failed with status ${response.status}`);
              }
              return response;
            },
          },
          new ExpirationPlugin({
            maxEntries: 4,
            maxAgeSeconds: 6 * 60 * 60, // 6 hours
          }),
        ],
      }),
    },
    ...defaultCache,
  ],
});

serwist.addEventListeners();

