const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/shared/engine');

const TL = (x) => Math.round(x * 100);

// ornek/senaryo.py ile aynı senaryo
function senaryo() {
  return {
    istinafEdenId: 'A',
    kisiler: [
      { id: 'A', ad: 'A', iban: 'TR1', icra: { var: true, daire: 'X İcra', iban: 'TR9', borc: TL(40000) } },
      { id: 'B', ad: 'B', olu: true, mirascilar: [{ kisiId: 'C', oran: '1/2' }, { kisiId: 'D', oran: '1/2' }] },
      { id: 'C', ad: 'C', iban: 'TR2', veraset: TL(2000) },
      { id: 'D', ad: 'D', veraset: TL(3000), icra: { var: true, daire: 'Y İcra', iban: 'TR8', borc: TL(500000) } },
      { id: 'E', ad: 'E' },
    ],
    kalemler: [
      { id: 'K1', tur: 'tasinmaz', tanim: 'K1', bedel: TL(1000000), kdvOrani: 20, aliciTip: 'paydas', aliciId: 'C',
        paylar: [{ kisiId: 'A', oran: '1/2' }, { kisiId: 'B', oran: '1/4' }, { kisiId: 'C', oran: '1/4' }] },
      { id: 'K2', tur: 'arac', tanim: 'K2', bedel: TL(200000), kdvOrani: 20, aliciTip: 'harici', aliciAd: 'Z',
        paylar: [{ kisiId: 'A', oran: '1/3' }, { kisiId: 'B', oran: '1/6' }, { kisiId: 'C', oran: '1/6' }, { kisiId: 'E', oran: '1/3' }] },
    ],
    masraflar: { ilam: TL(5000), mahkemeVekalet: TL(30000), memurlukVekalet: TL(20000), yargilama: 450055, memurlukMasraf: 200033, onama: TL(3000) },
  };
}

test('örnek senaryo – senaryo.py ile aynı sonuç', () => {
  const r = E.hesapla(senaryo(), {});
  assert.deepStrictEqual(r.hatalar, []);
  assert.ok(r.kontrol);
  const k = Object.fromEntries(r.kisiler.map((x) => [x.id, x]));
  assert.strictEqual(E.fmtTL(k.A.net), '484.624,58');
  assert.strictEqual(E.fmtTL(k.C.net), '401.218,44');
  assert.strictEqual(E.fmtTL(k.D.icraya), '128.906,16');
  assert.strictEqual(k.D.net, 0);
  assert.strictEqual(E.fmtTL(k.E.net), '63.249,94');
  assert.strictEqual(E.fmtTL(k.D.brut), '141.666,68'); // kuruş farkı en küçük paya
  assert.strictEqual(k.C.tapu, 0); // alıcı kendi payına tapu harcı ödemez
  const [k1, k2] = r.kalemler;
  assert.strictEqual(E.fmtTL(k1.kdv), '125.000,00');
  assert.strictEqual(E.fmtTL(k1.damga), '5.690,00'); // muafiyetsiz
  assert.strictEqual(E.fmtTL(k2.damga), '1.138,00');
  assert.strictEqual(k2.tapuHarci, 0); // araçta tapu harcı yok
});

test('pay toplamı 1 değilse hata', () => {
  const d = senaryo();
  d.kalemler[0].paylar[0].oran = '1/3';
  const r = E.hesapla(d, {});
  assert.ok(r.hatalar.some((h) => h.includes('pay toplamı')));
});

test('TL ayrıştırma ve biçim', () => {
  assert.strictEqual(E.parseTL('1.234.567,89'), 123456789);
  assert.strictEqual(E.parseTL('1000'), 100000);
  assert.strictEqual(E.parseTL('1.000'), 100000);
  assert.strictEqual(E.parseTL('12.5'), 1250);
  assert.strictEqual(E.parseTL('abc'), null);
  assert.strictEqual(E.fmtTL(-1234), '-12,34');
});
