import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, before, beforeEach, describe, it } from "node:test";
import { pathToFileURL } from "node:url";
import * as esbuild from "esbuild";

const ROOT_DIR = path.resolve(import.meta.dirname, "..");
const LOCALES = ["en", "hi", "kn", "ml", "ta", "te"];

const EXPECTED_BIODIVERSITY_KEYS = [
  "backToHome",
  "radiusBadge",
  "pageTitle",
  "pageSubtitle",
  "poweredBy",
  "cachedNotice",
  "refreshLabel",
  "refreshFailedNotice",
  "filterAll",
  "filterBirds",
  "filterInsects",
  "filterFlora",
  "filterWildlife",
  "groupBirds",
  "groupInsects",
  "groupFlora",
  "groupWildlife",
  "observedOn",
  "viewOnINaturalist",
  "loadingLabel",
  "offlineTitle",
  "offlineDesc",
  "emptyTitle",
  "emptyDesc",
  "errorTitle",
  "errorDesc",
  "retryButton",
  "noCategoryResults",
  "showAllButton",
  "speciesCount",
  "clearSearch",
  "closeModal",
  "noSearchResults",
  "photoCredit",
  "searchPlaceholder",
];

const EXPECTED_PAGE_NATURE_KEYS = [
  "natureSectionTitle",
  "natureCardTitle",
  "natureCardSubtitle",
  "natureCardLocations",
  "natureCardCta",
];

const EXPECTED_FOOTER_NATURE_KEYS = ["nature"];
const EXPECTED_PAGESHARE_NATURE_KEYS = ["pageNature", "natureShareText"];

function createMockLocalStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
    _dump() {
      return store;
    },
  };
}

function makeRawObservation(overrides = {}) {
  return {
    id: 1001,
    observed_on: "2026-12-01",
    place_guess: "Mudigere, Karnataka, India",
    uri: "https://www.inaturalist.org/observations/1001",
    taxon: {
      id: 2001,
      name: "Pycnonotus jocosus",
      preferred_common_name: "Red-whiskered Bulbul",
      iconic_taxon_name: "Aves",
      default_photo: {
        url: "https://inaturalist-open-data.s3.amazonaws.com/photos/2001/square.jpg",
        medium_url: "https://inaturalist-open-data.s3.amazonaws.com/photos/2001/medium.jpg",
      },
    },
    photos: [
      {
        url: "https://inaturalist-open-data.s3.amazonaws.com/photos/9001/square.jpg",
        attribution: "(c) Naturalist, some rights reserved (CC BY)",
      },
    ],
    ...overrides,
  };
}

function extractPlaceholders(value) {
  const matches = value.match(/\{[a-zA-Z0-9_]+\}/g);
  return matches ? [...new Set(matches)].sort() : [];
}

let tempDir;
let siteConfig;
let inaturalist;
let mockStorage;
let originalWindowDescriptor;
let originalNavigatorDescriptor;

function setOnlineStatus(onLine) {
  Object.defineProperty(globalThis, "navigator", {
    value: { onLine },
    configurable: true,
    writable: true,
  });
}

before(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "mfs-inaturalist-test-"));
  const outFile = path.join(tempDir, "bundle.mjs");

  await esbuild.build({
    stdin: {
      contents: `
        export * as siteConfig from "./src/config/site.ts";
        export * as inaturalist from "./src/utils/inaturalist.ts";
      `,
      resolveDir: ROOT_DIR,
      loader: "ts",
    },
    bundle: true,
    format: "esm",
    platform: "node",
    target: "node20",
    tsconfig: path.join(ROOT_DIR, "tsconfig.json"),
    outfile: outFile,
  });

  const bundled = await import(pathToFileURL(outFile).href);
  siteConfig = bundled.siteConfig;
  inaturalist = bundled.inaturalist;

  originalWindowDescriptor = Object.getOwnPropertyDescriptor(globalThis, "window");
  originalNavigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  mockStorage = createMockLocalStorage();

  Object.defineProperty(globalThis, "window", {
    value: { localStorage: mockStorage },
    configurable: true,
    writable: true,
  });
  setOnlineStatus(true);
});

