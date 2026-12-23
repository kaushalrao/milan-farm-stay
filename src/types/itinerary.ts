export interface TripOption {
  id: string;
  hash?: string;
  destination: string;
  metadata?: string;
  highlights?: string;
  tags?: string[];
  img: string;
}

export interface TimelineStop {
  title?: string;
  category?: string;
  img?: string;
  drivingTime?: string;
  duration?: string;
  desc?: string;
  mapsUrl?: string;
  bestTime?: string;
  entryFee?: string;
  parkingInfo?: string;
  tips?: string;
  localTips?: string;
  nearbyCafes?: string;
  bookingLink?: string;
  lat?: number;
  lng?: number;
}

export interface RestaurantStop {
  title: string;
  category: string;
  tags: string[];
  desc: string;
  img: string;
  mapsUrl: string;
  lat?: number;
  lng?: number;
}

export interface DaySummaryEntry {
  day: string;
  title: string;
  text: string;
  stopsLabel?: string;
  fallbackRoute?: string;
  note?: string;
}

