/*
 * Yerel SQLite veritabanı (sql.js – WASM, kurulum/derleme gerektirmez).
 * Dosya: <kullanıcı verisi>/paylastirma.sqlite
 * Her yazmada veritabanı önce geçici dosyaya yazılır, sonra yerine taşınır.
 */
const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

let SQL;
let db;
let dbYolu;

async function ac(klasor) {
  SQL = await initSqlJs({ locateFile: (f) => path.join(path.dirname(require.resolve('sql.js')), f) });
  dbYolu = path.join(klasor, 'paylastirma.sqlite');
  db = fs.existsSync(dbYolu) ? new SQL.Database(fs.readFileSync(dbYolu)) : new SQL.Database();
  db.run(`CREATE TABLE IF NOT EXISTS dosyalar (
            id TEXT PRIMARY KEY, esas_no TEXT, durum TEXT, veri TEXT NOT NULL,
            olusturma TEXT NOT NULL, guncelleme TEXT NOT NULL);
          CREATE TABLE IF NOT EXISTS ayarlar (anahtar TEXT PRIMARY KEY, deger TEXT NOT NULL);`);
  kaydet();
  return dbYolu;
}

function kaydet() {
  const gecici = dbYolu + '.tmp';
  fs.writeFileSync(gecici, Buffer.from(db.export()));
  fs.renameSync(gecici, dbYolu);
}

function hepsi(sql, p = []) {
  const st = db.prepare(sql);
  st.bind(p);
  const out = [];
  while (st.step()) out.push(st.getAsObject());
  st.free();
  return out;
}

function dosyaListe() {
  return hepsi('SELECT id, esas_no, durum, veri, guncelleme FROM dosyalar ORDER BY guncelleme DESC').map((r) => {
    const v = JSON.parse(r.veri);
    const bedel = (v.kalemler || []).reduce((t, k) => t + (Number(k.bedel) || 0), 0);
    return { id: r.id, esasNo: r.esas_no, durum: r.durum, guncelleme: r.guncelleme,
      kalemSayisi: (v.kalemler || []).length, kisiSayisi: (v.kisiler || []).length, bedel, satisTarihi: v.satisTarihi || '' };
  });
}

function dosyaGetir(id) {
  const r = hepsi('SELECT veri FROM dosyalar WHERE id = ?', [id])[0];
  return r ? JSON.parse(r.veri) : null;
}

function dosyaKaydet(d) {
  const simdi = new Date().toISOString();
  const var_ = hepsi('SELECT olusturma FROM dosyalar WHERE id = ?', [d.id])[0];
  db.run(`INSERT OR REPLACE INTO dosyalar (id, esas_no, durum, veri, olusturma, guncelleme) VALUES (?,?,?,?,?,?)`,
    [d.id, d.esasNo || '', d.durum || 'taslak', JSON.stringify(d), var_ ? var_.olusturma : simdi, simdi]);
  kaydet();
  return simdi;
}

function dosyaSil(id) {
  db.run('DELETE FROM dosyalar WHERE id = ?', [id]);
  kaydet();
}

function ayarGetir() {
  const out = {};
  for (const r of hepsi('SELECT anahtar, deger FROM ayarlar')) out[r.anahtar] = JSON.parse(r.deger);
  return out;
}

function ayarKaydet(obj) {
  for (const [k, v] of Object.entries(obj)) {
    db.run('INSERT OR REPLACE INTO ayarlar (anahtar, deger) VALUES (?, ?)', [k, JSON.stringify(v)]);
  }
  kaydet();
}

function yedekAl(hedef) {
  fs.writeFileSync(hedef, Buffer.from(db.export()));
}

function yedektenYukle(kaynak) {
  const yeni = new SQL.Database(fs.readFileSync(kaynak));
  // geçerli bir yedek mi?
  yeni.exec('SELECT count(*) FROM dosyalar; SELECT count(*) FROM ayarlar;');
  db.close();
  db = yeni;
  kaydet();
}

module.exports = { ac, dosyaListe, dosyaGetir, dosyaKaydet, dosyaSil, ayarGetir, ayarKaydet, yedekAl, yedektenYukle };
