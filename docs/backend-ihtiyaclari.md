# Frontend'in backend'den ihtiyaçları

Frontend geliştiriciden backend geliştiriciye. Veri biçimi [api.md](api.md) dosyasında; burada yalnızca **hâlâ gereken** işler ve verilen kararlar durur.

Son kontrol: 23 Aralık 2026, `main` (`a150953`).

## Hâlâ gerekenler

| # | İhtiyaç | Neden? | Öneri |
|:---:|---|---|---|
| 1 | Hatanın hangi kutuya ait olduğu (zorunlu değil) | Mesajı formda doğru kutunun altında gösterebilmek için | `{ "hata": "...", "alan": "aciklama" }`. Şimdilik mesaj, gönder düğmesinin üstünde gösteriliyor |
| 2 | Hesap kilitleme sınırını gözden geçirmek (acil değil) | Bir ada 15 dakikada 20 yanlış şifre denenince hesabın sahibi de giremiyor; biri bunu bilerek yapabilir | Sayımı hesap ve internet adresi birlikte olacak şekilde yapmak |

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

- [x] Listeler en fazla 50 kayıt verir. Arama `?arama=` ile, devamı `?sayfa=2` ile istenir (`frontend/gercek-api`).
- [x] Üyelik gereken istek `401` dönerse giriş sayfası açılır (`frontend/surum-2`).
- [ ] `admin` alanı yalnızca admin menüsünü göstermek için kullanılacak (Sürüm 3).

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
