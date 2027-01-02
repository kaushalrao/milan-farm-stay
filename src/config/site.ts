export const SITE_URL = "https://milanfarmstay.com";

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
    "https://api.open-meteo.com/v1/forecast?latitude=13.3161&longitude=75.7720&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,precipitation_probability,weather_code,is_day,visibility,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,relative_humidity_2m,dew_point_2m,wind_speed_10m&daily=sunrise,sunset,uv_index_max,weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=5",
  airQualityApiUrl:
    "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=13.3161&longitude=75.7720&current=us_aqi&timezone=Asia%2FKolkata",
  elevationApiUrl: "https://api.open-meteo.com/v1/elevation",
  stargazingApiUrl:
    "https://www.7timer.info/bin/api.pl?lon=75.7720&lat=13.3161&product=astro&output=json",
  cacheKey: "milan_weather_cache_v1",
  forecastCacheKey: "milan_weather_forecast_v3",
  airQualityCacheKey: "milan_aqi_cache_v1",
  elevationCacheKey: "milan_elevation_cache_v1",
  stargazingCacheKey: "milan_stargazing_cache_v1",
  cacheTtlMs: 15 * 60 * 1000,
} as const;

export const STORAGE_KEYS = {
  customerName: "mfs_customerName",
  coffeeType: "mfs_coffee_type",
  powderType: "mfs_powder_type",
  meal: "mfs_meal",
  instructions: "mfs_instructions",
  foodCart: "mfs_food_cart_v1",
  itineraryCustomization: "mfs_itinerary_custom_v1",
  recentSearches: "milan_recent_searches",
  biodiversityCache: "milan_biodiversity_cache_v2",
  travelAdvisories: "milan_travel_advisories_v5",
  stayAvailabilityCache: "milan_stay_availability_v1",
} as const;

