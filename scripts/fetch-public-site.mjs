// Live public-site data fetcher for public-site-data-agent (stage: public-site).
// Queries only the free, public sources cataloged in knowledge/public-data-sources.json.
// Google Maps / Street View are NOT queried (their terms forbid caching, screenshots, and tracing).
// Usage: node scripts/fetch-public-site.mjs "200 N David St, Casper, WY" [--out work/jobs/<job>/01a-public-site.json]
// Every datum records source, retrieved date, method, and tolerance. Network failures are recorded, never invented.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const TIMEOUT = { geocode: 30000, parcel: 150000, elevation: 30000, flood: 30000, soil: 45000, footprints: 45000 };
const UA = { 'User-Agent': 'SilverScapes-demo-public-site/1.0 (one-off public data lookup)' };

export const asFloat = (v, n = 6) => (v == null || Number.isNaN(Number(v)) ? null : Math.round(Number(v) * 10 ** n) / 10 ** n);
export const censusUrl = (address) => `https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?address=${encodeURIComponent(address)}&benchmark=Public_AR_Current&format=json`;
export const overpassQuery = (lat, lon, radiusM = 40) => `[out:json][timeout:25];(way["building"](around:${radiusM},${lat},${lon}););out geom;`;
export const ssurgoQuery = (lon, lat) => {
  const x = asFloat(lon), y = asFloat(lat);
  return `SELECT mu.mukey, mu.musym, mu.muname, c.drainagecl FROM mapunit mu INNER JOIN component c ON c.mukey = mu.mukey AND c.majcompflag = 'Yes' WHERE mu.mukey IN (SELECT mukey FROM SDA_Get_Mukey_from_intersection_with_WktWgs84('point (${x} ${y})'))`;
};
export const ALLOWED_HOSTS = ['geocoding.geo.census.gov', 'gis2.statelands.wyo.gov', 'imagery.nationalmap.gov', 'epqs.nationalmap.gov', 'sdmdataaccess.nrcs.usda.gov', 'hazards.fema.gov', 'overpass-api.de', 'z.overpass-api.de', 'overpass.kumi.systems'];
export const OVERPASS_ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://z.overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
export const assertAllowedUrl = (url) => { const h = new URL(url).hostname; if (!ALLOWED_HOSTS.includes(h)) throw new Error('source host not in catalog: ' + h); return url; };

async function getJSON(url, kind, init = {}) {
  assertAllowedUrl(url);
  let lastErr;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url, { ...init, headers: { ...UA, ...(init.headers ?? {}) }, signal: AbortSignal.timeout(TIMEOUT[kind] ?? 30000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) { lastErr = e; if (attempt === 1) await new Promise((r) => setTimeout(r, 800)); }
  }
  throw lastErr;
}
const ok = (v) => v != null && !Number.isNaN(Number(v));