after(async () => {
  if (originalWindowDescriptor) {
    Object.defineProperty(globalThis, "window", originalWindowDescriptor);
  } else {
    delete globalThis.window;
  }
  if (originalNavigatorDescriptor) {
    Object.defineProperty(globalThis, "navigator", originalNavigatorDescriptor);
  } else {
    delete globalThis.navigator;
  }
  if (tempDir) {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});

beforeEach(() => {
  mockStorage.clear();
  setOnlineStatus(true);
  inaturalist.clearBiodiversityMemoryCache();
});

describe("src/config/site.ts invariants", () => {
  it("registers Biodiversity in SUB_ROUTE_MESSAGE_NAMESPACES and biodiversityCache in STORAGE_KEYS", () => {
    assert.ok(
      siteConfig.SUB_ROUTE_MESSAGE_NAMESPACES.includes("Biodiversity"),
      'Expected "Biodiversity" in SUB_ROUTE_MESSAGE_NAMESPACES'
    );
    assert.equal(typeof siteConfig.STORAGE_KEYS.biodiversityCache, "string");
    assert.ok(siteConfig.STORAGE_KEYS.biodiversityCache.length > 0);
    assert.equal(
      siteConfig.INATURALIST_CONFIG.observationsApiUrl,
      "https://api.inaturalist.org/v1/observations"
    );
    assert.equal(siteConfig.INATURALIST_CONFIG.radiusKm, 15);
    assert.equal(siteConfig.INATURALIST_CONFIG.perPage, 24);
    assert.equal(siteConfig.INATURALIST_CONFIG.cacheTtlMs, 24 * 60 * 60 * 1000);
  });
});

describe("buildINaturalistObservationsUrl", () => {
  it("constructs the observations API URL with stay coordinates and 15 km research-grade params", () => {
    const url = new URL(inaturalist.buildINaturalistObservationsUrl());
    assert.equal(url.origin + url.pathname, "https://api.inaturalist.org/v1/observations");
    assert.equal(url.searchParams.get("lat"), String(siteConfig.MAP_CONFIG.stayCoords[0]));
    assert.equal(url.searchParams.get("lng"), String(siteConfig.MAP_CONFIG.stayCoords[1]));
    assert.equal(url.searchParams.get("radius"), "15");
    assert.equal(url.searchParams.get("quality_grade"), "research");
    assert.equal(url.searchParams.get("photos"), "true");
    assert.equal(url.searchParams.get("per_page"), "24");
    assert.equal(url.searchParams.get("order_by"), "observed_on");
  });

  it("constructs a dedicated 25 km Western Ghats Birds URL when iconicTaxa=Aves", () => {
    const rawUrl = inaturalist.buildINaturalistObservationsUrl("Aves");
    const url = new URL(rawUrl);
    assert.equal(url.searchParams.get("iconic_taxa"), "Aves");
    assert.equal(url.searchParams.get("radius"), String(siteConfig.INATURALIST_CONFIG.birdsRadiusKm));
  });
});

describe("upgradeINaturalistPhotoUrl", () => {
  it("normalizes http to https and upgrades square thumbnails while preserving extension, query, and fragment", () => {
    const cases = [
      [
        "https://inaturalist-open-data.s3.amazonaws.com/photos/123/square.jpg",
        "https://inaturalist-open-data.s3.amazonaws.com/photos/123/medium.jpg",
      ],
      [
        "http://static.inaturalist.org/photos/456/square.png?v=2",
        "https://static.inaturalist.org/photos/456/medium.png?v=2",
      ],
      [
        "http://static.inaturalist.org/photos/789_square.jpeg#hero",
        "https://static.inaturalist.org/photos/789_medium.jpeg#hero",
      ],
      [
        "http://static.inaturalist.org/photos/111/large.jpg",
        "https://static.inaturalist.org/photos/111/large.jpg",
      ],
      [
        "https://inaturalist-open-data.s3.amazonaws.com/photos/222/medium.jpg",
        "https://inaturalist-open-data.s3.amazonaws.com/photos/222/medium.jpg",
      ],
    ];

    for (const [input, expected] of cases) {
      assert.equal(inaturalist.upgradeINaturalistPhotoUrl(input), expected);
    }
  });

  it("rejects empty, nullish, and non-HTTP URLs", () => {
    for (const invalid of [null, undefined, "", "   ", "ftp://example.com/square.jpg", "/local.jpg", "data:image/png;base64,abc"]) {
      assert.equal(inaturalist.upgradeINaturalistPhotoUrl(invalid), null);
    }
  });
});

describe("mapIconicTaxonToGroup", () => {
  it("maps iconic taxon names to the four BiodiversityGroup categories", () => {
    const cases = [
      ["Aves", "Birds"],
      ["Insecta", "Insects"],
      ["Arachnida", "Insects"],
      ["Plantae", "Flora"],
      ["Fungi", "Flora"],
      ["Mammalia", "Wildlife"],
      ["Reptilia", "Wildlife"],
      ["Amphibia", "Wildlife"],
      ["Actinopterygii", "Wildlife"],
      ["Mollusca", "Wildlife"],
      ["Animalia", "Wildlife"],
      ["UnknownTaxon", "Wildlife"],
      [null, "Wildlife"],
      [undefined, "Wildlife"],
    ];

    for (const [iconic, expected] of cases) {
      assert.equal(inaturalist.mapIconicTaxonToGroup(iconic), expected);
    }
  });
});

describe("normalizeINaturalistObservations", () => {
  it("deduplicates by taxon.id keeping the first observation and upgrades square photo URLs", () => {
    const first = makeRawObservation({
      id: 101,
      observed_on: "2026-12-10",
      taxon: {
        id: 500,
        name: "Troides minos",
        preferred_common_name: "Southern Birdwing",
        iconic_taxon_name: "Insecta",
      },
      photos: [{ url: "http://static.inaturalist.org/photos/101/square.jpg", attribution: "Alice" }],
    });
    const duplicate = makeRawObservation({
      id: 102,
      observed_on: "2026-12-01",
      taxon: {
        id: 500,
        name: "Troides minos",
        preferred_common_name: "Southern Birdwing",
        iconic_taxon_name: "Insecta",
      },
      photos: [{ url: "https://static.inaturalist.org/photos/102/square.jpg" }],
    });
    const secondSpecies = makeRawObservation({
      id: 103,
      uri: "not-a-valid-url",
      taxon: {
        id: 501,
        name: "Coffea arabica",
        preferred_common_name: "",
        iconic_taxon_name: "Plantae",
      },
      photos: [{ url: "https://static.inaturalist.org/photos/103/square.png" }],
    });

    const normalized = inaturalist.normalizeINaturalistObservations([first, duplicate, secondSpecies]);
    assert.equal(normalized.length, 2);

    assert.equal(normalized[0].id, 101);
    assert.equal(normalized[0].taxonId, 500);
    assert.equal(normalized[0].commonName, "Southern Birdwing");
    assert.equal(normalized[0].scientificName, "Troides minos");
    assert.equal(normalized[0].taxonGroup, "Insects");
    assert.equal(normalized[0].photoUrl, "https://static.inaturalist.org/photos/101/medium.jpg");
    assert.equal(normalized[0].photoAttribution, "Alice");

    assert.equal(normalized[1].id, 103);
    assert.equal(normalized[1].commonName, "Coffea arabica");
    assert.equal(normalized[1].taxonGroup, "Flora");
    assert.equal(normalized[1].observationUrl, "https://www.inaturalist.org/observations/103");
  });

  it("falls back across photos[0].url -> taxon.default_photo.medium_url -> taxon.default_photo.url", () => {
    const fallbackToMedium = makeRawObservation({
      id: 201,
      photos: [{ url: "ftp://invalid.example.com/square.jpg" }],
      taxon: {
        id: 601,
        name: "Malabar Whistling Thrush",
        iconic_taxon_name: "Aves",
        default_photo: {
          medium_url: "http://static.inaturalist.org/photos/601/medium.jpg",
          url: "http://static.inaturalist.org/photos/601/square.jpg",
        },
      },
    });
    const fallbackToDefaultUrl = makeRawObservation({
      id: 202,
      photos: [],
      taxon: {
        id: 602,
        name: "Macaca radiata",
        preferred_common_name: "Bonnet Macaque",
        iconic_taxon_name: "Mammalia",
        default_photo: {
          medium_url: "",
          url: "https://static.inaturalist.org/photos/602/square.jpg",
        },
      },
    });

    const normalized = inaturalist.normalizeINaturalistObservations([fallbackToMedium, fallbackToDefaultUrl]);
    assert.equal(normalized.length, 2);
    assert.equal(normalized[0].photoUrl, "https://static.inaturalist.org/photos/601/medium.jpg");
    assert.equal(normalized[1].photoUrl, "https://static.inaturalist.org/photos/602/medium.jpg");
  });

  it("skips invalid entries missing numeric id, taxon.id, taxon.name, or valid photo", () => {
    const invalidEntries = [
      null,
      {},
      makeRawObservation({ id: "bad-id" }),
      makeRawObservation({ taxon: { id: "bad-taxon-id", name: "Foo" } }),
      makeRawObservation({ taxon: { id: 700, name: "   " } }),
      makeRawObservation({
        photos: [{ url: "invalid-url" }],
        taxon: { id: 701, name: "No Photo Taxon", default_photo: {} },
      }),
    ];

    const normalized = inaturalist.normalizeINaturalistObservations(invalidEntries);
    assert.equal(normalized.length, 0);
  });
});

describe("fetchNearbyBiodiversity caching, offline, and timeout behavior", () => {
  it("fetches from network, caches in memory and localStorage for 24h, and expires after > 24h", async () => {
    let fetchCount = 0;
    let currentTime = 1_700_000_000_000;
    const raw = makeRawObservation({ id: 301, taxon: { id: 801, name: "Ocyceros griseus", preferred_common_name: "Malabar Grey Hornbill", iconic_taxon_name: "Aves" } });

    const fetchImpl = async () => {
      fetchCount += 1;
      return new Response(JSON.stringify({ results: [raw] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };

    const first = await inaturalist.fetchNearbyBiodiversity({
      fetchImpl,
      now: () => currentTime,
    });
    assert.equal(first.source, "network");
    assert.equal(first.observations.length, 1);
    assert.equal(first.cachedAt, currentTime);
    assert.equal(fetchCount, 2);
    assert.ok(mockStorage.getItem(siteConfig.STORAGE_KEYS.biodiversityCache) !== null);

    // Within 24h -> memory cache
    currentTime += 60 * 60 * 1000;
    const fromMemory = await inaturalist.fetchNearbyBiodiversity({
      fetchImpl,
      now: () => currentTime,
    });
    assert.equal(fromMemory.source, "memory");
    assert.equal(fromMemory.observations.length, 1);
    assert.equal(fetchCount, 2);

    // Clear memory cache, still within 24h -> localStorage cache
    inaturalist.clearBiodiversityMemoryCache();
    currentTime += 12 * 60 * 60 * 1000;
    const fromStorage = await inaturalist.fetchNearbyBiodiversity({
      fetchImpl,
      now: () => currentTime,
    });
    assert.equal(fromStorage.source, "cache");
    assert.equal(fromStorage.observations.length, 1);
    assert.equal(fetchCount, 2);

    // Expire (> 24h) -> network refresh
    inaturalist.clearBiodiversityMemoryCache();
    currentTime += 12 * 60 * 60 * 1000;
    const afterExpiry = await inaturalist.fetchNearbyBiodiversity({
      fetchImpl,
      now: () => currentTime,
    });
    assert.equal(afterExpiry.source, "network");
    assert.equal(fetchCount, 4);
  });

  it("does not persist empty network responses to localStorage", async () => {
    const fetchImpl = async () =>
      new Response(JSON.stringify({ results: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });

    const result = await inaturalist.fetchNearbyBiodiversity({
      fetchImpl,
      now: () => 1_700_000_000_000,
    });
    assert.equal(result.source, "network");
    assert.deepEqual(result.observations, []);
    assert.equal(result.cachedAt, null);
    assert.equal(mockStorage.getItem(siteConfig.STORAGE_KEYS.biodiversityCache), null);
  });

  it("distinguishes offline-empty from error-empty when no valid cache exists", async () => {
    setOnlineStatus(false);
    let called = false;
    const offlineRes = await inaturalist.fetchNearbyBiodiversity({
      fetchImpl: async () => {
        called = true;
        throw new Error("Should not fetch while offline");
      },
    });
    assert.equal(called, false);
    assert.equal(offlineRes.source, "offline-empty");
    assert.deepEqual(offlineRes.observations, []);

    setOnlineStatus(true);
    const httpErrRes = await inaturalist.fetchNearbyBiodiversity({
      fetchImpl: async () => new Response("Server Error", { status: 503 }),
    });
    assert.equal(httpErrRes.source, "error-empty");
    assert.deepEqual(httpErrRes.observations, []);

    const malformedJsonRes = await inaturalist.fetchNearbyBiodiversity({
      fetchImpl: async () => new Response("{not-json", { status: 200 }),
    });
    assert.equal(malformedJsonRes.source, "error-empty");
    assert.deepEqual(malformedJsonRes.observations, []);
  });

  it("enforces bounded request timeout and propagates caller AbortError", async () => {
    const slowFetch = (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          const err = new Error("Aborted");
          err.name = "AbortError";
          reject(err);
        });
      });

    const timedOut = await inaturalist.fetchNearbyBiodiversity({
      fetchImpl: slowFetch,
      timeoutMs: 25,
    });
    assert.equal(timedOut.source, "error-empty");
    assert.deepEqual(timedOut.observations, []);

    const callerController = new AbortController();
    setTimeout(() => callerController.abort(), 15);
    await assert.rejects(
      () =>
        inaturalist.fetchNearbyBiodiversity({
          fetchImpl: slowFetch,
          signal: callerController.signal,
          timeoutMs: 5000,
        }),
      (err) => err?.name === "AbortError"
    );
  });

  it("preserves cached observations with refreshFailed: true when forceRefresh fails", async () => {
    let currentTime = 1_700_000_000_000;
    const raw = makeRawObservation({ id: 401, taxon: { id: 901, name: "Pavo cristatus", preferred_common_name: "Indian Peafowl", iconic_taxon_name: "Aves" } });

    await inaturalist.fetchNearbyBiodiversity({
      fetchImpl: async () =>
        new Response(JSON.stringify({ results: [raw] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      now: () => currentTime,
    });

    currentTime += 10_000;
    setOnlineStatus(false);
    const offlineRefresh = await inaturalist.fetchNearbyBiodiversity({
      forceRefresh: true,
      now: () => currentTime,
    });
    assert.equal(offlineRefresh.observations.length, 1);
    assert.equal(offlineRefresh.observations[0].taxonId, 901);
    assert.equal(offlineRefresh.refreshFailed, true);

    setOnlineStatus(true);
    const errorRefresh = await inaturalist.fetchNearbyBiodiversity({
      forceRefresh: true,
      fetchImpl: async () => new Response("Boom", { status: 500 }),
      now: () => currentTime,
    });
    assert.equal(errorRefresh.observations.length, 1);
    assert.equal(errorRefresh.observations[0].taxonId, 901);
    assert.equal(errorRefresh.refreshFailed, true);
  });

  it("rejects malformed localStorage observation entries that would crash BiodiversityCard", async () => {
    const currentTime = 1_700_000_000_000;
    const malformedPayloads = [
      { ts: currentTime, data: [null] },
      { ts: currentTime, data: [{}] },
      {
        ts: currentTime,
        data: [
          {
            id: 1,
            taxonId: 2,
            commonName: "Corrupted Entry",
            scientificName: "Brokenus sp.",
            iconicTaxonName: "Aves",
            taxonGroup: "InvalidGroup",
            photoUrl: "javascript:alert(1)",
            photoAttribution: null,
            observedOn: "2026-12-01",
            placeGuess: null,
            observationUrl: "javascript:alert(2)",
          },
        ],
      },
    ];

    for (const payload of malformedPayloads) {
      inaturalist.clearBiodiversityMemoryCache();
      mockStorage.setItem(siteConfig.STORAGE_KEYS.biodiversityCache, JSON.stringify(payload));
      assert.equal(
        inaturalist.readCachedBiodiversity(currentTime),
        null,
        `Expected malformed cache payload to be rejected: ${JSON.stringify(payload)}`
      );
    }

    const validRaw = makeRawObservation({ id: 501, taxon: { id: 951, name: "Columba livia", preferred_common_name: "Rock Pigeon", iconic_taxon_name: "Aves" } });
    mockStorage.setItem(
      siteConfig.STORAGE_KEYS.biodiversityCache,
      JSON.stringify({ ts: currentTime, data: [null] })
    );
    const recovered = await inaturalist.fetchNearbyBiodiversity({
      now: () => currentTime,
      fetchImpl: async () =>
        new Response(JSON.stringify({ results: [validRaw] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    });
    assert.equal(recovered.source, "network");
    assert.equal(recovered.observations.length, 1);
    assert.equal(recovered.observations[0].taxonId, 951);
  });

  it("propagates AbortError and skips cache write if caller aborts during response.json()", async () => {
    const callerController = new AbortController();
    const raw = makeRawObservation({ id: 502, taxon: { id: 952, name: "Spilornis cheela", preferred_common_name: "Crested Serpent Eagle", iconic_taxon_name: "Aves" } });

    await assert.rejects(
      () =>
        inaturalist.fetchNearbyBiodiversity({
          signal: callerController.signal,
          fetchImpl: async () => ({
            ok: true,
            json: async () => {
              callerController.abort();
              return { results: [raw] };
            },
          }),
        }),
      (err) => err?.name === "AbortError"
    );

    assert.equal(mockStorage.getItem(siteConfig.STORAGE_KEYS.biodiversityCache), null);
  });
});

describe("6-locale translation parity for Biodiversity, Page, Footer, and PageShare", () => {
  it("contains identical keys, non-empty strings, and preserved placeholders across all 6 locales", async () => {
    const messagesByLocale = {};
    for (const locale of LOCALES) {
      const filePath = path.join(ROOT_DIR, "messages", `${locale}.json`);
      const content = await fs.readFile(filePath, "utf8");
      messagesByLocale[locale] = JSON.parse(content);
    }

    const enMessages = messagesByLocale.en;
    assert.ok(enMessages.Biodiversity, "en.json missing Biodiversity namespace");

    const enBioKeys = Object.keys(enMessages.Biodiversity).sort();
    assert.deepEqual(enBioKeys, [...EXPECTED_BIODIVERSITY_KEYS].sort());

    for (const key of EXPECTED_PAGE_NATURE_KEYS) {
      assert.equal(typeof enMessages.Page?.[key], "string", `en.json missing Page.${key}`);
      assert.ok(enMessages.Page[key].trim().length > 0, `en.json Page.${key} is empty`);
    }
    for (const key of EXPECTED_FOOTER_NATURE_KEYS) {
      assert.equal(typeof enMessages.Footer?.[key], "string", `en.json missing Footer.${key}`);
      assert.ok(enMessages.Footer[key].trim().length > 0, `en.json Footer.${key} is empty`);
    }
    for (const key of EXPECTED_PAGESHARE_NATURE_KEYS) {
      assert.equal(typeof enMessages.PageShare?.[key], "string", `en.json missing PageShare.${key}`);
      assert.ok(enMessages.PageShare[key].trim().length > 0, `en.json PageShare.${key} is empty`);
    }

    for (const locale of LOCALES) {
      const msg = messagesByLocale[locale];

      assert.ok(msg.Biodiversity, `${locale}.json missing Biodiversity namespace`);
      assert.deepEqual(
        Object.keys(msg.Biodiversity).sort(),
        enBioKeys,
        `${locale}.json Biodiversity keys do not match en.json`
      );

      for (const key of enBioKeys) {
        const val = msg.Biodiversity[key];
        assert.equal(typeof val, "string", `${locale}.json Biodiversity.${key} must be a string`);
        assert.ok(val.trim().length > 0, `${locale}.json Biodiversity.${key} must be non-empty`);
        assert.deepEqual(
          extractPlaceholders(val),
          extractPlaceholders(enMessages.Biodiversity[key]),
          `${locale}.json Biodiversity.${key} placeholders mismatch en.json`
        );
      }

      for (const key of EXPECTED_PAGE_NATURE_KEYS) {
        const val = msg.Page?.[key];
        assert.equal(typeof val, "string", `${locale}.json missing Page.${key}`);
        assert.ok(val.trim().length > 0, `${locale}.json Page.${key} must be non-empty`);
        assert.deepEqual(
          extractPlaceholders(val),
          extractPlaceholders(enMessages.Page[key]),
          `${locale}.json Page.${key} placeholders mismatch en.json`
        );
      }

      for (const key of EXPECTED_FOOTER_NATURE_KEYS) {
        const val = msg.Footer?.[key];
        assert.equal(typeof val, "string", `${locale}.json missing Footer.${key}`);
        assert.ok(val.trim().length > 0, `${locale}.json Footer.${key} must be non-empty`);
      }

      for (const key of EXPECTED_PAGESHARE_NATURE_KEYS) {
        const val = msg.PageShare?.[key];
        assert.equal(typeof val, "string", `${locale}.json missing PageShare.${key}`);
        assert.ok(val.trim().length > 0, `${locale}.json PageShare.${key} must be non-empty`);
        assert.deepEqual(
          extractPlaceholders(val),
          extractPlaceholders(enMessages.PageShare[key]),
          `${locale}.json PageShare.${key} placeholders mismatch en.json`
        );
      }
    }
  });
});
