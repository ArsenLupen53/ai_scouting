<div align="center">

# ⚽ AI Scouting

**Top 5 Avrupa ligi ve Trendyol Süper Lig için yapay zeka destekli futbolcu scouting platformu**

Açık veriden eğitilmiş modellerle oyuncuların **adil değerini**, **12 ay sonraki piyasa değerini** ve **potansiyelini** tahmin eder,
**benzer oyuncuları** bulur ve her oyuncu için **Türkçe scout raporu** yazar.
Hiçbir dış API veya dil modeli kullanmaz.

![Python](https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white)
![LightGBM](https://img.shields.io/badge/LightGBM-4.x-2E7D32)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![Colab](https://img.shields.io/badge/Google%20Colab-F9AB00?logo=googlecolab&logoColor=white)
[![License: MIT](https://img.shields.io/badge/Lisans-MIT-yellow.svg)](LICENSE)

<img src="docs/kesif.png" alt="Oyuncu keşif ekranı" width="900">

</div>

---

## İçindekiler

- [Özellikler](#özellikler)
- [Nasıl çalışıyor?](#nasıl-çalışıyor)
- [Hızlı başlangıç](#hızlı-başlangıç)
  - [1. Modelleri Google Colab'de eğit](#1-modelleri-google-colabde-eğit)
  - [2. Backend'i çalıştır](#2-backendi-çalıştır)
  - [3. Frontend'i çalıştır](#3-frontendi-çalıştır)
- [Modeller ve test sonuçları](#modeller-ve-test-sonuçları)
- [API](#api)
- [Proje yapısı](#proje-yapısı)
- [Sık karşılaşılan sorunlar](#sık-karşılaşılan-sorunlar)
- [Sınırlar](#sınırlar)
- [Lisans](#lisans)

## Özellikler

| | Özellik | Açıklama |
|---|---|---|
| 💰 | **Adil değer** | Oyuncunun sadece saha performansına göre ne kadar etmesi gerektiği. Piyasa değeri bunun çok altındaysa *"değerinin altında"* olarak işaretlenir. |
| 📈 | **12 ay değer tahmini** | Bir yıl sonraki piyasa değeri ve yüzde değişim. |
| 🌱 | **Potansiyel skoru** | 23 yaş ve altı oyuncular için önümüzdeki 2 yılın zirve değer tahmini, 0-100 skora çevrilir. |
| 🔍 | **Benzer oyuncu bulma** | Oyun profili benzerliği. *"Daha genç"*, *"%40 daha ucuz"* ve *"aynı rol"* filtreleri var. |
| 📝 | **Scout raporu** | Model çıktılarından şablonla üretilen Türkçe rapor: özet, oyun profili, güçlü/zayıf yönler, değer, potansiyel, riskler ve sonuç. |
| 🧠 | **Açıklanabilirlik** | Her tahmin için modeli en çok etkileyen özellikler (SHAP katkıları) gösterilir. |
| 📊 | **Rol içi yüzdelik dilimler** | Oyuncunun aynı roldeki (≥ 900 dk) oyunculara göre yeri. |

<div align="center">
<img src="docs/oyuncu.png" alt="Oyuncu detay sayfası" width="900">
</div>

## Nasıl çalışıyor?

```mermaid
flowchart LR
    A[(Transfermarkt<br/>açık veri seti)] --> B[01 · Veri hazırlama<br/>oyuncu-sezon özellikleri]
    B --> C[02 · Model eğitimi<br/>3 × LightGBM]
    B --> D[03 · Benzerlik +<br/>yüzdelikler + export]
    C --> D
    D --> E[[ai_scouting_artifacts.zip]]
    E --> F[FastAPI backend<br/>+ rapor üretici]
    F --> G[Next.js arayüz]

    subgraph Colab [Google Colab]
        B
        C
        D
    end
    subgraph Lokal [Bilgisayarın]
        F
        G
    end
```

Ağır işler **Google Colab**'de yapılır: veri indirme, özellik çıkarma ve model eğitimi.
Colab sonunda tek bir zip dosyası üretir. Lokaldeki uygulama sadece bu dosyaları okur, bu yüzden hızlı ve hafif çalışır.

**Veri:** [dcaribou/transfermarkt-datasets](https://github.com/dcaribou/transfermarkt-datasets)
(Kaggle: [`davidcariboo/player-scores`](https://www.kaggle.com/datasets/davidcariboo/player-scores)).
Veri seti 2012/13 sezonundan beri maçları, ilk 11'leri, maç olaylarını (gol tipi, asist tipi, oyuncu değişikliği) ve piyasa değeri geçmişini içerir.

**Kapsanan ligler (6):** 🏴󠁧󠁢󠁥󠁮󠁧󠁿 Premier League · 🇪🇸 LaLiga · 🇮🇹 Serie A · 🇩🇪 Bundesliga · 🇫🇷 Ligue 1 · 🇹🇷 Süper Lig
(son sezonda toplam 3.229 oyuncu, bunların 556'sı Süper Lig'de)

<details>
<summary><b>Başka bir lig eklemek</b></summary>

`notebooks/01_veri_hazirlama.ipynb` içindeki `LEAGUES` sözlüğüne ligin Transfermarkt kodunu ekle ve üç notebook'u tekrar çalıştır.
Arayüz ve rapor yeni ligi otomatik olarak tanır. Kodlar veri setindeki `competitions.csv` dosyasında
(ör. `NL1` Eredivisie, `PO1` Liga Portugal, `BE1` Jupiler Pro League).

```python
LEAGUES = {"GB1": "Premier League", "ES1": "LaLiga", "IT1": "Serie A", "L1": "Bundesliga", "FR1": "Ligue 1",
           "TR1": "Süper Lig", "NL1": "Eredivisie"}
```
</details>

## Hızlı başlangıç

### Gereksinimler

- Bir Google hesabı (Colab ve Drive için)
- Python **3.10+**
- Node.js **20+**

### 1. Modelleri Google Colab'de eğit

Notebook'ları aşağıdaki sırayla aç ve her birinde **Çalışma zamanı → Tümünü çalıştır**'a bas:

| # | Notebook | Ne yapar | Süre |
|---|---|---|---|
| 1 | [![Colab'de aç](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/ArsenLupen53/ai_scouting/blob/main/notebooks/01_veri_hazirlama.ipynb) `01_veri_hazirlama` | Veriyi indirir, oyuncu-sezon özelliklerini çıkarır | ~5 dk |
| 2 | [![Colab'de aç](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/ArsenLupen53/ai_scouting/blob/main/notebooks/02_modeller.ipynb) `02_modeller` | 3 modeli eğitir, zamana göre test eder | ~2 dk |
| 3 | [![Colab'de aç](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/ArsenLupen53/ai_scouting/blob/main/notebooks/03_benzerlik_ve_export.ipynb) `03_benzerlik_ve_export` | Benzerlik vektörlerini ve yüzdelikleri hesaplar, zip'i üretir | ~1 dk |

- İlk hücre **Google Drive erişimi** ister. Onayla: veriler `MyDrive/ai_scouting/` klasörüne kaydedilir ve notebook'lar birbirinin çıktısını oradan okur.
- GPU **gerekmez**, varsayılan CPU çalışma zamanı yeterli.
- Son notebook `ai_scouting_artifacts.zip` dosyasını bilgisayarına indirir. Dosya Drive'da `MyDrive/ai_scouting/` altında da durur.

> 💡 **Daha iyi skor için:** `02_modeller` notebook'unda `TUNE = True` yaparsan Optuna ile hiperparametre araması da çalışır (+10-20 dk).

### 2. Backend'i çalıştır

```bash
git clone https://github.com/ArsenLupen53/ai_scouting.git
cd ai_scouting

# Colab'den inen zip'i backend/data klasörüne aç
unzip ~/Downloads/ai_scouting_artifacts.zip -d backend/data

cd backend
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

`Veri yüklendi: 3229 oyuncu, sezon 2025` satırını görürsen backend hazır. API dokümantasyonu: http://localhost:8000/docs

### 3. Frontend'i çalıştır

Yeni bir terminalde:

```bash
cd ai_scouting/frontend
npm install
npm run dev
```

Tarayıcıda **http://localhost:3000** adresini aç. 🎉

> Frontend, `/api` isteklerini otomatik olarak `http://127.0.0.1:8000` adresine yönlendirir.
> Backend başka bir adresteyse: `API_URL=http://adres:port npm run dev`

## Modeller ve test sonuçları

Üç model de **LightGBM** ile eğitilir. Değerlendirme **zamana göre** yapılır: modeller eski sezonlarla eğitilir, hiç görmedikleri
son sezonlarda test edilir. Böylece gelecekten bilgi sızmaz. Sonra modeller tüm veriyle yeniden eğitilir.

| Model | Ne tahmin ediyor? | Medyan hata | Baz çizgi | Spearman |
|---|---|---|---|---|
| **Adil değer** | Değer bilgisi *olmadan*, sadece saha verisiyle güncel piyasa değeri | **%39** | %71 (lig+rol medyanı) | 0,92 |
| **12 ay değer** | 1 yıl sonraki piyasa değeri | **%25** | %36 (değer aynı kalır) | 0,93 |
| **Potansiyel** | 23 yaş altı için sonraki 2 yılın zirve değeri | %42 | %40 (bugünkü değer) | 0,84 |

<sub>Test sezonları: adil değer 2024/25–2025/26, 12 ay değer 2023/24–2024/25, potansiyel 2022/23–2023/24. Veri kesiti: Haziran 2026.</sub>

> ⚠️ Potansiyel modeli ortalama hatada (MAE) baz çizgiyi geçiyor, medyan hatada geçemiyor. 23 yaş altı oyuncuların gelişimini
> tahmin etmek zor bir problem; bu skoru kesin bir tahmin olarak değil, **sıralama aracı** olarak kullan.

<details>
<summary><b>Kullanılan özellikler</b></summary>

- **Performans:** dakika, süre payı, ilk 11 oranı, 90 dk başına gol/asist, penaltısız G+A, takım gollerindeki payı
- **Gol tipi:** kafa, sol ayak, sağ ayak, penaltı, serbest vuruş, uzaktan
- **Asist tipi:** pas, orta, korner, kazandırılan penaltı
- **Pozisyon dağılımı:** 13 pozisyonda oynama oranı (kadro verisinden)
- **Takım gücü:** maç başı puan, averaj, lig sırası
- **Tecrübe:** Avrupa kupası / Şampiyonlar Ligi dakikası, lig kariyeri dakikası
- **Trend:** önceki sezona göre süre payı ve G+A değişimi
- **Disiplin ve sağlık:** kart oranı, sakatlıkla oyundan çıkma
- **Değer** (sadece 12 ay ve potansiyel modellerinde): güncel değer, 1 yıl önceki değer, kariyer zirvesi

</details>

<details>
<summary><b>Benzer oyuncu modeli nasıl çalışıyor?</b></summary>

Her oyuncu için bir **oyun profili vektörü** oluşturulur:

1. **Pozisyon dağılımı:** sahada hangi pozisyonlarda ne oranla oynadığı. Bu bölüm daha yüksek ağırlıkla vektöre girer.
2. **Üretim profili:** 90 dk başına gol, asist, kafa golü, sol/sağ ayak golü, ortadan/pastan asist, penaltı...
3. **Rol bilgisi:** süre payı, ilk 11 oranı, kaptanlık, takım gollerindeki pay, boy

Az oynayan oyuncuların oranları rol ortalamasına doğru **büzülür** (shrinkage). Böylece 200 dakikalık şans eseri istatistikler
benzerliği bozmaz. Oyuncular arasında **kosinüs benzerliği** hesaplanır.

</details>

<details>
<summary><b>Scout raporu nasıl üretiliyor?</b></summary>

Rapor `backend/app/report.py` içinde **kural tabanlı şablonlarla** üretilir:

- Yüzdelik ≥ 80 → *güçlü yön*, ≤ 30 → *gelişim alanı*
- Adil değer, piyasa değerinden %40+ yüksekse → *değerinin altında*
- 12 ay tahminini artıran ve azaltan etkenler, modelin SHAP katkılarından alınır
- Riskler: az süre, sakatlıkla çıkışlar, kırmızı kartlar, yaş, biten sözleşme
- Sonuçta etiketler birleştirilip bir tavsiye cümlesi yazılır

</details>

## API

Backend çalışırken interaktif dokümantasyon: **http://localhost:8000/docs**

| Endpoint | Açıklama |
|---|---|
| `GET /api/meta` | Sezon, ligler, roller, model test metrikleri |
| `GET /api/players` | Oyuncu listesi (filtre + sıralama + sayfalama) |
| `GET /api/players/{id}` | Detay: istatistikler, yüzdelikler, model açıklamaları, scout raporu, geçmiş |
| `GET /api/players/{id}/similar` | Benzer oyuncular |

**`/api/players` parametreleri:** `q`, `league` (`GB1,ES1,IT1,L1,FR1,TR1`), `role` (`GK,CB,FB,CM,AM,W,ST`), `age_min`, `age_max`,
`value_min`, `value_max`, `min_minutes`, `sort` (`value`, `potential`, `growth`, `undervalued`, `fair_value`, `ga_p90`, `minutes`, `age`, `name`),
`order` (`asc`/`desc`), `limit`, `offset`

```bash
# Süper Lig'de 23 yaş altı en yüksek potansiyelli 5 oyuncu
curl "http://localhost:8000/api/players?league=TR1&age_max=23&sort=potential&limit=5"

# Bir oyuncuya benzeyen, 23 yaş altı ve 30 M€ altı oyuncular
curl "http://localhost:8000/api/players/937958/similar?age_max=23&value_max=30000000"
```

## Proje yapısı

```
ai_scouting/
├── notebooks/                        # Google Colab (veri + eğitim)
│   ├── 01_veri_hazirlama.ipynb
│   ├── 02_modeller.ipynb
│   └── 03_benzerlik_ve_export.ipynb
├── backend/                          # FastAPI
│   ├── app/
│   │   ├── main.py                   # endpoint'ler
│   │   ├── store.py                  # veri yükleme, filtreleme, benzerlik
│   │   └── report.py                 # Türkçe scout raporu üretici
│   ├── data/                         # ← Colab zip'i buraya açılır (git'e girmez)
│   └── requirements.txt
├── frontend/                         # Next.js
│   ├── app/
│   │   ├── page.tsx                  # keşif listesi
│   │   └── oyuncu/[id]/page.tsx      # oyuncu sayfası
│   ├── components/                   # grafik, yüzdelik barlar, benzer oyuncular...
│   └── lib/                          # API istemcisi, biçimlendirme
└── docs/                             # README görselleri
```

## Sık karşılaşılan sorunlar

<details>
<summary><b>Backend açılırken <code>eksik dosyalar</code> hatası veriyor</b></summary>

`backend/data/` içinde şu dosyalar olmalı: `players.parquet`, `history.parquet`, `valuations.parquet`, `similarity.parquet`,
`meta.json`, `metrics.json`, `feature_labels.json`. Zip'i açarken bunların fazladan bir klasörün içine düşmediğinden emin ol.
Veri başka bir klasördeyse `AI_SCOUTING_DATA=/yol/klasör` ortam değişkenini kullan.
</details>

<details>
<summary><b>Arayüzde "İstek başarısız... Backend çalışıyor mu?" yazıyor</b></summary>

Backend'in 8000 portunda çalıştığından emin ol (`uvicorn app.main:app --port 8000`). Farklı bir porttaysa frontend'i
`API_URL=http://127.0.0.1:PORT npm run dev` ile başlat.
</details>

<details>
<summary><b>Colab'de veri indirme başarısız oluyor</b></summary>

Notebook önce Kaggle'ı, olmazsa projenin kendi sunucusunu dener. İkisi de başarısız olursa
[Kaggle sayfasından](https://www.kaggle.com/datasets/davidcariboo/player-scores) zip'i elle indir ve içindeki CSV'leri
Drive'da `MyDrive/ai_scouting/raw/` klasörüne koy. Notebook bu dosyaları bulunca indirme adımını atlar.
</details>

<details>
<summary><b>Oyuncu fotoğrafları görünmüyor</b></summary>

Fotoğraflar doğrudan Transfermarkt'tan yüklenir. Engellendiğinde arayüz otomatik olarak baş harfleri gösterir.
</details>

## Sınırlar

- **Detaylı olay verisi yok:** Transfermarkt verisinde xG, pas, top kazanma ve pres metrikleri bulunmuyor (FBref de bunları Ocak 2026'da kaldırdı).
  Modeller gol, asist, gol/asist tipi, pozisyon, süre, takım gücü ve değer verisine dayanıyor. Bu yüzden özellikle
  savunma oyuncuları ve kaleciler için profil sınırlı.
- **Lig seviyesi yüzdeliklerde dikkate alınmıyor:** yüzdelik dilimler 6 ligin ortak havuzunda hesaplanır. Süper Lig'deki 0,5 gol/90,
  Premier League'deki 0,5 gol/90 ile aynı sayılır. Değer modelleri ise ligi özellik olarak kullandığı için bu farkı hesaba katar.
- **Hedef, Transfermarkt değeridir:** gerçek transfer bedeli değil, topluluk tahminidir.
- **Veri kesiti:** kullanılan veri seti 6 Temmuz 2026 tarihli ve şu an güncellenmiyor.
- Bu proje bir karar destek aracıdır. Canlı izleme ve video analizinin yerini tutmaz.

## Teşekkür

- Veri: [dcaribou/transfermarkt-datasets](https://github.com/dcaribou/transfermarkt-datasets)
- Kaynak: [Transfermarkt](https://www.transfermarkt.com)

## Lisans

Bu proje [MIT lisansı](LICENSE) ile dağıtılır.

Lisans sadece bu repodaki **kodu** kapsar. Kullanılan veri seti ve oyuncu fotoğrafları kendi kaynaklarının
([transfermarkt-datasets](https://github.com/dcaribou/transfermarkt-datasets), [Transfermarkt](https://www.transfermarkt.com))
kullanım koşullarına tabidir.
