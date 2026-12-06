# Paylaştırma

Sulh Hukuk Mahkemesi Satış Memurluğu için izale-i şuyu (ortaklığın giderilmesi) satışlarında
satış bedelinin paylaştırılması programı. Windows masaüstü uygulaması, internet gerektirmez.

Kurallar ve kararlar: [PLAN.md](PLAN.md)

## Kurulum (Windows)

1. GitHub'da **Actions → Windows exe** iş akışının son başarılı çalışmasını açın.
2. **Paylastirma-Windows** dosyasını indirip zipten çıkarın.
3. İki seçenek:
   - `Paylaştırma Setup 1.0.0.exe`: kurulum yapar, masaüstüne kısayol ekler.
   - `Paylastirma-Tasinabilir-1.0.0.exe`: kurulumsuz çalışır (USB bellekten de olur).

İlk açılışta **Ayarlar**'dan mahkeme adı, satış memuru bilgileri, MT logosu ve imza görselini girin.

## Veriler

Tüm dosyalar ve ayarlar bilgisayarda tek bir SQLite dosyasında tutulur:
`%APPDATA%\Paylaştırma\paylastirma.sqlite`. Ayarlar → Yedekleme ile yedek alın.

## Belgeler

- Genel paylaştırma cetveli, kişisel tevzi tabloları, icra müzekkereleri, banka ödeme listesi, hesap açma talebi.
- **İmzalı PDF**: logo ve imza gömülüdür; PDF düzenlemeye karşı şifrelidir (yazdırma ve kopyalama serbest).
- **Word taslak**: imzasız, düzenlenebilir `.doc`.

## Geliştirici

```
npm install
npm start        # uygulamayı aç
npm test         # hesap motoru testleri
npm run dist     # Windows exe (Windows'ta)
```

- `src/shared/engine.js`: hesap motoru (kuruş tabanlı, kesirler BigInt)
- `src/shared/belgeler.js`: belge şablonları
- `src/main/`: Electron ana süreç, SQLite (sql.js), PDF üretimi ve kilitleme
- `src/renderer/`: arayüz (7 tema)
