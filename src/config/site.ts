export const SITE_URL = "https://milan-farm-stay.vercel.app";

export const SUPPORTED_LOCALES = ["en", "kn", "te", "ta", "ml", "hi"] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const LOCALE_OPTIONS: ReadonlyArray<{ value: SupportedLocale; label: string }> = [
  { value: "en", label: "English" },
  { value: "kn", label: "ಕನ್ನಡ" },
  { value: "te", label: "తెలుగు" },
  { value: "ta", label: "தமிழ்" },
  { value: "ml", label: "മലയാളം" },
  { value: "hi", label: "हिन्दी" },
];

export const CONTACTS = {
  hostAthula: {
    name: "Athula Rao K",
    phoneLocal: "9448244666",
    phoneE164: "+919448244666",
    whatsappNumber: "919448244666",
  },
  hostKaushal: {
    name: "Kaushal",
    phoneLocal: "9448632666",
    phoneE164: "+919448632666",
    whatsappNumber: "919448632666",
  },
  prasadFood: {
    name: "Prasad Home Made Food",
    mobileE164: "+919482214882",
    homeE164: "+919066902249",
    whatsappNumber: "919482214882",
  },
  localDelivery: {
    phoneE164: "+919702545810",
  },
} as const;

export const EXTERNAL_LINKS = {
  stayMapsPrimary: "https://maps.app.goo.gl/27tXcbhyWdxo7We8A",
  stayMapsFooter: "https://maps.app.goo.gl/yzBY4r2cDHzE2JpY8",
  stayMapsPopup: "https://maps.app.goo.gl/zvLZC6bhSsjBys9p7",
  jiomartPlayStore: "https://play.google.com/store/apps/details?id=com.jpl.jiomart",
  jiomartAppStore: "https://apps.apple.com/in/app/jiomart-online-shopping-app/id1522085683",
  tourismBookingDay2: "https://pgbiz.omniware.in/chikkamagalurutourism",
  forestBookingDay5: "https://aranyavihaara.karnataka.gov.in/",
} as const;

export const MAP_CONFIG = {
  stayCoords: [13.1524102, 75.6523835] as [number, number],
  stayCoordsString: "13.1524102,75.6523835",
  /** Silent NH75 pass-through points (Kunigal & Hassan) for Day 1 routing. */
  nh75ViaCoords: [
    [13.022, 77.025],
    [13.003, 76.102],
  ] as [number, number][],
  nh75ViaStrings: ["13.022,77.025", "13.003,76.102"] as const,
} as const;

export const WEATHER_CONFIG = {
  apiUrl:
    "https://api.open-meteo.com/v1/forecast?latitude=13.3161&longitude=75.7720&current_weather=true",
  forecastApiUrl:
    "https://api.open-meteo.com/v1/forecast?latitude=13.3161&longitude=75.7720&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,precipitation_probability,weather_code,is_day,visibility,cloud_cover,relative_humidity_2m&daily=sunrise,sunset,uv_index_max,weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=5",
  airQualityApiUrl:
    "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=13.3161&longitude=75.7720&current=us_aqi&timezone=Asia%2FKolkata",
  elevationApiUrl: "https://api.open-meteo.com/v1/elevation",
  cacheKey: "milan_weather_cache_v1",
  forecastCacheKey: "milan_weather_forecast_v2",
  airQualityCacheKey: "milan_aqi_cache_v1",
  elevationCacheKey: "milan_elevation_cache_v1",
  cacheTtlMs: 15 * 60 * 1000,
} as const;

export const STORAGE_KEYS = {
  customerName: "mfs_customerName",
  meal: "mfs_meal",
  instructions: "mfs_instructions",
  foodCart: "mfs_food_cart_v1",
  itineraryCustomization: "mfs_itinerary_custom_v1",
  recentSearches: "milan_recent_searches",
  biodiversityCache: "milan_biodiversity_cache_v2",
} as const;

export const INATURALIST_CONFIG = {
  observationsApiUrl: "https://api.inaturalist.org/v1/observations",
  radiusKm: 15,
  birdsRadiusKm: 25,
  perPage: 24,
  cacheTtlMs: 24 * 60 * 60 * 1000,
  requestTimeoutMs: 10_000,
} as const;

/** Namespaces only needed on sub-routes, excluded from root layout HTML payload. */
export const SUB_ROUTE_MESSAGE_NAMESPACES = [
  "CoffeeOrderForm",
  "FoodOrderForm",
  "Rentals",
  "PageShare",
  "TripPlanner",
  "Biodiversity",
] as const;

