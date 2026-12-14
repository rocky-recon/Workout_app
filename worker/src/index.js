// SLO Drip route proxy (Cloudflare Worker).
//
// The site asks this Worker for a running loop or an address search. The Worker adds the
// OpenRouteService key (a Cloudflare secret named ORS_KEY) and calls ORS, so the key never
// reaches the browser or GitHub.
//
// Security notes:
// - Only the origins in ALLOWED_ORIGINS get CORS access, so other websites can't use it from
//   a browser. Non-browser callers are held back by the per-IP rate limit.
// - Every input is checked and bounded before it is sent on. Unknown paths and methods get 404/405.
// - Nothing is logged: no locations, no searches, no IP addresses. The IP is used only as the
//   rate-limit key and is never stored by this code.
// - ORS error text is never passed through; callers get short, fixed messages.
// - Responses are never cached (a start point can be someone's home).

// HeiGIT retired api.openrouteservice.org on 2026-11-24; the same key works on api.heigit.org.
const ORS = "https://api.heigit.org/openrouteservice";
const GEOCODE = "https://api.heigit.org/pelias/v1";
const MAX_BODY_BYTES = 1024;
const TIMEOUT_MS = 10_000;
const KM_MIN = 0.4;
const KM_MAX = 42.2;
const QUERY_MAX = 120;
// Bias address search toward San Luis Obispo County.
const FOCUS = { lat: 35.28, lon: -120.66 };

const BASE_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};

export function allowedOrigins(env) {
  return String(env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "600",
    Vary: "Origin",
  };
}

function json(status, body, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...BASE_HEADERS, ...(origin ? corsHeaders(origin) : {}) },
  });
}

const isNum = (v) => typeof v === "number" && Number.isFinite(v);
// About 11 m. Keeps the loop starting near the runner without sending an exact address point.
const round4 = (n) => Math.round(n * 1e4) / 1e4;

/** Checks a route request. Returns { lat, lon, meters, seed } or null. */
export function parseRouteRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const { lat, lon, km } = body;
  const seed = body.seed ?? 0;
  if (!isNum(lat) || lat < -90 || lat > 90) return null;
  if (!isNum(lon) || lon < -180 || lon > 180) return null;
  if (!isNum(km) || km < KM_MIN || km > KM_MAX) return null;
  if (!Number.isInteger(seed) || seed < 0 || seed > 999) return null;
  return { lat: round4(lat), lon: round4(lon), meters: Math.round(km * 1000), seed };
}

/** Checks an address search. Returns the trimmed text or null. */
export function parseQuery(q) {
  if (typeof q !== "string") return null;
  // Control characters are stripped on purpose.
  // oxlint-disable-next-line no-control-regex
  const text = q.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  if (text.length < 3 || text.length > QUERY_MAX) return null;
  return text;
}

/** Keeps only what the map needs from an ORS GeoJSON route. */
export function trimRoute(data) {
  const f = data?.features?.[0];
  const coords = f?.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const summary = f.properties?.summary ?? {};
  return {
    coordinates: coords
      .filter((c) => Array.isArray(c) && isNum(c[0]) && isNum(c[1]))
      .map(([x, y]) => [round4(x) /* lon */, round4(y) /* lat */]),
    meters: isNum(summary.distance) ? Math.round(summary.distance) : null,
    seconds: isNum(summary.duration) ? Math.round(summary.duration) : null,
  };
}

/** Keeps only labels and points from ORS geocoding results. */
export function trimPlaces(data) {
  const out = [];
  for (const f of data?.features ?? []) {
    const [lon, lat] = f?.geometry?.coordinates ?? [];
    const label = f?.properties?.label;
    if (isNum(lat) && isNum(lon) && typeof label === "string") {
      out.push({ label: label.slice(0, 200), lat: round4(lat), lon: round4(lon) });
    }
    if (out.length === 5) break;
  }
  return out;
}

