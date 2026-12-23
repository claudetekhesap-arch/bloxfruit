# Frontend'in backend'den ihtiyaçları

Frontend geliştiriciden backend geliştiriciye. Veri biçimi [api.md](api.md) dosyasında; burada yalnızca **hâlâ gereken** işler ve verilen kararlar durur.

Son kontrol: 23 Aralık 2026, `backend/surum-2` branch'i (`967dd25`).

## Hâlâ gerekenler

| # | İhtiyaç | Neden? | Öneri |
|:---:|---|---|---|
| 1 | `backend/surum-2` için pull request | Frontend'in Sürüm 2 sayfaları bu adresler `main`'e girince gerçekten çalışır | |
| 2 | Hatanın hangi kutuya ait olduğu (zorunlu değil) | Mesajı formda doğru kutunun altında gösterebilmek için | `{ "hata": "...", "alan": "aciklama" }`. Olmazsa mesaj formun üstünde gösterilir |

## Karara bağlananlar

`backend/surum-2` ile cevaplanan sorular:

| Konu | Karar |
|---|---|
| Üye kendi şikâyetlerini nasıl bulur? | `GET /api/ben/sikayetler` |
| Giriş yapmamış kişiye `GET /api/ben` | `401` |
| YouTube linkleri | `watch?v=`, `youtu.be/`, `shorts/`, `embed/`, `live/` |
| Çıkış ve silme cevabı | `204`, gövdesiz |
| İzin verilmeyen durum geçişi | `409` |
| Yayında olmayan şikâyetin görselleri | Yalnızca adminler ve şikâyeti açan kişi açabilir |
| Görseller | Türü içeriğinden denetlenir, WebP olarak yeniden kaydedilir, konum bilgisi silinir |

## Frontend'in uyacağı yeni kurallar

- [ ] Listeler en fazla 50 kayıt verir. Arama tarayıcıda değil `?arama=` ile yapılacak, devamı `?sayfa=2` ile istenecek.
- [ ] Her istek `401` dönebilir; o zaman giriş sayfası açılacak.
- [ ] `admin` alanı yalnızca menüyü göstermek için kullanılacak.

## Sayfalar ve adresler

| Sürüm | Sayfa | Kullanacağı adres |
|:---:|---|---|
| 1 | Ana sayfa | `GET /api/sikayetler` |
| 1 | Detay sayfası | `GET /api/sikayetler/:id` |
| 2 | Her sayfanın menüsü | `GET /api/ben`, `POST /api/cikis` |
| 2 | Kayıt, giriş | `POST /api/kayit`, `POST /api/giris` |
| 2 | Şikâyet Et | `POST /api/sikayetler` |
| 2 | Şikâyetlerim | `GET /api/ben/sikayetler` |
| 2 | Yorum kutusu | `POST /api/sikayetler/:id/yorumlar` |
| 2 | Hesap ayarları | `PATCH /api/ben/sifre`, `DELETE /api/ben/oturumlar` |
| 3 | Şikâyet yönetimi | `/api/admin/sikayetler`, `/api/admin/yorumlar` |
| 3 | Üyeler ve günlük | `/api/admin/uyeler`, `/api/admin/gunluk` |
