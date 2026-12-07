/* global Engine, Belgeler, api */
'use strict';

const E = Engine;
const B = Belgeler;
const esc = B.esc;
const $ = (s, k = document) => k.querySelector(s);

// =================================================================== DURUM
const S = {
  gorunum: 'dosyalar', // dosyalar | dosya | ayarlar
  sekme: 'dosya',
  ayar: {},
  liste: [],
  arama: '',
  dosya: null,
  sonuc: null,
  secilenCikti: 'cetvel',
  secilenKisi: null,
  kayitZamanlayici: null,
  ayarZamanlayici: null,
};

const TEMALAR = [
  ['gece', 'Gece', ['#0b0e1a', '#7c8cff', '#b06bff']],
  ['grafit', 'Grafit', ['#121212', '#f5a524', '#ff7a45']],
  ['okyanus', 'Okyanus', ['#04161f', '#22d3ee', '#3b82f6']],
  ['bordo', 'Bordo', ['#170a0e', '#e4566f', '#d4a24c']],
  ['zumrut', 'Zümrüt', ['#06140f', '#34d399', '#a3e635']],
  ['gunduz', 'Gündüz', ['#eef1f8', '#4f5df5', '#9b5cf6']],
  ['kum', 'Kum', ['#f6f1e7', '#b7791f', '#c2410c']],
];

const SEKMELER = [
  ['dosya', 'Dosya'], ['kisiler', 'Hak Sahipleri'], ['kalemler', 'Taşınmaz / Araç'],
  ['masraflar', 'Masraflar'], ['onizleme', 'Hesap'], ['cikti', 'Çıktılar'],
];

// =================================================================== İKON
const IK = {
  klasor: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  ayar: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  arti: '<path d="M12 5v14M5 12h14"/>',
  sil: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  ara: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  geri: '<path d="M15 18l-6-6 6-6"/>',
  pdf: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>',
  kilit: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  acik: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
  ok: '<path d="M20 6L9 17l-5-5"/>',
  uyari: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
  kopya: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  kisi: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  bina: '<path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/>',
  yedek: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
};
const ikon = (a, b = 16) => `<svg width="${b}" height="${b}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IK[a]}</svg>`;

// ============================================================== YARDIMCI
const yeniId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const bugunISO = () => new Date().toISOString().slice(0, 10);
const tl = (k) => E.fmtTL(k);
const tlGirdi = (k) => (k ? E.fmtTL(k) : '');
const ibanGecerli = (s) => !s || /^TR\d{24}$/.test(String(s).replace(/\s/g, '').toUpperCase());

function yolAl(o, yol) { return yol.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o); }
function yolYaz(o, yol, v) {
  const p = yol.split('.');
  let a = o;
  for (let i = 0; i < p.length - 1; i++) {
    if (a[p[i]] == null || typeof a[p[i]] !== 'object') a[p[i]] = /^\d+$/.test(p[i + 1]) ? [] : {};
    a = a[p[i]];
  }
  a[p[p.length - 1]] = v;
}

function bildir(mesaj, tur = 'iyi') {
  const d = document.createElement('div');
  d.className = `bildirim ${tur}`;
  d.innerHTML = `${ikon(tur === 'hata' ? 'uyari' : 'ok')} ${esc(mesaj)}`;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 3200);
}

function bosDosya() {
  return {
    id: yeniId(), esasNo: '', satisTarihi: bugunISO(), durum: 'taslak', istinafEdenId: '', hesapAcmaSayi: '',
    kisiler: [], kalemler: [],
    masraflar: { ilam: 0, mahkemeVekalet: 0, memurlukVekalet: 0, yargilama: 0, memurlukMasraf: 0, onama: 0 },
  };
}

const kisiAdi = (id) => ((S.dosya.kisiler.find((k) => k.id === id) || {}).ad || '(isimsiz)');
function kisiSecenekleri(secili, { sadeceSag = false, haric = null, bos = 'Seçiniz…' } = {}) {
  let h = `<option value="">${bos}</option>`;
  for (const k of S.dosya.kisiler) {
    if (sadeceSag && k.olu) continue;
    if (k.id === haric) continue;
    h += `<option value="${k.id}" ${k.id === secili ? 'selected' : ''}>${esc(k.ad || '(isimsiz)')}${k.olu ? ' (ölü)' : ''}</option>`;
  }
  return h;
}

// =========================================================== ALAN ÜRETİCİ
function alan(etiket, yol, { tip = 'metin', yer = '', ek = '', kok = 'd' } = {}) {
  const v = yolAl(kok === 'd' ? S.dosya : S.ayar, yol);
  let deger = v == null ? '' : v;
  let sinif = 'girdi';
  if (tip === 'tl') { deger = tlGirdi(v); sinif += ' tl'; }
  if (tip === 'iban' && !ibanGecerli(v)) sinif += ' gecersiz';
  const tur = tip === 'tarih' ? 'date' : 'text';
  return `<div class="alan">${etiket ? `<label>${etiket}</label>` : ''}
<input class="${sinif}" type="${tur}" data-${kok}="${yol}" data-t="${tip}" value="${esc(deger)}" placeholder="${esc(yer)}" ${ek} spellcheck="false"></div>`;
}

// ================================================================ ÇERÇEVE
function temaUygula(t) {
  document.documentElement.dataset.tema = t;
  $('#temaSecici').innerHTML = TEMALAR.map(([id, ad, r]) =>
    `<button class="tema-nokta ${id === t ? 'secili' : ''}" data-tema-sec="${id}" title="${ad}" style="background:linear-gradient(135deg,${r[1]},${r[2]})"></button>`).join('');
}

function yanCiz() {
  const aktif = (g) => (S.gorunum === g || (g === 'dosyalar' && S.gorunum === 'dosya') ? 'aktif' : '');
  $('#yan').innerHTML = `<div class="yan-baslik">Menü</div>
<div class="yan-oge ${aktif('dosyalar')}" data-git="dosyalar">${ikon('klasor', 18)} Dosyalar</div>
<div class="yan-oge ${aktif('ayarlar')}" data-git="ayarlar">${ikon('ayar', 18)} Ayarlar</div>
<div class="yan-alt">${esc((S.ayar.memur || {}).ad || 'Satış memuru tanımlı değil')}<br>${esc((S.ayar.mahkeme || {}).adi || '')}</div>`;
}

