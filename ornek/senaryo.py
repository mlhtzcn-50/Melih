"""Paylaştırma hesap akışı – örnek senaryo (prototip, sadece doğrulama için).

Tüm tutarlar tam sayı kuruş. Kesirler Fraction ile hesaplanır.
Yuvarlama farkı en küçük paya eklenir.
"""
from fractions import Fraction as F

K = 100  # 1 TL = 100 kuruş


def tl(x):
    return round(x * K)


def fmt(k):
    s = f"{abs(k) // K:,}".replace(",", ".") + f",{abs(k) % K:02d}"
    return ("-" if k < 0 else "") + s


# ---- AYARLAR ----
TAPU_HARCI = F(2, 100)       # %2 (elle girilir)
DAMGA = F(569, 100000)       # binde 5,69

# ---- GİRDİ ----
kalemler = {
    "K1 Taşınmaz": dict(bedel=tl(1_000_000), kdv=F(20, 100), tasinmaz=True, alici="C"),
    "K2 Araç": dict(bedel=tl(200_000), kdv=F(20, 100), tasinmaz=False, alici=None),
}
# Kalem bazında asıl paydaş payları (B ölü)
paylar = {
    "K1 Taşınmaz": {"A": F(1, 2), "B": F(1, 4), "C": F(1, 4)},
    "K2 Araç": {"A": F(1, 3), "B": F(1, 6), "C": F(1, 6), "E": F(1, 3)},
}
# Ölen paydaşın mirasçıları (C aynı zamanda asıl paydaş)
mirasci = {"B": {"C": F(1, 2), "D": F(1, 2)}}

ortak_masraf = {
    "İlam harcı": tl(5000),
    "Mahkeme vekâlet": tl(30000),
    "Memurluk vekâlet": tl(20000),
    "Yargılama masrafı": 450055,
    "Memurluk masrafı": 200033,
}
onama_harci = {"tutar": tl(3000), "istinaf_eden": "A"}
veraset = {"C": tl(2000), "D": tl(3000)}
icra = {"A": tl(40000), "D": tl(500000)}


def dagit(toplam, oranlar):
    """toplam kuruşu oranlara böl; artan kuruş en küçük orana eklenir."""
    ham = {k: int(toplam * v) for k, v in oranlar.items()}  # aşağı yuvarla
    fark = toplam - sum(ham.values())
    en_kucuk = min(oranlar, key=lambda k: (oranlar[k], k))
    ham[en_kucuk] += fark
    return ham


# 1) Kişi bazında efektif pay (miras birleştirilir)
def kisi_paylari(kalem):
    s = {}
    for p, o in paylar[kalem].items():
        if p in mirasci:
            for m, mo in mirasci[p].items():
                s[m] = s.get(m, 0) + o * mo
        else:
            s[p] = s.get(p, 0) + o
    assert sum(s.values()) == 1, (kalem, sum(s.values()))
    return s


kp = {k: kisi_paylari(k) for k in kalemler}
kisiler = sorted({p for d in kp.values() for p in d})

# 2) Brüt
brut = {k: dagit(v["bedel"], kp[k]) for k, v in kalemler.items()}
brut_top = {p: sum(brut[k].get(p, 0) for k in kalemler) for p in kisiler}
genel_brut = sum(brut_top.values())
assert genel_brut == sum(v["bedel"] for v in kalemler.values())

# 3) Tapu harcı (alıcı paydaş kendi payına ödemez)
tapu = {p: 0 for p in kisiler}
for k, v in kalemler.items():
    if not v["tasinmaz"]:
        continue
    toplam_harc = int(v["bedel"] * TAPU_HARCI)
    oranlar = {p: o for p, o in kp[k].items() if p != v["alici"]}
    # alıcı payı hariç; kişiye düşen = harç × pay
    for p, o in oranlar.items():
        tapu[p] += int(toplam_harc * o)

# 4) Ortak masraf: toplam brüt hak oranında
ortak_toplam = sum(ortak_masraf.values())
oran_brut = {p: F(brut_top[p], genel_brut) for p in kisiler}
masraf = dagit(ortak_toplam, oran_brut)

# 5) Onama harcı
onama = {p: 0 for p in kisiler}
onama[onama_harci["istinaf_eden"]] = onama_harci["tutar"]

# 6) Net, veraset, icra
sonuc = {}
for p in kisiler:
    once = brut_top[p] - masraf[p] - tapu[p] - onama[p] - veraset.get(p, 0)
    borc = icra.get(p, 0)
    icraya = min(borc, max(once, 0))
    sonuc[p] = dict(once=once, icraya=icraya, net=once - icraya)

# ---- Bilgi: KDV / damga (düşülmez) ----
bilgi = {}
for k, v in kalemler.items():
    muaf = kp[k].get(v["alici"], F(0)) if v["alici"] else F(0)
    kdv_taban = F(v["bedel"]) * (1 - muaf)
    bilgi[k] = dict(
        muaf=muaf,
        kdv=int(kdv_taban * v["kdv"]),
        damga=round(F(v["bedel"]) * DAMGA),  # muafiyet yok, tam bedel
    )

# ---- ÇIKTI ----
print("== KİŞİ PAYLARI (efektif) ==")
for k in kalemler:
    print(k, {p: str(o) for p, o in kp[k].items()})
print("\n== BRÜT ==")
for p in kisiler:
    print(p, {k: fmt(brut[k].get(p, 0)) for k in kalemler}, "toplam", fmt(brut_top[p]))
print("\nOrtak masraf toplamı:", fmt(ortak_toplam))
print(f"{'Kişi':<4}{'Brüt':>15}{'Masraf':>12}{'Tapu':>12}{'Onama':>10}{'Veraset':>10}{'İcraya':>14}{'NET':>15}")
for p in kisiler:
    r = sonuc[p]
    print(f"{p:<4}{fmt(brut_top[p]):>15}{fmt(masraf[p]):>12}{fmt(tapu[p]):>12}"
          f"{fmt(onama[p]):>10}{fmt(veraset.get(p, 0)):>10}{fmt(r['icraya']):>14}{fmt(r['net']):>15}")
print("\n== BİLGİ (düşülmez) ==")
for k, b in bilgi.items():
    print(k, "KDV muaf pay:", b["muaf"], "KDV:", fmt(b["kdv"]), "Damga (muafiyetsiz):", fmt(b["damga"]))

# ---- KONTROL ----
toplam_net = sum(r["net"] for r in sonuc.values())
toplam_icra = sum(r["icraya"] for r in sonuc.values())
kesinti = ortak_toplam + sum(tapu.values()) + onama_harci["tutar"] + sum(veraset.values())
print("\nKONTROL: brüt =", fmt(genel_brut))
print("net + icra + kesinti =", fmt(toplam_net + toplam_icra + kesinti))
assert genel_brut == toplam_net + toplam_icra + kesinti
assert sum(masraf.values()) == ortak_toplam
print("TAMAM ✔")
