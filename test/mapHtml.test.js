const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { loadEsm } = require('./helpers/loadEsm');

describe('clinic map page', () => {
  const { clinicMapEmbedHtml } = loadEsm('src/lib/patientClinic.js');
  // Runs the page script with a fake map library and reports whether injected code ran.
  function run(html) {
    const seen = { alerts: 0, popup: '' };
    const chain = { setView: () => chain, addTo: () => chain, bindPopup: (t) => ((seen.popup = t), chain), invalidateSize() {} };
    const L = { map: () => chain, tileLayer: () => chain, divIcon: () => ({}), marker: () => chain };
    vm.runInNewContext(script(html), { L, alert: () => (seen.alerts += 1), setTimeout: () => {} });
    return seen;
  }
  const script = (html) => html.split('<script>')[1].split('</script>')[0];

  it('stays valid JavaScript whatever the clinic name contains', () => {
    const names = ["Evil'); alert(1);//", 'back\\slash', 'line\nbreak', '</script><script>alert(1)</script>', '`${1+1}`', '\u2028x'];
    for (const name of names) {
      const html = clinicMapEmbedHtml({ name, city: name, lat: 25, lng: 55 });
      assert.doesNotThrow(() => new vm.Script(script(html)), JSON.stringify(name));
      assert.equal(html.split('<script').length, 3, 'no extra script tag: ' + JSON.stringify(name));
      assert.equal(run(html).alerts, 0, 'ran injected code: ' + JSON.stringify(name));
    }
  });

  it('turns bad coordinates into the default instead of code', () => {
    const html = clinicMapEmbedHtml({ lat: '1);alert(1);(', lng: 'x' });
    assert.ok(!html.includes('alert(1)'));
    assert.doesNotThrow(() => new vm.Script(script(html)));
  });
});
