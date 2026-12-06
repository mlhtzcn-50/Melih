/*
 * Belge şablonları (HTML). Ana süreçte PDF'e, arayüzde önizlemeye çevrilir.
 * Her belge: sağ üstte MT logosu, sağ altta (iki satır boşluktan sonra) satış memuru imzası.
 * imzali=false ise (Word taslağı) logo ve imza konmaz, "TASLAK" ibaresi eklenir.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine'));
  else root.Belgeler = factory(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (Engine) {
  'use strict';
  const T = Engine.fmtTL;

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const bugun = () => new Date().toLocaleDateString('tr-TR');
  const tarih = (s) => (s ? new Date(s).toLocaleDateString('tr-TR') : '');
  const pay = (s) => (s === '1' ? 'Tam' : s);
  const KALEM_SAYFA_ESIGI = 4; // bundan fazla kalemde kalem bazlı sayfalara bölünür

  const CSS = `
  *{box-sizing:border-box}
  body{font-family:"Times New Roman",Times,serif;font-size:11pt;color:#000;margin:0}
  .sayfa{padding:0}
  .ust{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px}
  .kurum{text-align:center;font-weight:bold;line-height:1.35;flex:1}
  .logo{width:110px;text-align:right}
  .logo img{max-width:110px;max-height:80px}
  .baslik{text-align:center;font-weight:bold;font-size:13pt;margin:8px 0 10px;text-decoration:underline}
  .bilgi{display:flex;flex-wrap:wrap;gap:4px 24px;margin-bottom:8px;font-size:10.5pt}
  .bilgi b{font-weight:bold}
  h3{font-size:11pt;margin:12px 0 4px}
  table{width:100%;border-collapse:collapse;font-size:9.5pt;page-break-inside:auto}
  tr{page-break-inside:avoid}
  th,td{border:1px solid #000;padding:3px 5px;vertical-align:top}
  th{background:#e8e8e8;font-weight:bold;text-align:center}
  td.s{text-align:right;white-space:nowrap}
  td.o{text-align:center}
  tr.top td{font-weight:bold;background:#f3f3f3}
  .not{font-size:9pt;font-style:italic;margin-top:3px}
  .kontrol{margin-top:8px;font-weight:bold}
  .yazi{text-align:justify;line-height:1.6;text-indent:40px;margin:14px 0}
  .muhatap{text-align:center;font-weight:bold;margin:16px 0 6px}
  .satir{margin:2px 0}
  .imza{page-break-inside:avoid;display:flex;justify-content:flex-end}
  .imza-blok{text-align:center;min-width:220px}
  .imza-blok img{max-width:200px;max-height:80px;display:block;margin:0 auto 2px}
  .taslak{color:#b00;font-weight:bold;text-align:center;border:2px dashed #b00;padding:4px;margin-bottom:8px}
  .kirilim{page-break-before:always}
  .net{font-size:12pt;font-weight:bold}
  @media screen{body{padding:14mm;background:#fff}}
  `;

  function sayfa(icerik, o) {
    const yon = o.yon === 'landscape' ? 'A4 landscape' : 'A4 portrait';
    return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>${esc(o.baslik || '')}</title>
<style>@page{size:${yon};margin:14mm 14mm 16mm 14mm}${CSS}</style></head><body><div class="sayfa">${icerik}</div></body></html>`;
  }

  function antet(ayar, imzali) {
    const m = ayar.mahkeme || {};
    const logo = imzali && ayar.logo ? `<img src="${ayar.logo}" alt="MT">` : '';
    return `${imzali ? '' : '<div class="taslak">TASLAK – İMZASIZ (Word)</div>'}
<div class="ust"><div style="width:110px"></div>
<div class="kurum">T.C.<br>${esc(m.adi || '… SULH HUKUK MAHKEMESİ')}<br>${esc(m.memurluk || 'SATIŞ MEMURLUĞU')}</div>
<div class="logo">${logo}</div></div>`;
  }

  /** İki satır boşluk + sağ altta imza bloğu */
  function imza(ayar, imzali) {
    const mm = ayar.memur || {};
    const img = imzali && ayar.imza ? `<img src="${ayar.imza}" alt="imza">` : '<div style="height:40px"></div>';
    return `<br><br><div class="imza"><div class="imza-blok">${img}
<div class="satir"><b>${esc(mm.ad || '')}</b></div>
<div class="satir">${esc(mm.unvan || 'Satış Memuru')}</div>
${mm.sicil ? `<div class="satir">Sicil: ${esc(mm.sicil)}</div>` : ''}
</div></div>`;
  }

  function dosyaBilgi(dosya, ekstra) {
    return `<div class="bilgi"><span><b>Esas No:</b> ${esc(dosya.esasNo || '')}</span>
<span><b>Satış Tarihi:</b> ${esc(tarih(dosya.satisTarihi))}</span>
${ekstra || ''}<span><b>Düzenleme Tarihi:</b> ${bugun()}</span></div>`;
  }

  // =============================================================== CETVEL
  function cetvel(dosya, ayar, r, imzali = true) {
    const kisiAd = (id) => ((dosya.kisiler || []).find((k) => k.id === id) || {}).ad || '';
    const bol = r.kalemler.length > KALEM_SAYFA_ESIGI;
    const m = dosya.masraflar || {};
    let h = antet(ayar, imzali);
    h += `<div class="baslik">PAYLAŞTIRMA CETVELİ</div>`;
    h += dosyaBilgi(dosya, dosya.istinafEdenId ? `<span><b>İstinaf Eden:</b> ${esc(kisiAd(dosya.istinafEdenId))}</span>` : '');

    // A) Kalemler
    h += `<h3>A) SATIŞI YAPILAN TAŞINMAZ / ARAÇLAR</h3><table><tr><th>Sıra</th><th>Tür</th><th>Kalem</th><th>İhale Alıcısı</th><th>İhale Bedeli (KDV hariç)</th></tr>`;
    r.kalemler.forEach((k, i) => {
      h += `<tr><td class="o">${i + 1}</td><td class="o">${k.tur === 'tasinmaz' ? 'Taşınmaz' : 'Araç'}</td><td>${esc(k.tanim)}</td>
<td>${esc(k.aliciAd)}${k.aliciPaydas ? ' (paydaş)' : ''}</td><td class="s">${T(k.bedel)}</td></tr>`;
    });
    h += `<tr class="top"><td colspan="4">TOPLAM</td><td class="s">${T(r.toplam.bedel)}</td></tr></table>`;

    // B) Kesintiler
    h += `<h3>B) KESİNTİLER</h3><table><tr><th>Kalem</th><th>Tutar</th><th>Dağıtım Esası</th></tr>`;
    for (const [key, ad] of Engine.MASRAF_KALEMLERI) {
      h += `<tr><td>${ad}</td><td class="s">${T(m[key] || 0)}</td><td>Toplam brüt hak oranında</td></tr>`;
    }
    h += `<tr><td>Onama harcı</td><td class="s">${T(r.toplam.onama)}</td><td>İstinaf eden: ${esc(kisiAd(dosya.istinafEdenId)) || '-'}</td></tr>`;
    r.kalemler.filter((k) => k.tur === 'tasinmaz').forEach((k) => {
      h += `<tr><td>Tapu satış harcı – ${esc(k.tanim)}</td><td class="s">${T(k.tapuTahsil)}</td>
<td>${T(k.bedel)} × %${esc(r.oranlar.tapuYuzde)} = ${T(k.tapuHarci)}; pay oranında${k.aliciPaydas ? `, alıcı payı (${pay(k.aliciPayi)}) hariç` : ''}</td></tr>`;
    });
    h += `<tr><td>Veraset ve intikal vergisi</td><td class="s">${T(r.toplam.veraset)}</td><td>İlgili mirasçının payından</td></tr>`;
    h += `<tr class="top"><td>TOPLAM KESİNTİ</td><td class="s">${T(r.toplam.kesinti)}</td><td></td></tr></table>`;

    // C) Paylaştırma
    h += `<h3>C) PAYLAŞTIRMA</h3><table><tr><th>Hak Sahibi</th>`;
    if (!bol) r.kalemler.forEach((k, i) => { h += `<th>${i + 1}. Kalem Brüt</th>`; });
    h += `<th>Toplam Brüt</th><th>Ortak Masraf</th><th>Tapu Harcı</th><th>Onama</th><th>Veraset</th><th>İcraya</th><th>NET ÖDENECEK</th></tr>`;
    for (const k of r.kisiler) {
      h += `<tr><td>${esc(k.ad)}</td>`;
      if (!bol) r.kalemler.forEach((kl) => {
        const x = k.kalemler.find((y) => y.kalemId === kl.id);
        h += `<td class="s">${x ? `${T(x.brut)}<br><small>(${pay(x.pay)})</small>` : '-'}</td>`;
      });
      h += `<td class="s">${T(k.brut)}</td><td class="s">${T(k.masraf)}</td><td class="s">${T(k.tapu)}</td><td class="s">${T(k.onama)}</td>
<td class="s">${T(k.veraset)}</td><td class="s">${T(k.icraya)}</td><td class="s"><b>${T(k.net)}</b></td></tr>`;
    }
    h += `<tr class="top"><td>TOPLAM</td>`;
    if (!bol) r.kalemler.forEach((kl) => { h += `<td class="s">${T(kl.bedel)}</td>`; });
    const t = r.toplam;
    h += `<td class="s">${T(t.brut)}</td><td class="s">${T(t.masraf)}</td><td class="s">${T(t.tapu)}</td><td class="s">${T(t.onama)}</td>
<td class="s">${T(t.veraset)}</td><td class="s">${T(t.icraya)}</td><td class="s">${T(t.net)}</td></tr></table>`;
    h += `<div class="not">Yuvarlama farkı (kuruş) en küçük paya eklenmiştir.</div>`;

    // D) İcra
    const icralilar = r.kisiler.filter((k) => k.icra);
    if (icralilar.length) {
      h += `<h3>D) İCRA DAİRESİNE GÖNDERİLECEKLER</h3><table><tr><th>Borçlu Hak Sahibi</th><th>İcra Dairesi</th><th>Dosya No</th><th>IBAN</th><th>Borç</th><th>Gönderilecek</th></tr>`;
      for (const k of icralilar) {
        h += `<tr><td>${esc(k.ad)}</td><td>${esc(k.icra.daire)}</td><td>${esc(k.icra.dosyaNo)}</td><td>${esc(k.icra.iban)}</td>
<td class="s">${T(k.icra.borc)}</td><td class="s">${T(k.icraya)}</td></tr>`;
      }
      h += `<tr class="top"><td colspan="5">TOPLAM</td><td class="s">${T(t.icraya)}</td></tr></table>`;
    }

    // E) Bilgi: KDV / damga
    h += `<h3>${icralilar.length ? 'E' : 'D'}) BİLGİ – KDV VE DAMGA VERGİSİ</h3>
<table><tr><th>Kalem</th><th>İhale Bedeli</th><th>KDV Oranı</th><th>KDV Hesabı</th><th>KDV</th><th>Damga Vergisi (‰${esc(r.oranlar.damgaBinde)})</th><th>Alıcının Ödeyeceği Vergi</th></tr>`;
    for (const k of r.kalemler) {
      const kdvAcik = k.aliciPaydas && k.aliciPayi !== '0'
        ? `${T(k.bedel)} × (1 − ${k.aliciPayi}) = ${T(k.kdvMatrah)} × %${k.kdvOrani}`
        : `${T(k.bedel)} × %${k.kdvOrani}`;
      h += `<tr><td>${esc(k.tanim)}</td><td class="s">${T(k.bedel)}</td><td class="o">%${k.kdvOrani}</td><td>${kdvAcik}</td>
<td class="s">${T(k.kdv)}</td><td class="s">${T(k.damga)}</td><td class="s">${T(k.kdv + k.damga)}</td></tr>`;
    }
    h += `<tr class="top"><td colspan="4">TOPLAM</td><td class="s">${T(t.kdv)}</td><td class="s">${T(t.damga)}</td><td class="s">${T(t.kdv + t.damga)}</td></tr></table>
<div class="not">KDV ve damga vergisi ihale alıcısı tarafından maliye veznesine ödenir; paylaştırmadan düşülmez. Alıcı paydaş kendi payı oranında KDV ödemez; damga vergisinde muafiyet yoktur.</div>`;

    h += `<div class="kontrol">KONTROL: Toplam brüt ${T(t.brut)} = Net ${T(t.net)} + İcraya ${T(t.icraya)} + Kesinti ${T(t.kesinti)} ${r.kontrol ? '✔ Doğru' : '✘ HATALI'}</div>`;
    h += imza(ayar, imzali);

    // Kalem bazlı sayfalar (çok kalemde)
    if (bol) {
      r.kalemler.forEach((kl, i) => {
        h += `<div class="kirilim"></div>${antet(ayar, imzali)}<div class="baslik">PAYLAŞTIRMA CETVELİ – EK ${i + 1}: ${esc(kl.tanim)}</div>`;
        h += dosyaBilgi(dosya, `<span><b>İhale Bedeli:</b> ${T(kl.bedel)}</span>`);
        h += `<table><tr><th>Hak Sahibi</th><th>Pay</th><th>Brüt</th><th>Tapu Harcı</th></tr>`;
        kl.paylar.forEach((p) => { h += `<tr><td>${esc(p.ad)}</td><td class="o">${pay(p.pay)}</td><td class="s">${T(p.brut)}</td><td class="s">${T(p.tapu)}</td></tr>`; });
        h += `<tr class="top"><td colspan="2">TOPLAM</td><td class="s">${T(kl.bedel)}</td><td class="s">${T(kl.tapuTahsil)}</td></tr></table>`;
        h += imza(ayar, imzali);
      });
    }
    return sayfa(h, { yon: 'landscape', baslik: 'Paylaştırma Cetveli' });
  }

  // ======================================================= KİŞİSEL TEVZİ
  function tevziIcerik(dosya, ayar, r, kisiId, imzali) {
    const k = r.kisiler.find((x) => x.id === kisiId);
    if (!k) return '';
    let h = antet(ayar, imzali);
    h += `<div class="baslik">KİŞİSEL TEVZİ TABLOSU</div>`;
    h += dosyaBilgi(dosya);
    h += `<div class="bilgi"><span><b>Hak Sahibi:</b> ${esc(k.ad)}</span><span><b>T.C. No:</b> ${esc(k.tc)}</span></div>`;
    h += `<h3>1) KALEM BAZINDA PAYINIZ</h3><table><tr><th>Kalem</th><th>İhale Bedeli</th><th>Payınız</th><th>Payın Dayanağı</th><th>Brüt Tutar</th><th>Tapu Harcı</th></tr>`;
    for (const x of k.kalemler) {
      const dayanak = x.kaynak.map((s) => `${esc(s.aciklama)}: ${pay(s.oran)}`).join('<br>');
      h += `<tr><td>${esc(x.tanim)}${x.alici ? '<br><small>(ihale alıcısı – tapu harcı yok)</small>' : ''}</td><td class="s">${T(x.bedel)}</td>
<td class="o">${pay(x.pay)}</td><td>${dayanak}</td><td class="s">${T(x.brut)}</td><td class="s">${T(x.tapu)}</td></tr>`;
    }
    h += `<tr class="top"><td colspan="4">TOPLAM</td><td class="s">${T(k.brut)}</td><td class="s">${T(k.tapu)}</td></tr></table>`;

    h += `<h3>2) HESAP</h3><table>
<tr><td>Toplam brüt hak</td><td class="s">${T(k.brut)}</td></tr>
<tr><td>Ortak masraf payı (${T(r.toplam.ortakMasraf)} × ${esc(k.masrafOran)})</td><td class="s">− ${T(k.masraf)}</td></tr>
<tr><td>Tapu satış harcı</td><td class="s">− ${T(k.tapu)}</td></tr>`;
    if (k.onama) h += `<tr><td>Onama harcı (istinaf eden)</td><td class="s">− ${T(k.onama)}</td></tr>`;
    if (k.veraset) h += `<tr><td>Veraset ve intikal vergisi</td><td class="s">− ${T(k.veraset)}</td></tr>`;
    if (k.icra) h += `<tr><td>İcra borcu – ${esc(k.icra.daire)} ${esc(k.icra.dosyaNo)} (borç ${T(k.icra.borc)}), icra dairesine gönderilen</td><td class="s">− ${T(k.icraya)}</td></tr>`;
    h += `<tr class="top"><td class="net">NET ÖDENECEK</td><td class="s net">${T(k.net)}</td></tr></table>`;
    h += `<div class="bilgi" style="margin-top:8px"><span><b>Ödeme:</b> ${k.net > 0 ? (k.iban ? `Banka – IBAN ${esc(k.iban)}` : 'IBAN bildirilmemiştir; bankadan adınıza hesap açılması istenecektir.') : 'Ödenecek tutar yoktur.'}</span></div>`;
    h += imza(ayar, imzali);
    return h;
  }

  function tevzi(dosya, ayar, r, kisiIdler, imzali = true) {
    const ids = Array.isArray(kisiIdler) ? kisiIdler : [kisiIdler];
    const h = ids.map((id, i) => (i ? '<div class="kirilim"></div>' : '') + tevziIcerik(dosya, ayar, r, id, imzali)).join('');
    return sayfa(h, { yon: 'portrait', baslik: 'Kişisel Tevzi Tablosu' });
  }

  // ===================================================== İCRA MÜZEKKERESİ
  function muzekkere(dosya, ayar, r, kisiId, imzali = true) {
    const k = r.kisiler.find((x) => x.id === kisiId);
    if (!k || !k.icra) return '';
    const i = k.icra;
    const daire = (i.daire || '…').trim();
    let h = antet(ayar, imzali);
    h += `<div class="satir"><b>Sayı&nbsp;&nbsp;:</b> ${esc(i.sayi || '')}</div>
<div class="satir"><b>Konu&nbsp;&nbsp;:</b> Paylaştırma bedelinin gönderilmesi</div>
<div class="muhatap">${esc(daire.toLocaleUpperCase('tr-TR'))} MÜDÜRLÜĞÜNE</div>
<div class="satir"><b>İlgi&nbsp;&nbsp;:</b> Müdürlüğünüzün ${esc(i.dosyaNo || '…')} esas sayılı dosyası.</div>
<div class="yazi">Satış Memurluğumuzun ${esc(dosya.esasNo || '…')} esas sayılı ortaklığın giderilmesi (izale-i şuyu) dosyasında satışı yapılan taşınmaz/araçların satış bedelinden borçlu <b>${esc(k.ad)}</b> (T.C. ${esc(k.tc || '…')}) adına düşen paydan, ilgi dosyadaki <b>${T(i.borc)} TL</b> borca mahsuben <b>${T(k.icraya)} TL</b> Müdürlüğünüzün <b>${esc(i.iban || '…')}</b> IBAN numaralı hesabına gönderilmiş olup, bilgilerinizi rica ederim.</div>
<div class="satir"><b>Ödeme Tarihi:</b> ${esc(tarih(i.odemeTarihi))}</div>
<div class="satir"><b>Dekont No:</b> ${esc(i.dekontNo || '')}</div>`;
    h += imza(ayar, imzali);
    return sayfa(h, { yon: 'portrait', baslik: 'İcra Müzekkeresi' });
  }

  // ===================================================== BANKA ÖDEME LİSTESİ
  function bankaListesi(dosya, ayar, r, imzali = true) {
    const b = ayar.banka || {};
    let h = antet(ayar, imzali);
    h += `<div class="baslik">BANKA ÖDEME LİSTESİ</div>`;
    h += dosyaBilgi(dosya, `<span><b>Banka:</b> ${esc([b.ad, b.sube].filter(Boolean).join(' – '))}</span>`);
    h += `<table><tr><th>Sıra</th><th>Alıcı</th><th>T.C. / Dosya No</th><th>IBAN</th><th>Açıklama</th><th>Tutar</th></tr>`;
    let n = 0; let top = 0;
    for (const k of r.kisiler.filter((x) => x.net > 0)) {
      n++; top += k.net;
      h += `<tr><td class="o">${n}</td><td>${esc(k.ad)}</td><td>${esc(k.tc)}</td><td>${esc(k.iban) || '<i>Hesap açılacak</i>'}</td><td>Paylaştırma bedeli</td><td class="s">${T(k.net)}</td></tr>`;
    }
    for (const k of r.kisiler.filter((x) => x.icraya > 0)) {
      n++; top += k.icraya;
      h += `<tr><td class="o">${n}</td><td>${esc(k.icra.daire)}</td><td>${esc(k.icra.dosyaNo)}</td><td>${esc(k.icra.iban)}</td><td>${esc(k.ad)} borcuna mahsuben</td><td class="s">${T(k.icraya)}</td></tr>`;
    }
    h += `<tr class="top"><td colspan="5">TOPLAM</td><td class="s">${T(top)}</td></tr></table>`;
    h += imza(ayar, imzali);
    return sayfa(h, { yon: 'portrait', baslik: 'Banka Ödeme Listesi' });
  }

  // ===================================================== HESAP AÇMA TALEBİ
  function hesapAcma(dosya, ayar, r, imzali = true) {
    const b = ayar.banka || {};
    const liste = r.kisiler.filter((k) => k.ibanYok);
    if (!liste.length) return '';
    let h = antet(ayar, imzali);
    h += `<div class="satir"><b>Sayı&nbsp;&nbsp;:</b> ${esc(dosya.hesapAcmaSayi || '')}</div>
<div class="satir"><b>Konu&nbsp;&nbsp;:</b> Hesap açılması talebi</div>
<div class="muhatap">${esc([b.ad, b.sube].filter(Boolean).join(' ').toLocaleUpperCase('tr-TR') || '… BANKASI … ŞUBESİ')} MÜDÜRLÜĞÜNE</div>
<div class="yazi">Satış Memurluğumuzun ${esc(dosya.esasNo || '…')} esas sayılı ortaklığın giderilmesi (izale-i şuyu) dosyasında satış bedelinden pay alacak olup IBAN bilgisi bulunmayan aşağıda kimlik bilgileri yazılı hak sahipleri adına, paylaştırma bedellerinin ödenebilmesi için hesap açılarak IBAN bilgilerinin Satış Memurluğumuza bildirilmesini rica ederim.</div>
<table><tr><th>Sıra</th><th>Ad Soyad</th><th>T.C. No</th><th>Ödenecek Tutar</th></tr>`;
    liste.forEach((k, i) => { h += `<tr><td class="o">${i + 1}</td><td>${esc(k.ad)}</td><td>${esc(k.tc)}</td><td class="s">${T(k.net)}</td></tr>`; });
    h += `</table>`;
    h += imza(ayar, imzali);
    return sayfa(h, { yon: 'portrait', baslik: 'Hesap Açma Talebi' });
  }

  return { cetvel, tevzi, muzekkere, bankaListesi, hesapAcma, esc };
});