function ciz() {
  yanCiz();
  const ic = $('#icerik');
  if (S.gorunum === 'dosyalar') ic.innerHTML = dosyalarCiz();
  else if (S.gorunum === 'ayarlar') ic.innerHTML = ayarlarCiz();
  else ic.innerHTML = editorCiz();
  ic.firstElementChild && ic.firstElementChild.classList.add('sayfa-gecis');
  if (S.gorunum === 'dosya' && S.sekme === 'cikti') onizlemeYenile();
}

// ============================================================== DOSYALAR
function dosyalarCiz() {
  const q = S.arama.toLocaleLowerCase('tr');
  const l = S.liste.filter((d) => !q || (d.esasNo || '').toLocaleLowerCase('tr').includes(q));
  let h = `<div><div class="ust-satir"><div><h1>Dosyalar</h1><div class="alt-yazi">İzale-i şuyu satış dosyaları ve paylaştırma işlemleri</div></div>
<div class="bosluk"></div>
<div class="arama">${ikon('ara')}<input class="girdi" id="arama" placeholder="Esas no ile ara…" value="${esc(S.arama)}"></div>
<button class="dugme ana" data-a="yeniDosya">${ikon('arti')} Yeni Dosya</button></div>`;
  if (!S.liste.length) {
    h += `<div class="kart bos-durum"><div class="buyuk-ikon">${ikon('klasor', 34)}</div><h2>Henüz dosya yok</h2>
<p>İlk paylaştırma dosyanızı oluşturarak başlayın.</p><button class="dugme ana" data-a="yeniDosya">${ikon('arti')} Yeni Dosya</button></div>`;
  } else {
    h += '<div class="dosya-izgara">';
    for (const d of l) {
      h += `<div class="kart dosya-kart" data-ac="${d.id}">
<button class="ikon-dugme sil" data-a="dosyaSil" data-id="${d.id}" data-esas="${esc(d.esasNo)}" title="Sil">${ikon('sil')}</button>
<div class="esas">${esc(d.esasNo || 'Esas no girilmemiş')}</div>
<div style="margin-top:6px">${d.durum === 'kesin' ? `<span class="rozet iyi">${ikon('kilit', 12)} Kesinleşti</span>` : '<span class="rozet uyari">Taslak</span>'}</div>
<div class="tutar">${tl(d.bedel)} ₺</div>
<div class="meta"><span>${d.kalemSayisi} kalem</span><span>${d.kisiSayisi} kişi</span><span>${d.satisTarihi ? new Date(d.satisTarihi).toLocaleDateString('tr-TR') : ''}</span></div></div>`;
    }
    h += '</div>';
  }
  return h + '</div>';
}

// ================================================================ EDİTÖR
function hesapla() { S.sonuc = E.hesapla(S.dosya, ayarHesap()); }
function ayarHesap() {
  return { tapuHarciYuzde: S.ayar.tapuHarciYuzde || E.VARSAYILAN_AYAR.tapuHarciYuzde, damgaBinde: S.ayar.damgaBinde || E.VARSAYILAN_AYAR.damgaBinde };
}

function editorCiz() {
  const d = S.dosya;
  const kilitli = d.durum === 'kesin';
  const r = S.sonuc;
  let h = `<div><div class="ust-satir">
<button class="dugme" data-git="dosyalar">${ikon('geri')} Dosyalar</button>
<div><h1>${esc(d.esasNo || 'Yeni Dosya')}</h1><div class="kayit-durum" id="kayitDurum"><i></i> Kaydedildi</div></div>
<div class="bosluk"></div>
${kilitli ? `<span class="rozet iyi">${ikon('kilit', 12)} Kesinleşti – düzenleme kilitli</span>` : '<span class="rozet uyari">Taslak</span>'}
<button class="dugme" data-a="kesinlestir">${ikon(kilitli ? 'acik' : 'kilit')} ${kilitli ? 'Kilidi Aç' : 'Kesinleştir'}</button></div>
<div class="adimlar">${SEKMELER.map(([id, ad], i) => `<button class="adim ${S.sekme === id ? 'aktif' : ''}" data-sekme="${id}"><b>${i + 1}</b>${ad}${id === 'onizleme' && r.hatalar.length ? '<span class="nokta"></span>' : ''}</button>`).join('')}</div>`;

  if (S.sekme === 'cikti') return h + ciktiCiz() + '</div>';
  h += `<div class="editor"><div><fieldset ${kilitli && S.sekme !== 'onizleme' ? 'disabled' : ''}>`;
  h += ({ dosya: sekmeDosya, kisiler: sekmeKisiler, kalemler: sekmeKalemler, masraflar: sekmeMasraflar, onizleme: sekmeOnizleme })[S.sekme]();
  h += `</fieldset></div><div class="ozet kart" id="ozet">${ozetCiz()}</div></div></div>`;
  return h;
}

function ozetCiz() {
  const r = S.sonuc;
  const t = r.toplam;
  const durum = r.hatalar.length
    ? `<span class="rozet hata">${ikon('uyari', 12)} ${r.hatalar.length} hata</span>`
    : r.kontrol ? `<span class="rozet iyi">${ikon('ok', 12)} Kontrol doğru</span>` : '<span class="rozet hata">Kontrol hatalı</span>';
  return `<div class="kart-baslik"><h2>Özet</h2><div class="bosluk"></div>${durum}</div>
<div style="color:var(--soluk);font-size:12px">Hak sahiplerine net ödenecek</div>
<div class="ozet-buyuk">${tl(t.net)} ₺</div>
<div class="ozet-satir"><span>İhale bedeli toplamı</span><span>${tl(t.bedel)}</span></div>
<div class="ozet-satir"><span>Ortak masraflar</span><span>${tl(t.masraf)}</span></div>
<div class="ozet-satir"><span>Tapu harcı</span><span>${tl(t.tapu)}</span></div>
<div class="ozet-satir"><span>Onama harcı</span><span>${tl(t.onama)}</span></div>
<div class="ozet-satir"><span>Veraset vergisi</span><span>${tl(t.veraset)}</span></div>
<div class="ozet-satir"><span>İcraya gönderilen</span><span>${tl(t.icraya)}</span></div>
<div class="ozet-satir"><span>KDV (bilgi)</span><span>${tl(t.kdv)}</span></div>
<div class="ozet-satir"><span>Damga (bilgi)</span><span>${tl(t.damga)}</span></div>
${r.uyarilar.length ? `<div style="margin-top:10px"><span class="rozet uyari">${r.uyarilar.length} uyarı</span></div>` : ''}`;
}

