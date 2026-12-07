const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const { PDFDocument } = require('@cantoo/pdf-lib');
const db = require('./db');

let pencere;

function pencereOlustur() {
  pencere = new BrowserWindow({
    width: 1400,
    height: 880,
    minWidth: 1100,
    minHeight: 680,
    frame: false, // standart Windows çerçevesi yok; özel başlık çubuğu
    backgroundColor: '#0f1220',
    show: false,
    title: 'Paylaştırma',
    icon: path.join(__dirname, '..', '..', 'assets', 'mt-logo.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  pencere.removeMenu();
  pencere.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  pencere.once('ready-to-show', () => pencere.show());
  const durum = () => pencere.webContents.send('pencere:durum', { buyuk: pencere.isMaximized() });
  pencere.on('maximize', durum);
  pencere.on('unmaximize', durum);
  // Dış bağlantılar tarayıcıda açılmasın, uygulama içinde gezinme olmasın
  pencere.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  pencere.webContents.on('will-navigate', (e) => e.preventDefault());
}

// ------------------------------------------------------------ PDF üretimi
/**
 * HTML'i gizli pencerede PDF'e çevirir, ardından düzenleme kilitli olarak şifreler.
 * Sahip parolası rastgele üretilir ve hiçbir yerde saklanmaz: logo ve imza
 * değiştirilemez / silinemez. Yazdırma ve okuma serbesttir.
 */
async function htmlToPdf(html, yatay) {
  const gecici = path.join(os.tmpdir(), `paylastirma-${crypto.randomUUID()}.html`);
  fs.writeFileSync(gecici, html, 'utf8');
  const w = new BrowserWindow({ show: false, webPreferences: { sandbox: true, javascript: false } });
  try {
    await w.loadFile(gecici);
    const ham = await w.webContents.printToPDF({
      landscape: !!yatay,
      pageSize: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate: '<div style="width:100%;font-size:8px;text-align:center;color:#555;font-family:Arial">Sayfa <span class="pageNumber"></span> / <span class="totalPages"></span></div>',
    });
    const doc = await PDFDocument.load(ham);
    doc.setProducer('Paylaştırma');
    doc.setCreator('Satış Memurluğu');
    doc.encrypt({
      userPassword: '',
      ownerPassword: crypto.randomBytes(24).toString('hex'),
      permissions: {
        printing: 'highResolution',
        modifying: false,
        copying: true,
        annotating: false,
        fillingForms: false,
        contentAccessibility: true,
        documentAssembly: false,
      },
    });
    return Buffer.from(await doc.save({ useObjectStreams: false }));
  } finally {
    w.destroy();
    fs.rm(gecici, () => {});
  }
}

const guvenliAd = (s) => String(s || 'belge').replace(/[\\/:*?"<>|]+/g, '-').trim();

function ipcKur() {
  ipcMain.handle('pencere:kucult', () => pencere.minimize());
  ipcMain.handle('pencere:buyut', () => (pencere.isMaximized() ? pencere.unmaximize() : pencere.maximize()));
  ipcMain.handle('pencere:kapat', () => pencere.close());
  ipcMain.handle('uygulama:surum', () => app.getVersion());

  ipcMain.handle('dosya:liste', () => db.dosyaListe());
  ipcMain.handle('dosya:getir', (_e, id) => db.dosyaGetir(id));
  ipcMain.handle('dosya:kaydet', (_e, d) => db.dosyaKaydet(d));
  ipcMain.handle('dosya:sil', async (_e, id, esasNo) => {
    const r = await dialog.showMessageBox(pencere, {
      type: 'warning', buttons: ['Vazgeç', 'Sil'], defaultId: 0, cancelId: 0,
      title: 'Dosya silinsin mi?', message: `${esasNo || 'Bu dosya'} kalıcı olarak silinecek.`, detail: 'Bu işlem geri alınamaz.',
    });
    if (r.response !== 1) return false;
    db.dosyaSil(id);
    return true;
  });

  ipcMain.handle('ayar:getir', () => db.ayarGetir());
  ipcMain.handle('ayar:kaydet', (_e, a) => db.ayarKaydet(a));
  ipcMain.handle('ayar:hazirLogo', () => `data:image/png;base64,${fs.readFileSync(path.join(__dirname, '..', '..', 'assets', 'mt-logo.png')).toString('base64')}`);
  ipcMain.handle('ayar:resimSec', async () => {
    const r = await dialog.showOpenDialog(pencere, {
      title: 'Resim seç', properties: ['openFile'],
      filters: [{ name: 'Resim', extensions: ['png', 'jpg', 'jpeg'] }],
    });
    if (r.canceled || !r.filePaths[0]) return null;
    const f = r.filePaths[0];
    const tur = /\.png$/i.test(f) ? 'image/png' : 'image/jpeg';
    return `data:${tur};base64,${fs.readFileSync(f).toString('base64')}`;
  });

  ipcMain.handle('cikti:pdf', async (_e, { html, yatay, ad }) => {
    const r = await dialog.showSaveDialog(pencere, {
      title: 'PDF kaydet', defaultPath: `${guvenliAd(ad)}.pdf`, filters: [{ name: 'PDF', extensions: ['pdf'] }],
    });
    if (r.canceled || !r.filePath) return null;
    fs.writeFileSync(r.filePath, await htmlToPdf(html, yatay));
    shell.openPath(r.filePath);
    return r.filePath;
  });

  ipcMain.handle('cikti:pdfToplu', async (_e, belgeler) => {
    const r = await dialog.showOpenDialog(pencere, { title: 'Klasör seç', properties: ['openDirectory', 'createDirectory'] });
    if (r.canceled || !r.filePaths[0]) return null;
    for (const b of belgeler) fs.writeFileSync(path.join(r.filePaths[0], `${guvenliAd(b.ad)}.pdf`), await htmlToPdf(b.html, b.yatay));
    shell.openPath(r.filePaths[0]);
    return r.filePaths[0];
  });

  // Word taslağı: Word'ün açtığı HTML tabanlı .doc (imzasız, düzenlenebilir)
  ipcMain.handle('cikti:word', async (_e, { html, ad }) => {
    const r = await dialog.showSaveDialog(pencere, {
      title: 'Word taslağı kaydet', defaultPath: `${guvenliAd(ad)} (taslak).doc`, filters: [{ name: 'Word', extensions: ['doc'] }],
    });
    if (r.canceled || !r.filePath) return null;
    const word = html.replace('<html lang="tr">',
      '<html lang="tr" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">');
    fs.writeFileSync(r.filePath, '﻿' + word, 'utf8');
    shell.openPath(r.filePath);
    return r.filePath;
  });

  ipcMain.handle('yedek:al', async () => {
    const r = await dialog.showSaveDialog(pencere, {
      title: 'Yedek al', defaultPath: `paylastirma-yedek-${new Date().toISOString().slice(0, 10)}.sqlite`,
      filters: [{ name: 'Yedek', extensions: ['sqlite'] }],
    });
    if (r.canceled || !r.filePath) return null;
    db.yedekAl(r.filePath);
    return r.filePath;
  });

  ipcMain.handle('yedek:yukle', async () => {
    const r = await dialog.showOpenDialog(pencere, { title: 'Yedekten yükle', properties: ['openFile'], filters: [{ name: 'Yedek', extensions: ['sqlite'] }] });
    if (r.canceled || !r.filePaths[0]) return false;
    const o = await dialog.showMessageBox(pencere, {
      type: 'warning', buttons: ['Vazgeç', 'Yükle'], defaultId: 0, cancelId: 0,
      title: 'Yedekten yükle', message: 'Mevcut tüm veriler yedekteki verilerle değiştirilecek.', detail: 'Önce mevcut verinin yedeğini almanız önerilir.',
    });
    if (o.response !== 1) return false;
    db.yedektenYukle(r.filePaths[0]);
    return true;
  });
}

// Test/taşınabilir kullanım için veri klasörü değiştirilebilir
if (process.env.PAYLASTIRMA_VERI) app.setPath('userData', process.env.PAYLASTIRMA_VERI);

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (pencere) { if (pencere.isMinimized()) pencere.restore(); pencere.focus(); } });
  app.whenReady().then(async () => {
    await db.ac(app.getPath('userData'));
    ipcKur();
    pencereOlustur();
  });
  app.on('window-all-closed', () => app.quit());
}

module.exports = { htmlToPdf };
