export interface GeoPoint {
  lat: number;
  lng: number;
  label: string;
}

const HUB_COORDINATES: Record<string, [number, number]> = {
  // United States major carrier hubs & cities
  austin: [30.2672, -97.7431],
  dallas: [32.7767, -96.797],
  "flower mound": [33.0146, -97.097],
  "fort worth": [32.7555, -97.3308],
  houston: [29.7604, -95.3698],
  "san antonio": [29.4241, -98.4936],
  "el paso": [31.7619, -106.485],
  memphis: [35.1495, -90.049],
  louisville: [38.2527, -85.7585],
  chicago: [41.8781, -87.6298],
  indianapolis: [39.7684, -86.1581],
  atlanta: [33.749, -84.388],
  "new york": [40.7128, -74.006],
  newark: [40.7357, -74.1724],
  secaucus: [40.7895, -74.0565],
  "budd lake": [40.8712, -74.7346],
  boston: [42.3601, -71.0589],
  philadelphia: [39.9526, -75.1652],
  "los angeles": [34.0522, -118.2437],
  ontario: [34.0633, -117.6509],
  "san diego": [32.7157, -117.1611],
  "san jose": [37.3382, -121.8863],
  sacramento: [38.5816, -121.4944],
  "san francisco": [37.7749, -122.4194],
  oakland: [37.8044, -122.2712],
  seattle: [47.6062, -122.3321],
  tacoma: [47.2529, -122.4443],
  chehalis: [46.662, -122.964],
  portland: [45.5152, -122.6784],
  hermiston: [45.8404, -119.2895],
  denver: [39.7392, -104.9903],
  "commerce city": [39.8083, -104.9339],
  phoenix: [33.4484, -112.074],
  "las vegas": [36.1699, -115.1398],
  miami: [25.7617, -80.1918],
  orlando: [28.5383, -81.3792],
  tampa: [27.9506, -82.4572],
  jacksonville: [30.3322, -81.6557],
  nashville: [36.1627, -86.7816],
  charlotte: [35.2271, -80.8431],
  raleigh: [35.7796, -78.6382],
  detroit: [42.3314, -83.0458],
  minneapolis: [44.9778, -93.265],
  "kansas city": [39.0997, -94.5786],
  "st. louis": [38.627, -90.1994],
  "saint louis": [38.627, -90.1994],
  "maryland heights": [38.7131, -90.4298],
  "earth city": [38.7657, -90.4597],
  "new orleans": [29.9511, -90.0715],
  metairie: [29.9841, -90.1529],
  "salt lake city": [40.7608, -111.891],
  cincinnati: [39.1031, -84.512],
  columbus: [39.9612, -82.9988],
  cleveland: [41.4993, -81.6944],
  pittsburgh: [40.4406, -79.9959],
  milwaukee: [43.0389, -87.9065],
  omaha: [41.2565, -95.9345],
  "oklahoma city": [35.4676, -97.5164],
  tulsa: [36.154, -95.9928],

  // International hubs
  berlin: [52.52, 13.405],
  leipzig: [51.3397, 12.3731],
  frankfurt: [50.1109, 8.6821],
  amsterdam: [52.3676, 4.9041],
  brussels: [50.8503, 4.3517],
  dover: [51.1279, 1.3134],
  london: [51.5072, -0.1276],
  paris: [48.8566, 2.3522],
  milan: [45.4642, 9.19],
  vienna: [48.2082, 16.3738],
  madrid: [40.4168, -3.7038],
  prague: [50.0755, 14.4378],
  toronto: [43.6532, -79.3832],
  vancouver: [49.2827, -123.1207],
  montreal: [45.5017, -73.5673],
  tokyo: [35.6762, 139.6503],
  shenzhen: [22.5431, 114.0579],
  "hong kong": [22.3193, 114.1694],
};

/**
 * Resolves a human-readable checkpoint location (e.g. "Memphis, TN" or "Leipzig Hub, DE")
 * to approximate lat/lng coordinates for map visualization.
 */
export function resolveLocationCoords(location: string | null | undefined): GeoPoint | null {
  if (!location) return null;
  const cleaned = location.trim();
  if (!cleaned) return null;

  const lower = cleaned.toLowerCase();
  for (const [city, [lat, lng]] of Object.entries(HUB_COORDINATES)) {
    if (lower.includes(city)) {
      return { lat, lng, label: cleaned };
    }
  }

  return null;
}