export const ADVISORY_CONFIG = {
  cacheTtlMs: 15 * 60 * 1000, // 15 minutes
  staleThresholdMs: 6 * 60 * 60 * 1000, // 6 hours
  weatherExpiryMs: 48 * 60 * 60 * 1000, // 48 hours
  constructionExpiryMs: 7 * 24 * 60 * 60 * 1000, // 7 days
  requestTimeoutMs: 5000,
  /** Focused Google News RSS search feeds (free, no API key). */
  rssFeeds: [
    {
      id: "hills-en",
      lang: "en" as const,
      url: "https://news.google.com/rss/search?q=(Mullayanagiri+OR+%22Datta+Peeta%22+OR+Bababudangiri+OR+Chikmagalur+OR+Chikkamagaluru)+(landslide+OR+%22road+closed%22+OR+banned+OR+ban+OR+traffic+OR+closed+OR+rain+OR+alert)+when:7d&hl=en-IN&gl=IN&ceid=IN:en",
    },
    {
      id: "ghats-en",
      lang: "en" as const,
      url: "https://news.google.com/rss/search?q=(%22Charmadi+Ghat%22+OR+%22Shiradi+Ghat%22+OR+NH75+OR+Mudigere+OR+Kalasa+OR+Sakleshpur+OR+%22Bisle+Ghat%22)+(landslide+OR+blocked+OR+closed+OR+work+OR+construction+OR+diversion+OR+banned)+when:7d&hl=en-IN&gl=IN&ceid=IN:en",
    },
    {
      id: "treks-en",
      lang: "en" as const,
      url: "https://news.google.com/rss/search?q=(%22Netravati+Peak%22+OR+%22Netravati+Trek%22+OR+%22Netravathi+Peak%22+OR+Bandaje+OR+%22Ettina+Bhuja%22+OR+Ettinabhuja+OR+Kudremukh+OR+%22Aranya+Vihaara%22)+(trek+OR+trekking+OR+closed+OR+banned+OR+ban+OR+suspended+OR+restricted+OR+landslide)+when:7d&hl=en-IN&gl=IN&ceid=IN:en",
    },
    {
      id: "safari-permits-en",
      lang: "en" as const,
      url: "https://news.google.com/rss/search?q=(%22Bhadra+Tiger+Reserve%22+OR+%22Muthodi+Safari%22+OR+Muthodi+OR+Kudremukh+OR+%22Aranya+Vihaara%22)+(safari+OR+permit+OR+%22slot+booking%22+OR+closed+OR+banned+OR+suspended+OR+restricted+OR+fire)+when:7d&hl=en-IN&gl=IN&ceid=IN:en",
    },
    {
      id: "imd-weather-en",
      lang: "en" as const,
      url: "https://news.google.com/rss/search?q=(Chikkamagaluru+OR+Chikmagalur+OR+Malnad)+(IMD+OR+%22yellow+alert%22+OR+%22orange+alert%22+OR+%22red+alert%22+OR+%22heavy+rain%22+OR+thunderstorm+OR+%22gusty+winds%22)+when:7d&hl=en-IN&gl=IN&ceid=IN:en",
    },
    {
      id: "local-kn",
      lang: "kn" as const,
      url: "https://news.google.com/rss/search?q=(%E0%B2%9A%E0%B2%BF%E0%B2%95%E0%B3%8D%E0%B2%95%E0%B2%AE%E0%B2%97%E0%B2%B3%E0%B3%82%E0%B2%B0%E0%B3%81+OR+%E0%B2%AE%E0%B3%81%E0%B2%B3%E0%B3%8D%E0%B2%B3%E0%B2%AF%E0%B3%8D%E0%B2%AF%E0%B2%A8%E0%B2%97%E0%B2%BF%E0%B2%B0%E0%B2%BF+OR+%E0%B2%9A%E0%B2%BE%E0%B2%B0%E0%B3%8D%E0%B2%AE%E0%B2%BE%E0%B2%A1%E0%B2%BF+OR+%E0%B2%B6%E0%B2%BF%E0%B2%B0%E0%B2%BE%E0%B2%A1%E0%B2%BF+OR+%E0%B2%AE%E0%B3%82%E0%B2%A1%E0%B2%BF%E0%B2%97%E0%B3%86%E0%B2%B0%E0%B3%86+OR+%E0%B2%95%E0%B3%81%E0%B2%A6%E0%B3%81%E0%B2%B0%E0%B3%86%E0%B2%AE%E0%B3%81%E0%B2%96+OR+%E0%B2%A8%E0%B3%87%E0%B2%A4%E0%B3%8D%E0%B2%B0%E0%B2%BE%E0%B2%B5%E0%B2%A4%E0%B2%BF+OR+%E0%B2%AC%E0%B2%82%E0%B2%A1%E0%B2%BE%E0%B2%9C%E0%B3%86+OR+%E0%B2%8E%E0%B2%A4%E0%B3%8D%E0%B2%A4%E0%B2%BF%E0%B2%A8+%E0%B2%AD%E0%B3%81%E0%B2%9C)+(%E0%B2%AC%E0%B2%82%E0%B2%A6%E0%B3%8D+OR+%E0%B2%AD%E0%B3%82%E0%B2%95%E0%B3%81%E0%B2%B8%E0%B2%BF%E0%B2%A4+OR+%E0%B2%A8%E0%B2%BF%E0%B2%B7%E0%B3%87%E0%B2%A7+OR+%E0%B2%B8%E0%B2%82%E0%B2%9A%E0%B2%BE%E0%B2%B0+OR+%E0%B2%AE%E0%B2%B3%E0%B3%86+OR+%E0%B2%9F%E0%B3%8D%E0%B2%B0%E0%B3%86%E0%B2%95%E0%B3%8D%E0%B2%95%E0%B2%BF%E0%B2%82%E0%B2%97%E0%B3%8D)+when:7d&hl=kn&gl=IN&ceid=IN:kn",
    },
  ],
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