// --------------------------------------------------------- Sekme: Dosya
function sekmeDosya() {
  return `<div class="kart"><div class="kart-baslik"><h2>Dosya Bilgileri</h2></div>
<div class="izgara i3">${alan('Esas No', 'esasNo', { yer: '2025/12 Satış' })}${alan('Satış (İhale) Tarihi', 'satisTarihi', { tip: 'tarih' })}
<div class="alan"><label>İstinaf Eden (onama harcından sorumlu)</label><select class="girdi" data-d="istinafEdenId" data-t="secim">${kisiSecenekleri(S.dosya.istinafEdenId, { sadeceSag: true, bos: 'Yok' })}</select></div></div></div>
<div class="kart"><div class="kart-baslik"><h2>Nasıl ilerlenir?</h2></div>
<div class="alt-yazi" style="line-height:1.8">1. <b>Hak Sahipleri</b>: paydaşları, ölen paydaşların mirasçılarını, icra borçlarını ve IBAN'ları girin.<br>
2. <b>Taşınmaz / Araç</b>: her kalemin ihale bedelini (KDV hariç), alıcısını, KDV oranını ve pay tablosunu girin.<br>
3. <b>Masraflar</b>: harç, vekâlet ücreti ve masrafları girin.<br>
4. <b>Hesap</b>: paylaştırmayı ve kontrolü inceleyin. 5. <b>Çıktılar</b>: imzalı PDF ve Word taslakları alın.</div></div>`;
}

// ------------------------------------------------------- Sekme: Kişiler
function sekmeKisiler() {
  const d = S.dosya;
  let h = `<div class="ust-satir" style="margin-bottom:14px"><h2 style="margin:0">Hak Sahipleri</h2><div class="bosluk"></div>
<button class="dugme ana" data-a="kisiEkle">${ikon('arti')} Kişi Ekle</button></div>`;
  if (!d.kisiler.length) h += `<div class="kart bos-durum"><div class="buyuk-ikon">${ikon('kisi', 34)}</div><h2>Henüz kişi yok</h2><p>Paydaşları ve mirasçıları ekleyin.</p></div>`;
  d.kisiler.forEach((k, i) => {
    const p = `kisiler.${i}`;
    h += `<div class="liste-kart"><div class="liste-kart-ust"><div class="sira">${i + 1}</div>
<div style="font-weight:600;flex:1">${esc(k.ad || 'Yeni kişi')}</div>
<label class="anahtar"><input type="checkbox" data-d="${p}.olu" data-t="bool" data-yeniden ${k.olu ? 'checked' : ''}><i></i><span>Ölü (mirasçıları var)</span></label>
<button class="ikon-dugme" data-a="kisiSil" data-i="${i}" title="Kişiyi sil">${ikon('sil')}</button></div>
<div class="izgara i3">${alan('Ad Soyad', `${p}.ad`)}${alan('T.C. Kimlik No', `${p}.tc`, { ek: 'maxlength="11"' })}
${k.olu ? '<div></div>' : alan('IBAN (yoksa boş bırakın)', `${p}.iban`, { tip: 'iban', yer: 'TR…' })}</div>`;
    if (k.olu) {
      const mt = (k.mirascilar || []).reduce((t, m) => { const f = E.parsePay(m.oran); return f ? t.add(f) : t; }, new E.Kesir(0));
      h += `<div class="alt-bolum"><div class="alt-bolum-baslik">Mirasçılar <span class="rozet ${mt.isOne() ? 'iyi' : 'hata'}">Toplam ${mt}</span><div class="bosluk"></div>
<button class="dugme kucuk" data-a="mirasciEkle" data-i="${i}">${ikon('arti', 14)} Mirasçı</button></div>`;
      (k.mirascilar || []).forEach((m, j) => {
        h += `<div class="pay-satir"><select class="girdi" data-d="${p}.mirascilar.${j}.kisiId" data-t="secim">${kisiSecenekleri(m.kisiId, { haric: k.id })}</select>
<input class="girdi ${E.parsePay(m.oran) ? '' : 'gecersiz'}" data-d="${p}.mirascilar.${j}.oran" data-t="pay" value="${esc(m.oran || '')}" placeholder="1/2">
<button class="ikon-dugme" data-a="mirasciSil" data-i="${i}" data-j="${j}">${ikon('sil')}</button></div>`;
      });
      h += `<div class="alt-yazi" style="font-size:12px">Mirasçıyı önce kişi olarak ekleyin. Mirasçı aynı zamanda asıl paydaş olabilir.</div></div>`;
    } else {
      h += `<div class="izgara i3" style="margin-top:14px">${alan('Veraset ve intikal vergisi (mirasa konu paydan)', `${p}.veraset`, { tip: 'tl', yer: '0,00' })}<div></div>
<div class="alan"><label>&nbsp;</label><label class="anahtar"><input type="checkbox" data-d="${p}.icra.var" data-t="bool" data-yeniden ${k.icra && k.icra.var ? 'checked' : ''}><i></i><span>Şahsi icra borcu var</span></label></div></div>`;
      if (k.icra && k.icra.var) {
        h += `<div class="alt-bolum"><div class="alt-bolum-baslik">${ikon('bina', 14)} İcra Borcu</div>
<div class="izgara i4">${alan('İcra Dairesi', `${p}.icra.daire`, { yer: 'Ankara 3. İcra' })}${alan('İcra Dosya No', `${p}.icra.dosyaNo`, { yer: '2024/1234 E.' })}
${alan('Borç Tutarı', `${p}.icra.borc`, { tip: 'tl' })}${alan('İcra Dairesi IBAN', `${p}.icra.iban`, { tip: 'iban', yer: 'TR…' })}
${alan('Müzekkere Sayısı', `${p}.icra.sayi`)}${alan('Ödeme Tarihi', `${p}.icra.odemeTarihi`, { tip: 'tarih' })}${alan('Dekont No', `${p}.icra.dekontNo`)}</div></div>`;
      }
    }
    h += '</div>';
  });
  return h;
}

