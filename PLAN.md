# Paylaştırma Programı – Plan (Sulh Hukuk Mahkemesi Satış Memurluğu, İzale-i Şuyu)

Durum: Sürüm 1.0 kodlandı (Electron + SQLite/sql.js). Ayrıntı: README.md.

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
9. Damga vergisi (sadece bilgi amaçlı): ihale bedeli üzerinden binde 5,69 (Ayarlar'dan değiştirilebilir). İhale alıcısı öder, paylaştırmadan düşülmez. KDV'den farklı olarak alıcı paydaş için muafiyet yoktur; toplam ihale bedeli üzerinden hesaplanır.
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
- İcra dairesi müzekkeresi (bkz. 6.4).
- Banka ödeme listesi ve hesap açma talebi (bkz. 6.5).
- Nihai çıktı PDF: sağ üstte MT logosu, sağ altta satış memuru imzası (son satırdan iki satır aşağıda). Logo ve imza sayfaya gömülür, düzenleme kilitlenir.
- Word: imzasız taslak (Word'de silinmezlik garanti edilemez).

## 6. Onaylanan Taslaklar

### 6.1 Genel Paylaştırma Cetveli (PDF, A4 yatay)
Sağ üst MT logosu; başlık (mahkeme/memurluk, esas no, satış tarihi, istinaf eden). Bölümler:
- A) Kalemler: sıra, kalem, alıcı, ihale bedeli (KDV hariç).
- B) Ortak kesintiler: ilam harcı, onama harcı (istinaf eden), mahkeme vekâlet, memurluk vekâlet, yargılama masrafı, memurluk masrafı, tapu satış harcı (kalem bazında).
- C) Paylaştırma: paydaş, kalem bazında brüt, toplam brüt, ortak masraf, tapu harcı, onama harcı, veraset vergisi, icra borcu, net ödenecek.
- D) İcra dairesine gönderilecekler: paydaş, daire, dosya no, IBAN, tutar.
- E) Bilgi (ödemeden düşülmez): kalem, bedel, KDV oranı ve tutarı, damga (‰5,69, muafiyetsiz, toplam bedel üzerinden).
- Kontrol satırı: brüt toplam = net + kesintiler + icra.
- Sağ altta imza görseli (iki satır altta), altında ad/unvan/sicil.
- Çok kalem/paydaşta sığmazsa kalem bazlı sayfalara bölünür.

### 6.2 Kişisel Tevzi Tablosu (paydaş başına bir sayfa)
Logo, dosya bilgisi, paydaş adı; kalem bazlı pay ve brüt tutar; kendisine düşen masraf ve harçlar; şahsi kalemler (veraset, icra); net ödenecek. Başka paydaşın bilgisi yok. Sağ altta imza.

### 6.3 Ekranlar
1. Dosya listesi: arama, yeni dosya, durum (taslak/kesinleşti).
2. Sihirbaz: Dosya, Kalemler (KDV oranı açılır liste), Paydaşlar (pay tablosu, mirasçı alt satırı, toplam pay kontrolü), Masraflar, Şahsi kalemler.
3. Önizleme: cetvel, KDV/damga bilgi paneli, kontrol toplamı, uyarılar.
4. Çıktı: PDF cetvel, PDF kişisel tevzi (tümü/seçili), icra yazıları, Word taslak.
5. Ayarlar: oranlar, KDV listesi, damga, memur bilgisi, logo/imza yükleme.

### 6.4 İcra Dairesi Müzekkeresi
- Antet: sağ üst MT logosu; T.C. / mahkeme adı / Satış Memurluğu (Ayarlar'dan).
- Sayı elle girilir. Konu: paylaştırma bedelinin gönderilmesi.
- Muhatap: icra müdürlüğü, ilgi: icra esas no.
- Metin: ortaklığın giderilmesi dosyasında satışı yapılan kalemlerden borçlu (ad, TC) adına düşen paydan, ilgi dosyadaki borç (borç tutarı yazılır) için ... TL'nin müdürlük IBAN hesabına gönderilmiş olduğu, bilgi edinilmesi rica edilir.
- Ödeme tarihi, dekont no alanları. Sağ altta imza.

### 6.5 Banka Ödemesi
- Paydaşlara ödeme bankadan yapılır; paydaş imzası/ödeme belgesi gerekmez.
- Paydaş kaydında IBAN alanı isteğe bağlıdır. IBAN'ı olmayan paydaşlar listelenir ve bankadan hesap açılması talep edilir (hesap açma talebi yazısı çıktısı).
- Banka ödeme listesi: paydaş, TC, IBAN, net tutar.

## 7. Uygulama Kararları (v1.0)
- Electron, özel başlık çubuğu (standart Windows çerçevesi yok), 7 tema: Gece, Grafit, Okyanus, Bordo, Zümrüt, Gündüz, Kum.
- Veri: sql.js (SQLite, derleme gerektirmez), kullanıcı veri klasöründe tek dosya; yedek al/yükle.
- İmzalı PDF: AES-256 şifreli, sahip parolası rastgele ve saklanmaz; düzenleme/not ekleme kapalı, yazdırma/kopyalama açık.
- Word taslak: imzasız, logosuz, HTML tabanlı .doc.
- Kesinleştir: dosyayı düzenlemeye kilitler (hatalar varken kesinleşmez); kilit açılabilir.
- Hatalar (pay toplamı ≠ 1, eksik mirasçı vb.) giderilmeden imzalı PDF alınamaz.
- Windows exe: GitHub Actions (windows-latest) ile kurulum + taşınabilir sürüm.

## 8. Sıradaki Adımlar
1. Kullanıcı gerçek bir dosyayla deneyecek, geri bildirime göre düzeltme.
