/*
 * Paylaştırma hesap motoru.
 * Hem Electron ana süreçte (Node) hem arayüzde (tarayıcı) çalışır.
 *
 * Tüm para tutarları tam sayı KURUŞ olarak tutulur (1 TL = 100).
 * Paylar ve oranlar BigInt tabanlı kesirle (Kesir) hesaplanır; ondalık hata olmaz.
 *
 * Hesap sırası (PLAN.md):
 *   brüt -> ortak masraf -> tapu harcı -> onama harcı -> veraset vergisi -> icra borcu -> net
 * Yuvarlama farkı (kuruş) en küçük paya eklenir.
 * KDV ve damga vergisi sadece bilgi amaçlıdır, paylaştırmadan düşülmez.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Engine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ------------------------------------------------------------------ Kesir
  function gcd(a, b) {
    a = a < 0n ? -a : a;
    b = b < 0n ? -b : b;
    while (b) [a, b] = [b, a % b];
    return a;
  }

  class Kesir {
    constructor(n, d = 1n) {
      n = BigInt(n);
      d = BigInt(d);
      if (d === 0n) throw new Error('Payda sıfır olamaz');
      if (d < 0n) { n = -n; d = -d; }
      const g = gcd(n, d) || 1n;
      this.n = n / g;
      this.d = d / g;
    }
    add(o) { return new Kesir(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { return new Kesir(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { return new Kesir(this.n * o.n, this.d * o.d); }
    div(o) { return new Kesir(this.n * o.d, this.d * o.n); }
    cmp(o) { const x = this.n * o.d - o.n * this.d; return x < 0n ? -1 : x > 0n ? 1 : 0; }
    isZero() { return this.n === 0n; }
    isOne() { return this.n === this.d; }
    toString() { return this.d === 1n ? String(this.n) : `${this.n}/${this.d}`; }
    toNumber() { return Number(this.n) / Number(this.d); }
    /** tutar × kesir, aşağı yuvarlanmış (tutar >= 0) */
    asagi(tutar) { return Number((BigInt(tutar) * this.n) / this.d); }
    /** tutar × kesir, yarım yukarı yuvarlanmış (tutar >= 0) */
    yuvarla(tutar) { return Number((BigInt(tutar) * this.n * 2n + this.d) / (2n * this.d)); }
  }
  const SIFIR = () => new Kesir(0);
  const BIR = () => new Kesir(1);

  // ------------------------------------------------------------ Ayrıştırma
  /** "1/4", "1", " 3 / 8 " -> Kesir; geçersizse null */
  function parsePay(s) {
    if (s == null) return null;
    const m = String(s).trim().match(/^(\d+)\s*(?:\/\s*(\d+))?$/);
    if (!m) return null;
    const d = m[2] === undefined ? 1n : BigInt(m[2]);
    if (d === 0n) return null;
    return new Kesir(BigInt(m[1]), d);
  }

  /** "5,69" veya "5.69" -> Kesir; geçersizse null */
  function parseOndalik(s) {
    if (s == null) return null;
    const t = String(s).trim().replace(',', '.');
    const m = t.match(/^(\d+)(?:\.(\d+))?$/);
    if (!m) return null;
    const ond = m[2] || '';
    return new Kesir(BigInt(m[1] + ond), 10n ** BigInt(ond.length));
  }

  /** "1.234.567,89" / "1234567.89" / "1.000" -> kuruş (number); geçersizse null */
  function parseTL(s) {
    if (s == null) return null;
    let t = String(s).replace(/[\s₺]|TL/gi, '');
    if (t === '') return 0;
    let neg = false;
    if (t.startsWith('-')) { neg = true; t = t.slice(1); }
    let tam, ond = '';
    if (t.includes(',')) {
      const p = t.split(',');
      if (p.length !== 2) return null;
      tam = p[0].replace(/\./g, '');
      ond = p[1];
    } else {
      const p = t.split('.');
      if (p.length === 2 && p[1].length > 0 && p[1].length <= 2) { tam = p[0]; ond = p[1]; }
      else tam = p.join('');
    }
    if (!/^\d+$/.test(tam) || !/^\d*$/.test(ond)) return null;
    ond = (ond + '00');
    let kurus = Number(tam) * 100 + Number(ond.slice(0, 2));
    if (Number(ond[2] || 0) >= 5) kurus += 1;
    return neg ? -kurus : kurus;
  }

  /** kuruş -> "1.234.567,89" */
  function fmtTL(k) {
    k = Math.round(Number(k) || 0);
    const neg = k < 0;
    k = Math.abs(k);
    const tam = String(Math.floor(k / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '-' : '') + tam + ',' + String(k % 100).padStart(2, '0');
  }

  // ------------------------------------------------------------- Dağıtım
  /**
   * toplam kuruşu oranlara göre böl. Her pay aşağı yuvarlanır,
   * artan kuruş EN KÜÇÜK orana eklenir (eşitlikte ilk sıradakine).
   * @param {number} toplam
   * @param {Map<string,Kesir>} oranlar
   * @returns {Map<string,number>}
   */
  function dagit(toplam, oranlar) {
    const sonuc = new Map();
    if (!oranlar.size) return sonuc;
    let dagitilan = 0;
    let enKucuk = null;
    for (const [id, o] of oranlar) {
      const v = o.asagi(toplam);
      sonuc.set(id, v);
      dagitilan += v;
      if (enKucuk === null || o.cmp(oranlar.get(enKucuk)) < 0) enKucuk = id;
    }
    const fark = toplam - dagitilan;
    if (fark) sonuc.set(enKucuk, sonuc.get(enKucuk) + fark);
    return sonuc;
  }

  // ----------------------------------------------------------- Varsayılan
  const VARSAYILAN_AYAR = {
    tapuHarciYuzde: '2',
    damgaBinde: '5,69',
    kdvOranlari: [0, 1, 8, 10, 18, 20],
  };

  const MASRAF_KALEMLERI = [
    ['ilam', 'İlam harcı'],
    ['mahkemeVekalet', 'Mahkeme vekâlet ücreti'],
    ['memurlukVekalet', 'Satış memurluğu vekâlet ücreti'],
    ['yargilama', 'Mahkeme yargılama masrafı'],
    ['memurlukMasraf', 'Satış memurluğu masrafları'],
  ];

  // --------------------------------------------------------------- Hesap
  function hesapla(dosya, ayar) {
    ayar = Object.assign({}, VARSAYILAN_AYAR, ayar || {});
    const hatalar = [];
    const uyarilar = [];
    const kisiler = dosya.kisiler || [];
    const kalemler = dosya.kalemler || [];
    const masraflar = dosya.masraflar || {};
    const kisiMap = new Map(kisiler.map((k) => [k.id, k]));
    const ad = (id) => (kisiMap.get(id) || {}).ad || '(tanımsız kişi)';

    const tapuOran = (parseOndalik(ayar.tapuHarciYuzde) || SIFIR()).div(new Kesir(100));
    const damgaOran = (parseOndalik(ayar.damgaBinde) || SIFIR()).div(new Kesir(1000));

    // Mirasçı pay toplamı kontrolü
    for (const k of kisiler) {
      if (!k.olu) continue;
      const ms = (k.mirascilar || []).filter((m) => m.kisiId);
      if (!ms.length) { hatalar.push(`${k.ad || 'Ölen paydaş'}: mirasçı girilmemiş.`); continue; }
      let t = SIFIR();
      let gecersiz = false;
      for (const m of ms) {
        const f = parsePay(m.oran);
        if (!f) { gecersiz = true; continue; }
        t = t.add(f);
      }
      if (gecersiz) hatalar.push(`${k.ad}: geçersiz mirasçı payı var.`);
      else if (!t.isOne()) hatalar.push(`${k.ad}: mirasçı payları toplamı ${t} (1 olmalı).`);
    }

    /** payı ölü kişiler üzerinden mirasçılara yayar */
    function yay(kisiId, oran, hedef, kaynak, yol, etiket) {
      const k = kisiMap.get(kisiId);
      if (!k) { hatalar.push('Pay tablosunda tanımsız kişi var.'); return; }
      if (k.olu) {
        if (yol.includes(kisiId)) { hatalar.push(`${k.ad}: döngüsel mirasçılık.`); return; }
        for (const m of (k.mirascilar || [])) {
          const f = parsePay(m.oran);
          if (!f || !m.kisiId) continue;
          yay(m.kisiId, oran.mul(f), hedef, kaynak, yol.concat(kisiId), `${k.ad} mirasından`);
        }
        return;
      }
      hedef.set(kisiId, (hedef.get(kisiId) || SIFIR()).add(oran));
      if (!kaynak.has(kisiId)) kaynak.set(kisiId, []);
      kaynak.get(kisiId).push({ aciklama: etiket, oran: oran.toString() });
    }

    // ---- Kalemler
    const kalemSonuc = [];
    for (const kl of kalemler) {
      const tanim = kl.tanim || '(adsız kalem)';
      const etkin = new Map();
      const kaynak = new Map();
      let toplamPay = SIFIR();
      for (const p of (kl.paylar || [])) {
        const f = parsePay(p.oran);
        if (!p.kisiId) continue;
        if (!f) { hatalar.push(`${tanim}: ${ad(p.kisiId)} için geçersiz pay "${p.oran}".`); continue; }
        toplamPay = toplamPay.add(f);
        yay(p.kisiId, f, etkin, kaynak, [], 'Asıl pay');
      }
      if (!(kl.paylar || []).length) hatalar.push(`${tanim}: pay tablosu boş.`);
      else if (!toplamPay.isOne()) hatalar.push(`${tanim}: pay toplamı ${toplamPay} (1 olmalı).`);
      const bedel = Math.max(0, Number(kl.bedel) || 0);
      if (!bedel) uyarilar.push(`${tanim}: ihale bedeli girilmemiş.`);

      const brut = dagit(bedel, etkin);
      const aliciId = kl.aliciTip === 'paydas' ? kl.aliciId : null;
      if (kl.aliciTip === 'paydas' && !aliciId) uyarilar.push(`${tanim}: alıcı paydaş seçilmemiş.`);
      if (aliciId && kisiMap.get(aliciId) && kisiMap.get(aliciId).olu) hatalar.push(`${tanim}: ölen kişi alıcı olamaz.`);
      const aliciPayi = aliciId ? (etkin.get(aliciId) || SIFIR()) : SIFIR();
      if (aliciId && aliciPayi.isZero()) uyarilar.push(`${tanim}: alıcı (${ad(aliciId)}) bu kalemde paydaş değil.`);

      // Tapu harcı: sadece taşınmaz; alıcı paydaş kendi payına ödemez
      const tapu = new Map();
      let tapuHarci = 0;
      if (kl.tur === 'tasinmaz') {
        tapuHarci = tapuOran.yuvarla(bedel);
        for (const [id, o] of etkin) tapu.set(id, id === aliciId ? 0 : o.asagi(tapuHarci));
      }
      let tapuTahsil = 0;
      for (const v of tapu.values()) tapuTahsil += v;

      // KDV / damga: bilgi amaçlı
      const kdvOrani = Number(kl.kdvOrani) || 0;
      const kdvMatrahOran = BIR().sub(aliciPayi);
      const kdvMatrah = kdvMatrahOran.yuvarla(bedel);
      const kdv = new Kesir(kdvOrani, 100).yuvarla(kdvMatrah);
      const damga = damgaOran.yuvarla(bedel);

      kalemSonuc.push({
        id: kl.id, tur: kl.tur, tanim, bedel,
        aliciAd: aliciId ? ad(aliciId) : (kl.aliciAd || ''),
        aliciPaydas: !!aliciId, aliciPayi: aliciPayi.toString(),
        etkin, kaynak, brut, tapu, tapuHarci, tapuTahsil,
        kdvOrani, kdvMatrah, kdv, damga, kdvMuafPay: aliciPayi.toString(),
        toplamPay: toplamPay.toString(),
      });
    }

    // ---- Kişiler (sadece hak sahibi, sağ kişiler)
    const ids = [];
    for (const k of kisiler) if (kalemSonuc.some((s) => s.etkin.has(k.id))) ids.push(k.id);

    const brutTop = new Map(ids.map((id) => [id, kalemSonuc.reduce((t, s) => t + (s.brut.get(id) || 0), 0)]));
    const genelBrut = [...brutTop.values()].reduce((a, b) => a + b, 0);

    const ortakToplam = MASRAF_KALEMLERI.reduce((t, [k]) => t + Math.max(0, Number(masraflar[k]) || 0), 0);
    const masrafOran = new Map(ids.map((id) => [id, genelBrut ? new Kesir(brutTop.get(id), genelBrut) : SIFIR()]));
    const masraf = genelBrut ? dagit(ortakToplam, masrafOran) : new Map();
    if (!genelBrut && ortakToplam) hatalar.push('Ortak masraf var ama dağıtılacak brüt bedel yok.');

    const onamaTutar = Math.max(0, Number(masraflar.onama) || 0);
    if (onamaTutar && !dosya.istinafEdenId) hatalar.push('Onama harcı girilmiş ama istinaf eden seçilmemiş.');
    if (onamaTutar && dosya.istinafEdenId && !ids.includes(dosya.istinafEdenId)) hatalar.push('İstinaf eden kişinin bu dosyada payı yok.');

    const sonucKisiler = ids.map((id) => {
      const k = kisiMap.get(id);
      const brut = brutTop.get(id);
      const m = masraf.get(id) || 0;
      const tapu = kalemSonuc.reduce((t, s) => t + (s.tapu.get(id) || 0), 0);
      const onama = id === dosya.istinafEdenId ? onamaTutar : 0;
      const veraset = Math.max(0, Number(k.veraset) || 0);
      const once = brut - m - tapu - onama - veraset;
      const icraVar = !!(k.icra && k.icra.var);
      const borc = icraVar ? Math.max(0, Number(k.icra.borc) || 0) : 0;
      const icraya = icraVar ? Math.min(borc, Math.max(once, 0)) : 0;
      const net = once - icraya;
      if (net < 0) uyarilar.push(`${k.ad}: kesintiler payını aşıyor (net ${fmtTL(net)} TL).`);
      if (icraVar && !(k.icra.iban || '').trim()) uyarilar.push(`${k.ad}: icra dairesi IBAN'ı girilmemiş.`);
      if (icraVar && !(k.icra.daire || '').trim()) uyarilar.push(`${k.ad}: icra dairesi adı girilmemiş.`);
      if (net > 0 && !(k.iban || '').trim()) uyarilar.push(`${k.ad}: IBAN yok, bankadan hesap açılması istenecek.`);
      return {
        id, ad: k.ad, tc: k.tc || '', iban: k.iban || '',
        kalemler: kalemSonuc.filter((s) => s.etkin.has(id)).map((s) => ({
          kalemId: s.id, tanim: s.tanim, tur: s.tur, bedel: s.bedel,
          pay: s.etkin.get(id).toString(), kaynak: s.kaynak.get(id) || [],
          brut: s.brut.get(id) || 0, tapu: s.tapu.get(id) || 0, alici: s.aliciPaydas && s.aliciAd === k.ad,
        })),
        brut, masraf: m, masrafOran: masrafOran.get(id).toString(), tapu, onama, veraset, once,
        icra: icraVar ? Object.assign({}, k.icra, { borc }) : null, icraya, net,
        ibanYok: net > 0 && !(k.iban || '').trim(),
      };
    });

    const top = (f) => sonucKisiler.reduce((t, k) => t + k[f], 0);
    const toplam = {
      bedel: kalemSonuc.reduce((t, s) => t + s.bedel, 0),
      brut: genelBrut, masraf: top('masraf'), tapu: top('tapu'), onama: top('onama'),
      veraset: top('veraset'), icraya: top('icraya'), net: top('net'),
      kdv: kalemSonuc.reduce((t, s) => t + s.kdv, 0),
      damga: kalemSonuc.reduce((t, s) => t + s.damga, 0),
      ortakMasraf: ortakToplam,
    };
    toplam.kesinti = toplam.masraf + toplam.tapu + toplam.onama + toplam.veraset;
    const kontrol = toplam.brut === toplam.net + toplam.icraya + toplam.kesinti
      && toplam.brut === toplam.bedel && toplam.masraf === ortakToplam;

    // Map'leri dışarıya düz nesne olarak ver
    const kalemlerDuz = kalemSonuc.map((s) => ({
      id: s.id, tur: s.tur, tanim: s.tanim, bedel: s.bedel, aliciAd: s.aliciAd, aliciPaydas: s.aliciPaydas,
      aliciPayi: s.aliciPayi, tapuHarci: s.tapuHarci, tapuTahsil: s.tapuTahsil, kdvOrani: s.kdvOrani,
      kdvMatrah: s.kdvMatrah, kdv: s.kdv, damga: s.damga, toplamPay: s.toplamPay,
      paylar: [...s.etkin].map(([id, o]) => ({ kisiId: id, ad: ad(id), pay: o.toString(), brut: s.brut.get(id) || 0, tapu: s.tapu.get(id) || 0 })),
    }));

    return { kalemler: kalemlerDuz, kisiler: sonucKisiler, toplam, kontrol, hatalar, uyarilar,
      oranlar: { tapuYuzde: ayar.tapuHarciYuzde, damgaBinde: ayar.damgaBinde } };
  }

  return { Kesir, parsePay, parseOndalik, parseTL, fmtTL, dagit, hesapla, VARSAYILAN_AYAR, MASRAF_KALEMLERI };
});