// ------------------------------------------------------ Sekme: Kalemler
function sekmeKalemler() {
  const d = S.dosya;
  const kdvler = E.VARSAYILAN_AYAR.kdvOranlari;
  let h = `<div class="ust-satir" style="margin-bottom:14px"><h2 style="margin:0">Taşınmaz / Araç</h2><div class="bosluk"></div>
<button class="dugme ana" data-a="kalemEkle">${ikon('arti')} Kalem Ekle</button></div>`;
  if (!d.kisiler.length) h += `<div class="mesaj uyari">${ikon('uyari')} Pay tablosu için önce Hak Sahipleri sekmesinden kişileri ekleyin.</div>`;
  if (!d.kalemler.length) h += `<div class="kart bos-durum"><div class="buyuk-ikon">${ikon('bina', 34)}</div><h2>Henüz kalem yok</h2><p>Satışı yapılan taşınmaz ve araçları ekleyin.</p></div>`;
  d.kalemler.forEach((k, i) => {
    const p = `kalemler.${i}`;
    const top = (k.paylar || []).reduce((t, x) => { const f = E.parsePay(x.oran); return f ? t.add(f) : t; }, new E.Kesir(0));
    const rk = S.sonuc.kalemler[i] || {};
    h += `<div class="liste-kart"><div class="liste-kart-ust"><div class="sira">${i + 1}</div>
<div class="segment"><button class="${k.tur === 'tasinmaz' ? 'secili' : ''}" data-a="kalemTur" data-i="${i}" data-v="tasinmaz">Taşınmaz</button><button class="${k.tur === 'arac' ? 'secili' : ''}" data-a="kalemTur" data-i="${i}" data-v="arac">Araç</button></div>
<div class="bosluk"></div><span class="rozet vurgu">KDV ${tl(rk.kdv || 0)} · Damga ${tl(rk.damga || 0)}</span>
<button class="ikon-dugme" data-a="kalemSil" data-i="${i}" title="Kalemi sil">${ikon('sil')}</button></div>
<div class="izgara i4">
<div style="grid-column:span 2">${alan(k.tur === 'arac' ? 'Araç (plaka, marka, model)' : 'Taşınmaz (il/ilçe, mahalle, ada/parsel)', `${p}.tanim`)}</div>
${alan('İhale Bedeli (KDV hariç)', `${p}.bedel`, { tip: 'tl', yer: '0,00' })}
<div class="alan"><label>KDV Oranı</label><select class="girdi" data-d="${p}.kdvOrani" data-t="sayi">${kdvler.map((o) => `<option value="${o}" ${Number(k.kdvOrani) === o ? 'selected' : ''}>%${o}</option>`).join('')}</select></div>
<div class="alan"><label>İhale Alıcısı</label><div class="segment"><button class="${k.aliciTip === 'paydas' ? 'secili' : ''}" data-a="aliciTip" data-i="${i}" data-v="paydas">Paydaş</button><button class="${k.aliciTip !== 'paydas' ? 'secili' : ''}" data-a="aliciTip" data-i="${i}" data-v="harici">Harici</button></div></div>
<div style="grid-column:span 3">${k.aliciTip === 'paydas'
      ? `<div class="alan"><label>Alıcı paydaş (kendi payına tapu harcı ve KDV ödemez)</label><select class="girdi" data-d="${p}.aliciId" data-t="secim">${kisiSecenekleri(k.aliciId, { sadeceSag: true })}</select></div>`
      : alan('Alıcı Adı Soyadı / Unvanı', `${p}.aliciAd`)}</div></div>
<div class="alt-bolum"><div class="alt-bolum-baslik">Pay Tablosu <span class="rozet ${top.isOne() ? 'iyi' : 'hata'}">Toplam ${top}</span><div class="bosluk"></div>
${i > 0 ? `<button class="dugme kucuk" data-a="payKopyala" data-i="${i}">${ikon('kopya', 14)} Önceki kalemden kopyala</button>` : ''}
<button class="dugme kucuk" data-a="payEkle" data-i="${i}">${ikon('arti', 14)} Paydaş</button></div>`;
    (k.paylar || []).forEach((x, j) => {
      h += `<div class="pay-satir"><select class="girdi" data-d="${p}.paylar.${j}.kisiId" data-t="secim">${kisiSecenekleri(x.kisiId)}</select>
<input class="girdi ${E.parsePay(x.oran) ? '' : 'gecersiz'}" data-d="${p}.paylar.${j}.oran" data-t="pay" value="${esc(x.oran || '')}" placeholder="1/4">
<button class="ikon-dugme" data-a="paySil" data-i="${i}" data-j="${j}">${ikon('sil')}</button></div>`;
    });
    h += `<div class="alt-yazi" style="font-size:12px">Payı "pay/payda" olarak yazın (ör. 1/4, 125/2400). Ölen paydaşın payı mirasçılarına otomatik dağıtılır.</div></div></div>`;
  });
  return h;
}

// ----------------------------------------------------- Sekme: Masraflar
function sekmeMasraflar() {
  return `<div class="kart"><div class="kart-baslik"><h2>Ortak Kesintiler</h2><div class="bosluk"></div><span class="rozet vurgu">Toplam brüt hak oranında dağıtılır</span></div>
<div class="izgara i3">${E.MASRAF_KALEMLERI.map(([k, ad]) => alan(ad, `masraflar.${k}`, { tip: 'tl', yer: '0,00' })).join('')}</div></div>
<div class="kart"><div class="kart-baslik"><h2>Onama Harcı</h2><div class="bosluk"></div><span class="rozet vurgu">Sadece istinaf edene yazılır</span></div>
<div class="izgara i3">${alan('Onama Harcı', 'masraflar.onama', { tip: 'tl', yer: '0,00' })}
<div class="alan"><label>İstinaf Eden</label><select class="girdi" data-d="istinafEdenId" data-t="secim">${kisiSecenekleri(S.dosya.istinafEdenId, { sadeceSag: true, bos: 'Yok' })}</select></div></div></div>
<div class="kart"><div class="kart-baslik"><h2>Otomatik Hesaplananlar</h2></div>
<div class="alt-yazi" style="line-height:1.8">Tapu satış harcı (%${esc(ayarHesap().tapuHarciYuzde)}): taşınmazlarda pay oranında; alıcı paydaş kendi payına ödemez.<br>
KDV: alıcı öder, bilgi amaçlı; alıcı paydaş kendi payı oranında ödemez.<br>
Damga vergisi (‰${esc(ayarHesap().damgaBinde)}): alıcı öder, bilgi amaçlı; muafiyet yoktur.<br>
Oranlar Ayarlar bölümünden değiştirilebilir.</div></div>`;
}

