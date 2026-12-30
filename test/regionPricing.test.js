const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadEsm } = require('./helpers/loadEsm');

function fresh() {
  return loadEsm('src/lib/regionPricing.js');
}

describe('region names', () => {
  const { normalizeRegionKey } = fresh();
  it('maps common spellings to the five regions', () => {
    const cases = {
      uae: 'UAE', 'United Arab Emirates': 'UAE', Dubai: 'UAE',
      KSA: 'KSA', 'Saudi Arabia': 'KSA',
      Oman: 'Oman', OM: 'Oman',
      Pakistan: 'Pakistan', Lahore: 'Pakistan', Islamabad: 'Pakistan', PK: 'Pakistan',
      USA: 'USA', 'United States': 'USA', US: 'USA',
    };
    for (const [input, expected] of Object.entries(cases)) assert.equal(normalizeRegionKey(input), expected, input);
  });
  it('falls back to UAE for empty or unknown input', () => {
    for (const input of ['', null, undefined, 'Atlantis']) assert.equal(normalizeRegionKey(input), 'UAE');
  });
});

describe('prices shown to patients', () => {
  it('uses the offline factors before the server has answered', () => {
    const { formatRegionPrice } = fresh();
    assert.equal(formatRegionPrice(1000, 'UAE').priceLabel, 'AED 1,000 Per Session');
    assert.equal(formatRegionPrice(1000, 'KSA').price, 1050);
    assert.equal(formatRegionPrice(1000, 'Oman').price, 100);
    assert.equal(formatRegionPrice(1000, 'Pakistan').price, 75000);
    assert.equal(formatRegionPrice(1000, 'USA').price, 270);
    assert.equal(formatRegionPrice(1000, 'USA').currency, 'USD');
  });

  it('takes live factors from the server catalog', () => {
    const { setRegionPricing, formatRegionPrice, regionPriceFactor } = fresh();
    setRegionPricing([{ key: 'KSA', currency: 'SAR', factor: 1.2 }]);
    assert.equal(regionPriceFactor('KSA'), 1.2);
    assert.equal(formatRegionPrice(1000, 'Saudi Arabia').price, 1200);
  });

  it('ignores a bad catalog instead of breaking prices', () => {
    const { setRegionPricing, formatRegionPrice } = fresh();
    setRegionPricing(null);
    setRegionPricing([]);
    setRegionPricing([{ key: 'Oman', factor: 'abc' }, null, {}]);
    assert.equal(formatRegionPrice(1000, 'Oman').price, 100);
  });

  it('gives a missing price a sensible default instead of NaN', () => {
    const { formatRegionPrice } = fresh();
    const price = formatRegionPrice(undefined, 'UAE');
    assert.equal(price.price, 500);
    assert.ok(!price.priceLabel.includes('NaN'));
  });

  it('re-prices an appointment for the clinic\'s region', () => {
    const { localizeAppointmentForRegion } = fresh();
    const apt = localizeAppointmentForRegion({ treatment: 'Hair PRP', basePrice: 800, unit: 'Per Session' }, 'Pakistan');
    assert.equal(apt.price, 60000);
    assert.equal(apt.currency, 'PKR');
    assert.equal(apt.treatment, 'Hair PRP');
    assert.equal(localizeAppointmentForRegion(null, 'UAE'), null);
  });
});
