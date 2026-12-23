// Tests for the live public-site fetcher helpers (offline: no network calls).
import test from 'node:test';
import assert from 'node:assert/strict';
import { censusUrl, overpassQuery, ssurgoQuery, assertAllowedUrl, asFloat } from '../fetch-public-site.mjs';

test('public data: address is URL-encoded for the Census geocoder', () => {
  const u = censusUrl('200 N David St, Casper, WY');
  assert.match(u, /geocoding\.geo\.census\.gov/); assert.match(u, /200%20N%20David%20St%2C%20Casper%2C%20WY/);
});

test('public data: Google domains are rejected as pipeline inputs', () => {
  assert.throws(() => assertAllowedUrl('https://maps.google.com/'), /not in catalog/);
  assert.throws(() => assertAllowedUrl('https://streetviewpixels-pa.googleapis.com/'), /not in catalog/);
  assert.ok(assertAllowedUrl('https://epqs.nationalmap.gov/v1/json'));
});

test('public data: SSURGO and Overpass queries carry the point', () => {
  const sq = ssurgoQuery(-106.326537, 42.851234);
  assert.match(sq, /SDA_Get_Mukey_from_intersection_with_WktWgs84\('point \(-106\.326537 42\.851234\)'\)/);
  const oq = overpassQuery(42.851234, -106.326537, 40);
  assert.match(oq, /way\["building"\]\(around:40,42\.851234,-106\.326537\)/);
  assert.equal(asFloat(-106.326537412), -106.326537);
});