// ------------------------------------------------------ Sekme: Önizleme
function sekmeOnizleme() {
  const r = S.sonuc;
  let h = '';
  r.hatalar.forEach((m) => { h += `<div class="mesaj hata">${ikon('uyari')} ${esc(m)}</div>`; });
  r.uyarilar.forEach((m) => { h += `<div class="mesaj uyari">${ikon('uyari')} ${esc(m)}</div>`; });
  if (!r.hatalar.length && r.kontrol) h += `<div class="mesaj iyi">${ikon('ok')} Kontrol doğru: toplam brüt = net + icraya + kesintiler.</div>`;

  h += `<div class="kart"><div class="kart-baslik"><h2>Paylaştırma</h2></div><div class="tablo-kap"><table class="tablo"><tr><th>Hak Sahibi</th>`;
  r.kalemler.forEach((k, i) => { h += `<th class="s" title="${esc(k.tanim)}">${i + 1}. Kalem</th>`; });
  h += `<th class="s">Toplam Brüt</th><th class="s">Ortak Masraf</th><th class="s">Tapu</th><th class="s">Onama</th><th class="s">Veraset</th><th class="s">İcraya</th><th class="s">Net</th></tr>`;
  for (const k of r.kisiler) {
    h += `<tr><td>${esc(k.ad)}${k.ibanYok ? ' <span class="rozet uyari">IBAN yok</span>' : ''}</td>`;
    r.kalemler.forEach((kl) => {
      const x = k.kalemler.find((y) => y.kalemId === kl.id);
      h += `<td class="s">${x ? `${tl(x.brut)}<br><small>${x.pay}</small>` : '–'}</td>`;
    });
    h += `<td class="s">${tl(k.brut)}</td><td class="s">${tl(k.masraf)}</td><td class="s">${tl(k.tapu)}</td><td class="s">${tl(k.onama)}</td><td class="s">${tl(k.veraset)}</td><td class="s">${tl(k.icraya)}</td><td class="s net">${tl(k.net)}</td></tr>`;
  }
  const t = r.toplam;
  h += `<tr class="top"><td>Toplam</td>${r.kalemler.map((k) => `<td class="s">${tl(k.bedel)}</td>`).join('')}<td class="s">${tl(t.brut)}</td><td class="s">${tl(t.masraf)}</td><td class="s">${tl(t.tapu)}</td><td class="s">${tl(t.onama)}</td><td class="s">${tl(t.veraset)}</td><td class="s">${tl(t.icraya)}</td><td class="s">${tl(t.net)}</td></tr></table></div></div>`;

  h += `<div class="kart"><div class="kart-baslik"><h2>KDV ve Damga Vergisi</h2><div class="bosluk"></div><span class="rozet vurgu">Bilgi amaçlı – alıcı maliye veznesine öder</span></div>
<div class="tablo-kap"><table class="tablo"><tr><th>Kalem</th><th class="s">Bedel</th><th>Hesap</th><th class="s">KDV</th><th class="s">Damga</th></tr>`;
  for (const k of r.kalemler) {
    const ac = k.aliciPaydas && k.aliciPayi !== '0' ? `${tl(k.bedel)} × (1 − ${k.aliciPayi}) × %${k.kdvOrani}` : `${tl(k.bedel)} × %${k.kdvOrani}`;
    h += `<tr><td>${esc(k.tanim)}</td><td class="s">${tl(k.bedel)}</td><td><small>${ac}</small></td><td class="s">${tl(k.kdv)}</td><td class="s">${tl(k.damga)}</td></tr>`;
  }
  h += `<tr class="top"><td colspan="3">Toplam</td><td class="s">${tl(t.kdv)}</td><td class="s">${tl(t.damga)}</td></tr></table></div></div>`;
  return h;
}

// ------------------------------------------------------- Sekme: Çıktı
function ciktiListesi() {
  const r = S.sonuc;
  const l = [{ id: 'cetvel', ad: 'Genel Paylaştırma Cetveli', acik: 'Tüm kalemler, kesintiler, paylaştırma, icra ve KDV/damga bilgisi (A4 yatay)' }];
  l.push({ id: 'tevzi', ad: 'Kişisel Tevzi Tabloları', acik: 'Her hak sahibine ayrı; başkalarının bilgisi yer almaz', kisiSec: r.kisiler });
  const icra = r.kisiler.filter((k) => k.icra);
  if (icra.length) l.push({ id: 'muzekkere', ad: 'İcra Dairesi Müzekkereleri', acik: `${icra.length} borçlu için`, kisiSec: icra });
  l.push({ id: 'banka', ad: 'Banka Ödeme Listesi', acik: 'Hak sahipleri ve icra dairelerine yapılacak ödemeler' });
  if (r.kisiler.some((k) => k.ibanYok)) l.push({ id: 'hesap', ad: 'Hesap Açma Talebi', acik: 'IBAN\'ı olmayan hak sahipleri için bankaya yazı', sayi: true });
  return l;
}

function belgeHtml(id, imzali, kisiId) {
  const r = S.sonuc; const d = S.dosya; const a = S.ayar;
  if (id === 'cetvel') return B.cetvel(d, a, r, imzali);
  if (id === 'tevzi') return B.tevzi(d, a, r, kisiId ? [kisiId] : r.kisiler.map((k) => k.id), imzali);
  if (id === 'muzekkere') return B.muzekkere(d, a, r, kisiId || (r.kisiler.find((k) => k.icra) || {}).id, imzali);
  if (id === 'banka') return B.bankaListesi(d, a, r, imzali);
  if (id === 'hesap') return B.hesapAcma(d, a, r, imzali);
  return '';
}

