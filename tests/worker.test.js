import { test } from "node:test";
import assert from "node:assert/strict";
import { handle, parseRouteRequest, parseQuery, trimRoute, trimPlaces } from "../worker/src/index.js";

const SITE = "https://rocky-recon.github.io";
const KEY = "test-key-not-real";
const env = (extra = {}) => ({ ALLOWED_ORIGINS: `${SITE},http://localhost:5173`, ORS_KEY: KEY, ...extra });

const ROUTE = {
  features: [
    {
      geometry: { coordinates: [[-120.661234, 35.281234], [-120.65, 35.29], [-120.661234, 35.281234]] },
      properties: { summary: { distance: 5012.4, duration: 3600.7 }, segments: [{ steps: ["secret detail"] }] },
    },
  ],
};

function fakeOrs(reply = ROUTE, status = 200) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url: String(url), init });
    return new Response(JSON.stringify(reply), { status });
  };
  fn.calls = calls;
  return fn;
}

const routeReq = (body, origin = SITE, method = "POST", type = "application/json") =>
  new Request("https://w.example/route", {
    method,
    headers: { Origin: origin, "Content-Type": type, "CF-Connecting-IP": "203.0.113.5" },
    body: method === "POST" ? (typeof body === "string" ? body : JSON.stringify(body)) : undefined,
  });

test("parseRouteRequest accepts a normal run and rounds the start point", () => {
  assert.deepEqual(parseRouteRequest({ lat: 35.2812345, lon: -120.6612345, km: 5 }), {
    lat: 35.2812,
    lon: -120.6612,
    meters: 5000,
    seed: 0,
  });
});

test("parseRouteRequest rejects bad or out-of-range input", () => {
  for (const bad of [
    null,
    [],
    "x",
    { lat: 91, lon: 0, km: 5 },
    { lat: 0, lon: 181, km: 5 },
    { lat: "35", lon: -120, km: 5 },
    { lat: 35, lon: -120, km: 0.1 },
    { lat: 35, lon: -120, km: 100 },
    { lat: 35, lon: -120, km: NaN },
    { lat: 35, lon: -120, km: 5, seed: 1.5 },
    { lat: 35, lon: -120, km: 5, seed: 5000 },
  ]) {
    assert.equal(parseRouteRequest(bad), null, JSON.stringify(bad));
  }
});

test("parseQuery trims, strips control characters and bounds length", () => {
  assert.equal(parseQuery("  Pismo \n Beach  "), "Pismo Beach");
  assert.equal(parseQuery("ab"), null);
  assert.equal(parseQuery("x".repeat(121)), null);
  assert.equal(parseQuery(undefined), null);
});

test("trimRoute keeps only the line, distance and time", () => {
  assert.deepEqual(trimRoute(ROUTE), {
    coordinates: [[-120.6612, 35.2812], [-120.65, 35.29], [-120.6612, 35.2812]],
    meters: 5012,
    seconds: 3601,
  });
  assert.equal(trimRoute({}), null);
});

test("trimPlaces keeps at most 5 labeled points", () => {
  const f = (i) => ({ geometry: { coordinates: [-120 - i, 35] }, properties: { label: `Place ${i}`, id: "x" } });
  const out = trimPlaces({ features: [1, 2, 3, 4, 5, 6].map(f).concat([{ geometry: {} }]) });
  assert.equal(out.length, 5);
  assert.deepEqual(out[0], { label: "Place 1", lat: 35, lon: -121 });
});

test("a good route request adds the key server side and returns a trimmed route", async () => {
  const ors = fakeOrs();
  const res = await handle(routeReq({ lat: 35.28, lon: -120.66, km: 5, seed: 3 }), env(), ors);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Access-Control-Allow-Origin"), SITE);
  assert.equal(res.headers.get("Cache-Control"), "no-store");
  const body = await res.json();
  assert.equal(body.meters, 5012);
  assert.ok(!JSON.stringify(body).includes("secret detail"));
  assert.ok(!JSON.stringify(body).includes(KEY));

  assert.equal(ors.calls.length, 1);
  const { url, init } = ors.calls[0];
  assert.equal(url, "https://api.heigit.org/openrouteservice/v2/directions/foot-walking/geojson");
  assert.equal(init.headers.Authorization, KEY);
  // The directions endpoint answers 406 to application/json (checked live 2026-12-14).
  assert.equal(init.headers.Accept, "application/geo+json");
  const sent = JSON.parse(init.body);
  assert.deepEqual(sent.coordinates, [[-120.66, 35.28]]);
  assert.deepEqual(sent.options.round_trip, { length: 5000, points: 4, seed: 3 });
});

