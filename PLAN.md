# Paylaştırma Programı – Plan (Sulh Hukuk Mahkemesi Satış Memurluğu, İzale-i Şuyu)

Durum: Planlama tamamlandı, kodlama başlamadı.

## 1. Kapsam
- Sadece ortaklığın giderilmesi (izale-i şuyu) satışları.
- Bir dosyada birden fazla kalem olabilir: taşınmaz ve araç.
- Tek kullanıcı (satış memuru). Windows, internetsiz masaüstü exe.
- Önerilen teknoloji: Electron + SQLite (yerel veri). Alternatif: .NET WPF.

## 2. Veri Yapısı
- Dosya: esas no, tarihler, mahkeme bilgileri.
- Kalem (taşınmaz/araç): ihale bedeli (KDV hariç girilir), alıcı, KDV oranı seçimi, pay tablosu.
- Paydaş: ad, TC, pay/payda (kalem bazında değişebilir). Ölen paydaşın altında mirasçılar (pay/payda). Mirasçı aynı zamanda asıl paydaş olabilir; kişisel tabloda tek kişi olarak birleşir.
- Şahsi kalemler: icra borcu (icra dairesi, dosya no, borç tutarı, IBAN), veraset intikal vergisi (elle girilir, mirasa konu paydan düşülür).
- İstinaf eden: onama harcının sorumlusu.

## 3. Hesap Kuralları
1. Her kalemde brüt pay = ihale bedeli × pay oranı.
2. Tapu satış harcı (sadece taşınmaz): pay oranında bölünür; ihale alıcısı paydaşsa kendi payına harç ödemez.
3. Ortak masraflar tek cetvelde toplam girilir: ilam harcı, mahkeme vekâlet ücreti, satış memurluğu vekâlet ücreti, yargılama masrafı, satış memurluğu masrafı. Kişiye yansıma: her kişinin tüm kalemlerdeki toplam brüt hakkı oranında.
4. Onama harcı: sadece istinaf edene yazılır.
5. Şahsi kalemler ilgili kişinin payından düşülür.
6. İcra borcu varsa pay (borç kadar) icra dairesine gider; borç payı aşarsa pay tamamen gider; fazla kalırsa şahsa ödenir. Birden fazla borç olsa da tek icra dairesine gönderilir, dağıtım dairenin işidir. Alacaklı sıralaması hesaplanmaz.
7. Kuruş yuvarlama farkı en küçük paya eklenir.
8. KDV (sadece bilgi amaçlı): oran kalem bazında seçilir (%0, 1, 8, 10, 18, 20). İhale bedeli KDV hariç girilir, KDV üstüne eklenir. Alıcı öder, maliye veznesine yatırılır; paylaştırmadan düşülmez. Alıcı paydaşsa kendi payı oranında KDV hesaplanmaz. Taşınmaz ve araç için aynı seçim.
9. Damga vergisi (sadece bilgi amaçlı): ihale bedeli üzerinden binde 5,69 (Ayarlar'dan değiştirilebilir). KDV ile aynı şartlar: alıcıya ait, paylaştırmadan düşülmez, alıcı paydaşsa kendi payı oranında hesaplanmaz.
10. KDV ve damga vergisi ekranda ve cetvelde ayrı satır olarak, hesap dökümüyle gösterilir (teftiş kontrolü için).

## 4. Ekranlar
1. Dosya listesi.
2. Dosya sihirbazı: kalemler, paydaşlar/mirasçılar, masraflar, şahsi kalemler.
3. Hesap önizleme: kişi bazında brüt, kesintiler, net, kontrol toplamı.
4. Çıktı.
5. Ayarlar: tüm oranlar (harç, tellaliye, KDV seçenekleri, damga), satış memuru bilgileri (ad, unvan, sicil), MT logosu, imza görseli, mahkeme/memurluk bilgileri. Hepsi değiştirilebilir.

## 5. Çıktılar
- Genel paylaştırma cetveli.
- Kişisel tevzi tablosu (paydaş sadece kendi payını ve masraflarını görür; diğerlerinin bilgisi yok).
- İcra dairesi yazısı / ödeme belgesi.
- Nihai çıktı PDF: sağ üstte MT logosu, sağ altta satış memuru imzası (son satırdan iki satır aşağıda). Logo ve imza sayfaya gömülür, düzenleme kilitlenir.
- Word: imzasız taslak (Word'de silinmezlik garanti edilemez).

## 6. Sıradaki Adımlar
1. Cetvel ve ekran taslakları (örnek şablon yoksa birlikte tasarlanacak).
2. Metin kalıpları (icra yazısı, antet) netleştirilecek.
3. Teknoloji kesinleştirilip kodlamaya geçilecek.