function ciktiCiz() {
  const r = S.sonuc;
  const l = ciktiListesi();
  if (!l.find((x) => x.id === S.secilenCikti)) S.secilenCikti = 'cetvel';
  let h = '';
  if (r.hatalar.length) h += `<div class="mesaj hata">${ikon('uyari')} Hesapta ${r.hatalar.length} hata var. Hatalar giderilmeden imzalı PDF alınamaz (Hesap sekmesine bakın).</div>`;
  if (!S.ayar.logo || !S.ayar.imza || !(S.ayar.memur || {}).ad) h += `<div class="mesaj uyari">${ikon('uyari')} Ayarlar'da logo, imza ve satış memuru bilgilerini tamamlayın.</div>`;
  h += '<div class="cikti-duzen"><div>';
  for (const c of l) {
    const sec = S.secilenCikti === c.id;
    h += `<div class="cikti-oge ${sec ? 'secili' : ''}" data-cikti="${c.id}"><div class="ad">${ikon('pdf')} ${c.ad}</div><div class="acik">${c.acik}</div>`;
    if (sec && c.kisiSec) {
      h += `<select class="girdi" id="ciktiKisi">${c.id === 'tevzi' ? '<option value="">Tüm hak sahipleri</option>' : ''}${c.kisiSec.map((k) => `<option value="${k.id}" ${S.secilenKisi === k.id ? 'selected' : ''}>${esc(k.ad)}</option>`).join('')}</select>`;
    }
    if (sec && c.sayi) h += alan('Yazı Sayısı', 'hesapAcmaSayi');
    if (sec) {
      h += `<div class="dugmeler"><button class="dugme ana kucuk" data-a="pdfAl" ${r.hatalar.length ? 'disabled' : ''}>${ikon('kilit', 14)} İmzalı PDF</button>
<button class="dugme kucuk" data-a="wordAl">${ikon('pdf', 14)} Word Taslak</button>
${c.id === 'tevzi' && !S.secilenKisi ? `<button class="dugme kucuk" data-a="pdfToplu" ${r.hatalar.length ? 'disabled' : ''}>Kişi başına ayrı PDF</button>` : ''}
${c.id === 'muzekkere' ? `<button class="dugme kucuk" data-a="pdfToplu" ${r.hatalar.length ? 'disabled' : ''}>Tümünü ayrı PDF</button>` : ''}</div>`;
    }
    h += '</div>';
  }
  h += `</div><div class="onizleme-kap"><iframe id="onizleme" title="Önizleme"></iframe></div></div>`;
  return h;
}

function onizlemeYenile() {
  const f = $('#onizleme');
  if (!f) return;
  const c = ciktiListesi().find((x) => x.id === S.secilenCikti);
  let kisi = S.secilenKisi;
  if (c && c.kisiSec && kisi && !c.kisiSec.find((k) => k.id === kisi)) kisi = S.secilenKisi = null;
  if (c && c.id === 'muzekkere' && !kisi) kisi = (c.kisiSec[0] || {}).id;
  f.srcdoc = belgeHtml(S.secilenCikti, true, kisi) || '<p style="font-family:sans-serif;padding:20px">Belge yok.</p>';
}

// ================================================================ AYARLAR
function ayarlarCiz() {
  const a = S.ayar;
  const resim = (anahtar, ad) => `<div class="alan"><label>${ad}</label><div class="resim-kutu">${a[anahtar] ? `<img src="${a[anahtar]}">` : '<span>Yüklenmedi</span>'}</div>
<div style="display:flex;gap:8px"><button class="dugme kucuk" data-a="resimSec" data-k="${anahtar}">Yükle</button>${anahtar === 'logo' ? '<button class="dugme kucuk" data-a="hazirLogo">Hazır MT logosunu kullan</button>' : ''}${a[anahtar] ? `<button class="dugme kucuk tehlike" data-a="resimKaldir" data-k="${anahtar}">Kaldır</button>` : ''}</div></div>`;
  return `<div><div class="ust-satir"><div><h1>Ayarlar</h1><div class="alt-yazi">Kurum, satış memuru, oranlar ve görünüm. Değişiklikler otomatik kaydedilir.</div></div></div>
<div class="kart"><div class="kart-baslik"><h2>Kurum Bilgileri</h2></div><div class="izgara i2">
${alan('Mahkeme Adı (antette)', 'mahkeme.adi', { kok: 'ay', yer: 'ANKARA 5. SULH HUKUK MAHKEMESİ' })}${alan('Birim Adı', 'mahkeme.memurluk', { kok: 'ay', yer: 'SATIŞ MEMURLUĞU' })}
${alan('Banka Adı', 'banka.ad', { kok: 'ay', yer: 'T.C. Ziraat Bankası' })}${alan('Banka Şubesi', 'banka.sube', { kok: 'ay', yer: 'Adliye Şubesi' })}</div></div>
<div class="kart"><div class="kart-baslik"><h2>Satış Memuru</h2><div class="bosluk"></div><span class="rozet vurgu">Tüm belgelerin sağ altında imza bloğu</span></div><div class="izgara i3">
${alan('Ad Soyad', 'memur.ad', { kok: 'ay' })}${alan('Unvan', 'memur.unvan', { kok: 'ay', yer: 'Satış Memuru' })}${alan('Sicil No', 'memur.sicil', { kok: 'ay' })}</div></div>
<div class="kart"><div class="kart-baslik"><h2>Logo ve İmza</h2><div class="bosluk"></div><span class="rozet vurgu">PDF'te gömülü ve kilitli</span></div><div class="izgara i2">
${resim('logo', 'MT Logosu (sağ üst)')}${resim('imza', 'İmza Görseli (sağ alt)')}</div></div>
<div class="kart"><div class="kart-baslik"><h2>Oranlar</h2></div><div class="izgara i3">
${alan('Tapu Satış Harcı (%)', 'tapuHarciYuzde', { kok: 'ay', yer: E.VARSAYILAN_AYAR.tapuHarciYuzde })}
${alan('Damga Vergisi (binde)', 'damgaBinde', { kok: 'ay', yer: E.VARSAYILAN_AYAR.damgaBinde })}
<div class="alan"><label>KDV Oranları</label><div class="girdi" style="opacity:.8">${E.VARSAYILAN_AYAR.kdvOranlari.map((o) => '%' + o).join(' · ')}</div></div></div></div>
<div class="kart"><div class="kart-baslik"><h2>Tema</h2></div><div class="tema-kartlari">
${TEMALAR.map(([id, ad, r]) => `<div class="tema-kart ${(a.tema || 'gece') === id ? 'secili' : ''}" data-tema-sec="${id}" style="background:${r[0]}">
<div class="renkler"><i style="background:${r[1]}"></i><i style="background:${r[2]}"></i></div><div class="ad" style="color:${['gunduz', 'kum'].includes(id) ? '#222' : '#eee'}">${ad}</div></div>`).join('')}</div></div>
<div class="kart"><div class="kart-baslik"><h2>Yedekleme</h2></div><div class="alt-yazi" style="margin-bottom:12px">Tüm dosyalar ve ayarlar tek bir dosyaya yedeklenir.</div>
<div style="display:flex;gap:10px"><button class="dugme" data-a="yedekAl">${ikon('yedek')} Yedek Al</button><button class="dugme tehlike" data-a="yedekYukle">Yedekten Yükle</button></div></div></div>`;
}