test("other websites and missing origins are refused before ORS is called", async () => {
  for (const origin of ["https://evil.example", "https://rocky-recon.github.io.evil.example", ""]) {
    const ors = fakeOrs();
    const res = await handle(routeReq({ lat: 35, lon: -120, km: 5 }, origin), env(), ors);
    assert.equal(res.status, 403, origin);
    assert.equal(res.headers.get("Access-Control-Allow-Origin"), null);
    assert.equal(ors.calls.length, 0);
  }
});

test("preflight answers with CORS for the site only", async () => {
  const res = await handle(routeReq(null, SITE, "OPTIONS"), env(), fakeOrs());
  assert.equal(res.status, 204);
  assert.equal(res.headers.get("Access-Control-Allow-Origin"), SITE);
});

test("bad requests get fixed errors and never reach ORS", async () => {
  const cases = [
    [routeReq({ lat: 35, lon: -120, km: 500 }), 400],
    [routeReq("{not json"), 400],
    [routeReq("x".repeat(2000)), 413],
    [routeReq({ lat: 35, lon: -120, km: 5 }, SITE, "POST", "text/plain"), 415],
    [routeReq(null, SITE, "GET"), 405],
    [new Request("https://w.example/admin", { headers: { Origin: SITE } }), 404],
  ];
  for (const [req, status] of cases) {
    const ors = fakeOrs();
    const res = await handle(req, env(), ors);
    assert.equal(res.status, status);
    assert.equal(ors.calls.length, 0);
  }
});

test("ORS errors are not passed through", async () => {
  const ors = fakeOrs({ error: { message: "internal ORS detail" } }, 500);
  const res = await handle(routeReq({ lat: 35, lon: -120, km: 5 }), env(), ors);
  assert.equal(res.status, 502);
  assert.ok(!(await res.text()).includes("internal ORS detail"));

  const busy = await handle(routeReq({ lat: 35, lon: -120, km: 5 }), env(), fakeOrs({}, 429));
  assert.equal(busy.status, 503);

  const down = await handle(routeReq({ lat: 35, lon: -120, km: 5 }), env(), async () => {
    throw new Error("network");
  });
  assert.equal(down.status, 504);
});

test("rate limit is checked per visitor and blocks before ORS", async () => {
  const keys = [];
  const LIMITER = { limit: async ({ key }) => (keys.push(key), { success: false }) };
  const ors = fakeOrs();
  const res = await handle(routeReq({ lat: 35, lon: -120, km: 5 }), env({ LIMITER }), ors);
  assert.equal(res.status, 429);
  assert.deepEqual(keys, ["203.0.113.5"]);
  assert.equal(ors.calls.length, 0);
});

test("a missing key gives a setup error, not a crash", async () => {
  const res = await handle(routeReq({ lat: 35, lon: -120, km: 5 }), env({ ORS_KEY: "" }), fakeOrs());
  assert.equal(res.status, 500);
});

test("place search sends a bounded query near SLO and returns trimmed places", async () => {
  const ors = fakeOrs({
    features: [{ geometry: { coordinates: [-120.6413, 35.1428] }, properties: { label: "Pismo Beach, CA, USA" } }],
  });
  const req = new Request("https://w.example/places?q=Pismo%20Beach", { headers: { Origin: SITE } });
  const res = await handle(req, env(), ors);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { places: [{ label: "Pismo Beach, CA, USA", lat: 35.1428, lon: -120.6413 }] });
  const sent = new URL(ors.calls[0].url);
  assert.equal(sent.origin + sent.pathname, "https://api.heigit.org/pelias/v1/search");
  assert.equal(sent.searchParams.get("text"), "Pismo Beach");
  assert.equal(sent.searchParams.get("api_key"), null);
  assert.equal(ors.calls[0].init.headers.Authorization, KEY);
  assert.equal(ors.calls[0].init.headers.Accept, "application/json");

  const failed = await handle(new Request("https://w.example/places?q=Pismo", { headers: { Origin: SITE } }), env(), fakeOrs({}, 500));
  assert.equal(failed.status, 502);
  assert.deepEqual(await failed.json(), { error: "Could not search places right now." });

  const short = await handle(new Request("https://w.example/places?q=a", { headers: { Origin: SITE } }), env(), fakeOrs());
  assert.equal(short.status, 400);
});