export async function fetchPublicSite(address, { now = new Date() } = {}) {
  const retrieved = now.toISOString().slice(0, 10);
  const data = {};
  const notFetched = [];
  const geo = await getJSON(censusUrl(address), 'geocode');
  const hit = geo?.result?.addressMatches?.[0];
  if (!hit) throw new Error('address not geocoded; enter lat/lon or check the address');
  const lon = hit.coordinates.x, lat = hit.coordinates.y;
  data.geocode = { value: { lon: asFloat(lon), lat: asFloat(lat), matched_address: hit.matchedAddress, address_range: hit.addressComponents }, source: 'US Census Geocoder', url: censusUrl(address), retrieved, method: 'census-geocode', tolerance_ft: null, note: 'interpolated within an address range; not a survey point' };

  // parcel: tax-map lines, point query can take up to ~90 s. A geocoded point often falls on the street,
  // so if the point misses, fall back to a small envelope query and match the house number. Owner/mailing fields are dropped.
  try {
    const base = 'https://gis2.statelands.wyo.gov/arcgis/rest/services/oslisde/Parcels2025/MapServer/0/query';
    const fields = 'parcelnb,locationad,legal,landgrossa,assessedva,taxyear,jurisdicti';
    const keep = (attrs) => Object.fromEntries(fields.split(',').map((k) => [k, attrs?.[k] ?? null]));
    const q = `${base}?geometry=${lon},${lat}&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=${fields}&returnGeometry=true&outSR=4326&f=json`;
    const p = await getJSON(q, 'parcel');
    let f = p?.features?.[0]; let via = 'point';
    if (!f) {
      const dLat = 0.00045, dLon = 0.0006;
      const qe = `${base}?geometry=${lon - dLon},${lat - dLat},${lon + dLon},${lat + dLat}&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=${fields}&returnGeometry=true&outSR=4326&f=json&resultRecordCount=25`;
      const pe = await getJSON(qe, 'parcel');
      const feats = pe?.features ?? []; const houseNo = (String(address).match(/^\s*(\d+)/) ?? [])[1];
      f = (houseNo && feats.find((x) => new RegExp(`^\\s*${houseNo}\\s`).test(String(x.attributes?.locationad ?? '')))) || (feats.length === 1 ? feats[0] : null);
      via = 'envelope';
    }
    data.parcel = { value: f ? { attributes: keep(f.attributes), polygon: f.geometry } : null, source: 'Wyoming State Lands statewide parcels (Parcels2025)', url: q, retrieved, method: 'parcel-line', tolerance_ft: null, note: f ? `tax-map boundary, not a survey; no building data (matched by ${via}${via === 'envelope' ? '; geocoded point fell outside the parcel, likely in the street' : ''})` : 'no parcel matched this point or a nearby envelope' };
  } catch (e) { data.parcel = { value: null, source: 'Wyoming State Lands statewide parcels (Parcels2025)', retrieved, method: 'parcel-line', tolerance_ft: null, error: e.message }; }

  // elevation
  try {
    const u = `https://epqs.nationalmap.gov/v1/json?x=${lon}&y=${lat}&units=Feet&wkid=4326&includeDate=false`;
    const e = await getJSON(u, 'elevation');
    data.elevation = { value: { elevation_ft: ok(e?.value) ? Math.round(Number(e.value) * 10) / 10 : null }, source: 'USGS 3DEP elevation point service', url: u, retrieved, method: '3dep-1m', tolerance_ft: null, note: '1 m grid; good for slope direction, not a topo survey' };
  } catch (e) { data.elevation = { value: null, source: 'USGS 3DEP elevation point service', retrieved, method: '3dep-1m', tolerance_ft: null, error: e.message }; }

  // flood zone
  try {
    const u = `https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query?geometry=${lon},${lat}&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=FLD_ZONE,ZONE_SUBTY&returnGeometry=false&f=json`;
    const f = await getJSON(u, 'flood');
    const a = f?.features?.[0]?.attributes;
    data.flood = { value: { zone: a?.FLD_ZONE ?? 'unmapped / no polygon', subtype: a?.ZONE_SUBTY ?? null }, source: 'FEMA National Flood Hazard Layer', url: u, retrieved, method: 'fema-nfhl', tolerance_ft: null, note: 'regulatory flood zone only' };
  } catch (e) { data.flood = { value: null, source: 'FEMA National Flood Hazard Layer', retrieved, method: 'fema-nfhl', tolerance_ft: null, error: e.message }; }

  // soil map unit
  try {
    const u = 'https://sdmdataaccess.nrcs.usda.gov/Tabular/post.rest';
    const body = new URLSearchParams({ query: ssurgoQuery(lon, lat), format: 'JSON+COLUMNNAME' });
    const res = await fetch(u, { method: 'POST', headers: { ...UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body, signal: AbortSignal.timeout(TIMEOUT.soil) });
    assertAllowedUrl(u);
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const j = await res.json();
    const cols = j?.Table?.[0] ?? []; const rows = (j?.Table ?? []).slice(1).map((r) => Object.fromEntries(cols.map((c, i) => [c, r[i]])));
    data.soil = { value: { map_units: rows }, source: 'NRCS SSURGO (Soil Data Access)', url: u, retrieved, method: 'ssurgo', tolerance_ft: null, note: 'general only; urban land is often disturbed; a soil test is still needed' };
  } catch (e) { data.soil = { value: null, source: 'NRCS SSURGO (Soil Data Access)', retrieved, method: 'ssurgo', tolerance_ft: null, error: e.message }; }

  // building outlines from OpenStreetMap (Overpass has several load-balanced servers; try each)
  try {
    const body = new URLSearchParams({ data: overpassQuery(lat, lon) });
    let j; let lastErr; let used = null;
    for (let round = 0; round < 2 && !j; round++) {
      for (const ep of OVERPASS_ENDPOINTS) {
        try {
          assertAllowedUrl(ep);
          const res = await fetch(ep, { method: 'POST', headers: { ...UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body, signal: AbortSignal.timeout(TIMEOUT.footprints) });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const parsed = await res.json(); if (!Array.isArray(parsed?.elements)) throw new Error('unexpected Overpass response');
          j = parsed; used = ep; lastErr = null; break;
        } catch (e) { lastErr = e; }
      }
      if (!j) await new Promise((r) => setTimeout(r, 1500));
    }
    if (!j) throw lastErr;
    const buildings = (j?.elements ?? []).filter((el) => el.type === 'way').map((el) => ({ id: el.id, tags: el.tags, geometry: el.geometry }));
    data.building_footprint = { value: { buildings }, source: 'OpenStreetMap buildings (Overpass, ODbL attribution)', url: used, retrieved, method: 'osm-outline', tolerance_ft: 2, note: 'varies; verify against NAIP or a field measurement' };
  } catch (e) { data.building_footprint = { value: null, source: 'OpenStreetMap buildings (Overpass, ODbL attribution)', retrieved, method: 'osm-outline', tolerance_ft: 2, error: e.message }; }

  // NAIP availability (image is not stored in the JSON; fetch the export URL separately when needed)
  const dLat = 0.0004, dLon = 0.00055;
  const naipUrl = `https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage?bbox=${lon - dLon},${lat - dLat},${lon + dLon},${lat + dLat}&bboxSR=4326&imageSR=4326&size=800,800&format=jpg&f=image`;
  try {
    assertAllowedUrl(naipUrl);
    const res = await fetch(naipUrl, { headers: UA, signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = new Uint8Array(await res.arrayBuffer());
    data.naip = { value: { export_url: naipUrl, bytes: buf.length, content_type: res.headers.get('content-type') }, source: 'USGS/USDA NAIP aerial imagery', url: naipUrl, retrieved, method: 'naip-trace', tolerance_ft: 2, note: 'about 0.3-0.6 m pixels, 2-3 years old; cannot show concrete condition, fences, steps, or small plantings' };
  } catch (e) { data.naip = { value: { export_url: naipUrl }, source: 'USGS/USDA NAIP aerial imagery', url: naipUrl, retrieved, method: 'naip-trace', tolerance_ft: 2, error: e.message }; }

  notFetched.push('county/city 3-6 inch orthoimagery, lidar, and 1 ft contours (Casper/Natrona EagleView contract; access and license [CONFIRM])');
  notFetched.push('building year, size, and condition (assessor tool; not in the state parcel layer)');
  return {
    schema: 1, produced_by: 'public-site-data-agent', artifact: 'public-site', status: 'complete', generated: now.toISOString(),
    address, data, not_fetched: notFetched,
    source_check: { not_allowed_used: [], rule: 'Google Maps and Street View content is not a pipeline input' },
    flags: ['[CONFIRM: verify parcel lines and building outline against a field measurement]', '[CONFIRM: city/county high-resolution imagery access]'],
  };
}

const isMain = process.argv[1] && import.meta.url === new URL('file:///' + process.argv[1].replace(/\\/g, '/')).href;
if (isMain) {
  const args = process.argv.slice(2); const oi = args.indexOf('--out'); const out = oi >= 0 ? args[oi + 1] : null;
  const address = args.filter((a, i) => a !== '--out' && i !== oi + 1 && !a.startsWith('--'))[0];
  if (!address) { console.error('usage: node scripts/fetch-public-site.mjs "<address, city, state>" [--out file.json]'); process.exit(2); }
  try {
    const result = await fetchPublicSite(address);
    const text = JSON.stringify(result, null, 2) + '\n';
    if (out) { mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, text); console.log(`fetch-public-site: wrote ${out} (${Object.keys(result.data).length} datasets; errors: ${Object.values(result.data).filter((d) => d.error).map((d) => d.source).join(', ') || 'none'})`); }
    else process.stdout.write(text);
  } catch (e) { console.error('fetch-public-site failed: ' + e.message); process.exit(1); }
}