// ================================================================ KAYIT
function kayitPlanla() {
  const g = $('#kayitDurum');
  if (g) { g.classList.add('bekliyor'); g.innerHTML = '<i></i> Kaydediliyor…'; }
  clearTimeout(S.kayitZamanlayici);
  S.kayitZamanlayici = setTimeout(async () => {
    await api.dosya.kaydet(JSON.parse(JSON.stringify(S.dosya)));
    const g2 = $('#kayitDurum');
    if (g2) { g2.classList.remove('bekliyor'); g2.innerHTML = '<i></i> Kaydedildi'; }
  }, 400);
}
async function kayitHemen() {
  if (!S.dosya || !S.kayitZamanlayici) return;
  clearTimeout(S.kayitZamanlayici);
  S.kayitZamanlayici = null;
  await api.dosya.kaydet(JSON.parse(JSON.stringify(S.dosya)));
}
function ayarKayitPlanla() {
  clearTimeout(S.ayarZamanlayici);
  S.ayarZamanlayici = setTimeout(() => api.ayar.kaydet(JSON.parse(JSON.stringify(S.ayar))), 400);
}

/** Veri değişti: yeniden hesapla, özeti güncelle, kaydet. */
function degisti(yeniden = false) {
  hesapla();
  kayitPlanla();
  if (yeniden) { const y = $('#icerik').scrollTop; ciz(); $('#icerik').scrollTop = y; return; }
  const o = $('#ozet');
  if (o) o.innerHTML = ozetCiz();
}

// =============================================================== OLAYLAR
async function dosyaAc(id) {
  S.dosya = await api.dosya.getir(id);
  S.sekme = 'dosya';
  S.secilenKisi = null;
  hesapla();
  S.gorunum = 'dosya';
  ciz();
}

async function git(g) {
  await kayitHemen();
  if (g === 'dosyalar') S.liste = await api.dosya.liste();
  S.gorunum = g;
  ciz();
}

const EYLEM = {
  async yeniDosya() { S.dosya = bosDosya(); await api.dosya.kaydet(S.dosya); hesapla(); S.sekme = 'dosya'; S.gorunum = 'dosya'; ciz(); },
  async dosyaSil(el) { if (await api.dosya.sil(el.dataset.id, el.dataset.esas)) { S.liste = await api.dosya.liste(); ciz(); bildir('Dosya silindi'); } },
  kesinlestir() {
    if (S.dosya.durum !== 'kesin' && S.sonuc.hatalar.length) return bildir('Hatalar giderilmeden kesinleştirilemez', 'hata');
    S.dosya.durum = S.dosya.durum === 'kesin' ? 'taslak' : 'kesin';
    degisti(true);
  },
  kisiEkle() { S.dosya.kisiler.push({ id: yeniId(), ad: '', tc: '', iban: '', olu: false, mirascilar: [], veraset: 0, icra: { var: false } }); degisti(true); },
  kisiSil(el) {
    const k = S.dosya.kisiler[+el.dataset.i];
    if (!confirm(`${k.ad || 'Kişi'} silinsin mi? Pay tablolarındaki kayıtları da silinir.`)) return;
    S.dosya.kisiler.splice(+el.dataset.i, 1);
    for (const kl of S.dosya.kalemler) { kl.paylar = (kl.paylar || []).filter((p) => p.kisiId !== k.id); if (kl.aliciId === k.id) kl.aliciId = ''; }
    for (const x of S.dosya.kisiler) x.mirascilar = (x.mirascilar || []).filter((m) => m.kisiId !== k.id);
    if (S.dosya.istinafEdenId === k.id) S.dosya.istinafEdenId = '';
    degisti(true);
  },
  mirasciEkle(el) { const k = S.dosya.kisiler[+el.dataset.i]; (k.mirascilar = k.mirascilar || []).push({ kisiId: '', oran: '' }); degisti(true); },
  mirasciSil(el) { S.dosya.kisiler[+el.dataset.i].mirascilar.splice(+el.dataset.j, 1); degisti(true); },
  kalemEkle() { S.dosya.kalemler.push({ id: yeniId(), tur: 'tasinmaz', tanim: '', bedel: 0, kdvOrani: 20, aliciTip: 'harici', aliciAd: '', aliciId: '', paylar: [] }); degisti(true); },
  kalemSil(el) { if (confirm('Kalem silinsin mi?')) { S.dosya.kalemler.splice(+el.dataset.i, 1); degisti(true); } },
  kalemTur(el) { S.dosya.kalemler[+el.dataset.i].tur = el.dataset.v; degisti(true); },
  aliciTip(el) { S.dosya.kalemler[+el.dataset.i].aliciTip = el.dataset.v; degisti(true); },
  payEkle(el) { const k = S.dosya.kalemler[+el.dataset.i]; (k.paylar = k.paylar || []).push({ kisiId: '', oran: '' }); degisti(true); },
  paySil(el) { S.dosya.kalemler[+el.dataset.i].paylar.splice(+el.dataset.j, 1); degisti(true); },
  payKopyala(el) { const i = +el.dataset.i; S.dosya.kalemler[i].paylar = JSON.parse(JSON.stringify(S.dosya.kalemler[i - 1].paylar || [])); degisti(true); },
  async pdfAl() {
    const html = belgeHtml(S.secilenCikti, true, seciliKisiCikti());
    if (!html) return;
    const f = await api.cikti.pdf({ html, yatay: S.secilenCikti === 'cetvel', ad: belgeAdi(S.secilenCikti, seciliKisiCikti()) });
    if (f) bildir('İmzalı PDF kaydedildi');
  },
  async wordAl() {
    const html = belgeHtml(S.secilenCikti, false, seciliKisiCikti());
    if (!html) return;
    const f = await api.cikti.word({ html, ad: belgeAdi(S.secilenCikti, seciliKisiCikti()) });
    if (f) bildir('Word taslağı kaydedildi');
  },
  async pdfToplu() {
    const r = S.sonuc;
    const kisiler = S.secilenCikti === 'muzekkere' ? r.kisiler.filter((k) => k.icra) : r.kisiler;
    const belgeler = kisiler.map((k) => ({ html: belgeHtml(S.secilenCikti, true, k.id), yatay: false, ad: belgeAdi(S.secilenCikti, k.id) }));
    const f = await api.cikti.pdfToplu(belgeler);
    if (f) bildir(`${belgeler.length} PDF kaydedildi`);
  },
  async resimSec(el) { const v = await api.ayar.resimSec(); if (v) { S.ayar[el.dataset.k] = v; ayarKayitPlanla(); ciz(); } },
  async hazirLogo() { S.ayar.logo = await api.ayar.hazirLogo(); ayarKayitPlanla(); ciz(); },
  resimKaldir(el) { S.ayar[el.dataset.k] = ''; ayarKayitPlanla(); ciz(); },
  async yedekAl() { if (await api.yedek.al()) bildir('Yedek alındı'); },
  async yedekYukle() {
    if (await api.yedek.yukle()) {
      S.ayar = await api.ayar.getir(); temaUygula(S.ayar.tema || 'gece');
      S.liste = await api.dosya.liste(); bildir('Yedek yüklendi');
    }
  },
};