// Each upstream wants its own Accept type: the directions endpoint answers 406 to
// application/json and only serves application/geo+json; place search answers JSON.
const UPSTREAM = Object.freeze({
  route: { accept: "application/geo+json", failed: "Could not get a route for that spot." },
  places: { accept: "application/json", failed: "Could not search places right now." },
});

async function callOrs(fetchImpl, url, init, key, upstream) {
  try {
    const res = await fetchImpl(url, {
      ...init,
      headers: { ...(init.headers ?? {}), Authorization: key, Accept: upstream.accept },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.status === 429) return { error: 503, message: "Route service is busy. Try again later." };
    if (!res.ok) return { error: 502, message: upstream.failed };
    return { data: await res.json() };
  } catch {
    return { error: 504, message: "Route service did not answer. Try again." };
  }
}

export async function handle(request, env, fetchImpl = fetch) {
  const url = new URL(request.url);
  const origin = request.headers.get("Origin");
  const allowed = origin && allowedOrigins(env).includes(origin) ? origin : null;

  if (url.pathname !== "/route" && url.pathname !== "/places") {
    return json(404, { error: "Not found." }, allowed);
  }
  if (!allowed) return json(403, { error: "Origin not allowed." }, null);
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: { ...corsHeaders(allowed), "Cache-Control": "no-store" } });
  }

  if (env.LIMITER) {
    const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
    const { success } = await env.LIMITER.limit({ key: ip });
    if (!success) return json(429, { error: "Too many requests. Wait a minute and try again." }, allowed);
  }
  if (!env.ORS_KEY) return json(500, { error: "Route service is not set up." }, allowed);

  if (url.pathname === "/route") {
    if (request.method !== "POST") return json(405, { error: "Use POST." }, allowed);
    if (!(request.headers.get("Content-Type") ?? "").startsWith("application/json")) {
      return json(415, { error: "Send JSON." }, allowed);
    }
    if (Number(request.headers.get("Content-Length") ?? 0) > MAX_BODY_BYTES) {
      return json(413, { error: "Request too large." }, allowed);
    }
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return json(413, { error: "Request too large." }, allowed);
    let body;
    try {
      body = JSON.parse(text);
    } catch {
      return json(400, { error: "Send JSON." }, allowed);
    }
    const req = parseRouteRequest(body);
    if (!req) return json(400, { error: `Need lat, lon and km (${KM_MIN} to ${KM_MAX}).` }, allowed);

    const r = await callOrs(
      fetchImpl,
      `${ORS}/v2/directions/foot-walking/geojson`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coordinates: [[req.lon, req.lat]],
          options: { round_trip: { length: req.meters, points: 4, seed: req.seed } },
          instructions: false,
        }),
      },
      env.ORS_KEY,
      UPSTREAM.route,
    );
    if (r.error) return json(r.error, { error: r.message }, allowed);
    const route = trimRoute(r.data);
    if (!route) return json(502, { error: "Could not get a route for that spot." }, allowed);
    return json(200, route, allowed);
  }

  // /places
  if (request.method !== "GET") return json(405, { error: "Use GET." }, allowed);
  const q = parseQuery(url.searchParams.get("q"));
  if (!q) return json(400, { error: `Search needs 3 to ${QUERY_MAX} characters.` }, allowed);
  const params = new URLSearchParams({
    text: q,
    size: "5",
    "boundary.country": "US",
    "focus.point.lat": String(FOCUS.lat),
    "focus.point.lon": String(FOCUS.lon),
  });
  const r = await callOrs(fetchImpl, `${GEOCODE}/search?${params}`, { method: "GET" }, env.ORS_KEY, UPSTREAM.places);
  if (r.error) return json(r.error, { error: r.message }, allowed);
  return json(200, { places: trimPlaces(r.data) }, allowed);
}

export default {
  fetch: (request, env) => handle(request, env),
};
