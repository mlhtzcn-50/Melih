const { contextBridge, ipcRenderer } = require('electron');

const cagir = (kanal) => (...a) => ipcRenderer.invoke(kanal, ...a);

contextBridge.exposeInMainWorld('api', {
  pencere: {
    kucult: cagir('pencere:kucult'),
    buyut: cagir('pencere:buyut'),
    kapat: cagir('pencere:kapat'),
    durum: (fn) => ipcRenderer.on('pencere:durum', (_e, d) => fn(d)),
  },
  dosya: {
    liste: cagir('dosya:liste'),
    getir: cagir('dosya:getir'),
    kaydet: cagir('dosya:kaydet'),
    sil: cagir('dosya:sil'),
  },
  ayar: {
    getir: cagir('ayar:getir'),
    kaydet: cagir('ayar:kaydet'),
    resimSec: cagir('ayar:resimSec'),
    hazirLogo: cagir('ayar:hazirLogo'),
  },
  cikti: {
    pdf: cagir('cikti:pdf'),
    pdfToplu: cagir('cikti:pdfToplu'),
    word: cagir('cikti:word'),
  },
  yedek: {
    al: cagir('yedek:al'),
    yukle: cagir('yedek:yukle'),
  },
  surum: cagir('uygulama:surum'),
});
