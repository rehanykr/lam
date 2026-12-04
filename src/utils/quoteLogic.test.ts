import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validatePincode,
  validateArea,
  validateName,
  formatQuoteWhatsAppMessage,
  buildWhatsAppQuoteUrl,
  buildGoogleMapsSearchUrl,
  SHINGLES_BRANDS,
  STONE_COATED_BENEFITS,
  STONE_COATED_NOTE,
  HOW_WE_WORK_STEPS,
  OFFICES_DATA,
} from './quoteLogic';

test('validatePincode accepts valid 6-digit Indian pincodes starting with 1-9', () => {
  assert.deepEqual(validatePincode('676505'), { valid: true });
  assert.deepEqual(validatePincode(' 673504 '), { valid: true });
  assert.deepEqual(validatePincode('110001'), { valid: true });
});

test('validatePincode rejects empty, short, non-numeric, or 0-prefixed pincodes', () => {
  assert.equal(validatePincode('').valid, false);
  assert.equal(validatePincode('076505').valid, false);
  assert.equal(validatePincode('67650').valid, false);
  assert.equal(validatePincode('6765059').valid, false);
  assert.equal(validatePincode('67A505').valid, false);
});

test('validateArea accepts quick range chips and positive numbers', () => {
  assert.equal(validateArea('Under 500').valid, true);
  assert.equal(validateArea('500-1,000').valid, true);
  assert.equal(validateArea('1,000-2,500').valid, true);
  assert.equal(validateArea('2,500+').valid, true);
  assert.equal(validateArea('1850').valid, true);
  assert.equal(validateArea('2,400').valid, true);
  assert.equal(validateArea('').valid, false);
  assert.equal(validateArea('0').valid, false);
  assert.equal(validateArea('-200').valid, false);
  assert.equal(validateArea('1e5').valid, false);
  assert.equal(validateArea('abc').valid, false);
});

test('validateName requires plain text between 2 and 80 characters without HTML tags', () => {
  assert.equal(validateName('Arun Nair').valid, true);
  assert.equal(validateName('').valid, false);
  assert.equal(validateName('A').valid, false);
  assert.equal(validateName('<script>alert(1)</script>').valid, false);
  assert.equal(validateName('A'.repeat(81)).valid, false);
});

test('formatQuoteWhatsAppMessage and buildWhatsAppQuoteUrl match exact specification', () => {
  const sample = {
    property: 'House' as const,
    roof: 'Sloped' as const,
    material: 'Shingles' as const,
    area: '1,000-2,500',
    pincode: '676505',
    name: 'Arun Nair',
  };
  const msg = formatQuoteWhatsAppMessage(sample);
  assert.equal(
    msg,
    "Hello Lamdec Roofings, I'd like a quote. Property: House. Roof: Sloped. Material: Shingles. Area: 1,000-2,500 sq ft. Pincode: 676505. Name: Arun Nair"
  );
  const url = buildWhatsAppQuoteUrl(sample);
  assert.ok(url.startsWith('https://wa.me/917306156061?text='));
  assert.equal(decodeURIComponent(url.split('?text=')[1]), msg);
});

test('buildGoogleMapsSearchUrl formats Google Maps API v1 search link properly', () => {
  const url = buildGoogleMapsSearchUrl('Malappuram, Kerala');
  assert.equal(
    url,
    'https://www.google.com/maps/search/?api=1&query=Malappuram%2C%20Kerala'
  );
});

test('content guardrails: origin claims, banned words, and exact copy compliance', () => {
  assert.equal(SHINGLES_BRANDS.length, 2);
  assert.equal(SHINGLES_BRANDS[0].id, 'crocotile');
  assert.equal(SHINGLES_BRANDS[1].id, 'tork');

  const crocotile = SHINGLES_BRANDS.find((b) => b.id === 'crocotile');
  const tork = SHINGLES_BRANDS.find((b) => b.id === 'tork');

  assert.equal(crocotile?.origin, 'American');
  assert.equal(tork?.origin, 'Russian');

  assert.equal(STONE_COATED_BENEFITS.length, 4);
  assert.equal(STONE_COATED_NOTE, 'Coated screws are available.');
  assert.equal(HOW_WE_WORK_STEPS.length, 4);
  assert.equal(OFFICES_DATA.length, 2);

  // Verify no banned words ("certified", "authorised", "authorized", "cheap", "affordable", "best price", "low cost")
  const allText = JSON.stringify({
    SHINGLES_BRANDS,
    STONE_COATED_BENEFITS,
    STONE_COATED_NOTE,
    HOW_WE_WORK_STEPS,
    OFFICES_DATA,
  }).toLowerCase();

  for (const banned of [
    'certified',
    'authorised',
    'authorized',
    'cheap',
    'affordable',
    'best price',
    'low cost',
    'manufacture',
    'manufactured by us',
    'made by us',
    'we build our shingles',
    'our factory',
    'our products',
  ]) {
    assert.equal(
      allText.includes(banned),
      false,
      `Content must not contain banned term: ${banned}`
    );
  }
});
