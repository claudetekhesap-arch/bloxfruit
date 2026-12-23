# Frontend görevleri

Sırayla git. Her görev ayrı bir branch ve ayrı bir pull request.
Sayfalar gerçek API'yi kullanır, bu yüzden Live Server ile değil backend ile açılır: `backend/` klasöründe
`npm run dev` çalıştır, <http://127.0.0.1:3000> adresini aç. Kurulum: [backend/README.md](../backend/README.md)

## Sürüm 1: Okuma

### 1. Ana sayfanın görünüşü
`frontend/index.html` ve `frontend/style.css` dosyalarını oluştur. Şimdilik JavaScript yok.

- [x] Üstte menü: site adı, "Şikâyetler", "Şikâyet Et", "Giriş Yap"
- [x] Elle yazılmış üç şikâyet kartı: kullanıcı adı, açıklama, durum, yorum sayısı
- [x] Her durumun kendi rengi var
- [x] Altta "Bu site resmî değildir" yazısı
- [x] Telefonda da düzgün görünüyor

### 2. Kartları veriden oluştur
`frontend/app.js` dosyasını oluştur.

- [x] `fetch("ornek-veri/sikayetler.json")` ile veriyi oku
- [x] Her şikâyet için bir kart oluştur, yazıları `textContent` ile ekle
- [x] Elle yazdığın kartları sil
- [x] Hiç şikâyet yoksa "Henüz şikâyet yok" yaz

### 3. Arama
- [x] Kutuya yazınca yalnızca adı uyan oyuncular kalıyor
- [x] Büyük-küçük harf fark etmiyor

### 4. Detay sayfası
`frontend/sikayet.html` dosyasını oluştur. Veri: `ornek-veri/sikayet-1.json`

- [x] Karta tıklayınca detay sayfası açılıyor
- [x] Açıklama, görsel, YouTube videosu ve yorumlar görünüyor

## Sürüm 2: Katılma

- [x] Kayıt ve giriş sayfası
- [x] Şikâyet formu: kullanıcı adı, açıklama, görsel, YouTube linki
- [x] Yorum yazma kutusu
- [x] Backend'den gelen hata mesajını gösterme

## Sürüm 3: Yönetme

- [ ] Admin sayfası: bekleyen şikâyetler, "Yayınla", "Reddet" ve "Banlandı" düğmeleri

Verideki alanların anlamı [api.md](api.md) dosyasında.