function seciliKisiCikti() {
  if (S.secilenCikti === 'muzekkere') return S.secilenKisi || (S.sonuc.kisiler.find((k) => k.icra) || {}).id;
  if (S.secilenCikti === 'tevzi') return S.secilenKisi;
  return null;
}
function belgeAdi(id, kisiId) {
  const esas = (S.dosya.esasNo || 'dosya').replace(/\//g, '-');
  const ad = kisiId ? ' - ' + kisiAdi(kisiId) : '';
  return { cetvel: `${esas} Paylaştırma Cetveli`, tevzi: `${esas} Tevzi${ad || ' (tümü)'}`, muzekkere: `${esas} İcra Müzekkeresi${ad}`,
    banka: `${esas} Banka Ödeme Listesi`, hesap: `${esas} Hesap Açma Talebi` }[id];
}

function girdiIsle(el, bitti) {
  const kok = el.dataset.d !== undefined ? 'd' : 'ay';
  const yol = el.dataset[kok];
  const hedef = kok === 'd' ? S.dosya : S.ayar;
  const t = el.dataset.t;
  let v = el.type === 'checkbox' ? el.checked : el.value;
  if (t === 'tl') {
    const k = E.parseTL(v);
    el.classList.toggle('gecersiz', k === null || k < 0);
    if (k === null || k < 0) return;
    v = k;
    if (bitti) el.value = tlGirdi(k);
  } else if (t === 'pay') {
    el.classList.toggle('gecersiz', !E.parsePay(v));
  } else if (t === 'iban') {
    v = v.replace(/\s/g, '').toUpperCase();
    el.classList.toggle('gecersiz', !ibanGecerli(v));
    if (bitti) el.value = v;
  } else if (t === 'sayi') v = Number(v);
  yolYaz(hedef, yol, v);
  if (kok === 'ay') { ayarKayitPlanla(); if (bitti) yanCiz(); return; }
  // Yapıyı etkileyen alanlar: liste yeniden çizilir
  const yeniden = el.hasAttribute('data-yeniden') || (bitti && (t === 'secim' || t === 'pay' || /\.ad$/.test(yol) || yol === 'esasNo'));
  degisti(yeniden && bitti);
  if (S.sekme === 'cikti' && bitti) onizlemeYenile();
}

function olaylariKur() {
  document.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-a],[data-git],[data-ac],[data-sekme],[data-tema-sec],[data-cikti]');
    if (!t) return;
    if (t.dataset.a) { e.stopPropagation(); return EYLEM[t.dataset.a](t); }
    if (t.dataset.git) return git(t.dataset.git);
    if (t.dataset.ac) return dosyaAc(t.dataset.ac);
    if (t.dataset.sekme) { await kayitHemen(); S.sekme = t.dataset.sekme; $('#icerik').scrollTop = 0; return ciz(); }
    if (t.dataset.temaSec) { S.ayar.tema = t.dataset.temaSec; temaUygula(S.ayar.tema); ayarKayitPlanla(); if (S.gorunum === 'ayarlar') ciz(); return; }
    if (t.dataset.cikti && S.secilenCikti !== t.dataset.cikti) { S.secilenCikti = t.dataset.cikti; S.secilenKisi = null; ciz(); }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'arama') { S.arama = e.target.value; const p = e.target.selectionStart; ciz(); const a = $('#arama'); a.focus(); a.setSelectionRange(p, p); return; }
    if (e.target.id === 'ciktiKisi') return;
    if (e.target.dataset.d !== undefined || e.target.dataset.ay !== undefined) girdiIsle(e.target, false);
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'ciktiKisi') { S.secilenKisi = e.target.value || null; return ciz(); }
    if (e.target.dataset.d !== undefined || e.target.dataset.ay !== undefined) girdiIsle(e.target, true);
  });
  $('#pKucult').onclick = () => api.pencere.kucult();
  $('#pBuyut').onclick = () => api.pencere.buyut();
  $('#pKapat').onclick = async () => { await kayitHemen(); clearTimeout(S.ayarZamanlayici); await api.ayar.kaydet(JSON.parse(JSON.stringify(S.ayar))); api.pencere.kapat(); };
}

// ================================================================ BAŞLAT
(async function baslat() {
  S.ayar = await api.ayar.getir();
  temaUygula(S.ayar.tema || 'gece');
  S.liste = await api.dosya.liste();
  olaylariKur();
  ciz();
})();
