# API sözleşmesi

Frontend ile backend'in anlaştığı veri biçimi. Tüm adresler `/api` ile başlar, cevaplar JSON'dur, tarihler UTC ve ISO 8601 biçimindedir.

Frontend'i de backend sunar; ikisi aynı adreste çalıştığı için CORS ayarı gerekmez.

## Adresler

| Sürüm | İstek | Ne yapar? | Kim? |
|:---:|---|---|---|
| 1 | `GET /api/sikayetler` | Yayındaki şikâyetler, en yeni üstte | Herkes |
| 1 | `GET /api/sikayetler/:id` | Tek şikâyet ve yorumları | Herkes* |
| 2 | `POST /api/kayit` | Hesap açar ve giriş yapar | Herkes |
| 2 | `POST /api/giris` | Giriş yapar | Herkes |
| 2 | `POST /api/cikis` | Çıkış yapar | Üye |
| 2 | `GET /api/ben` | Giriş yapan kullanıcı | Üye |
| 2 | `GET /api/ben/sikayetler` | Kendi şikâyetleri, bekleyen ve reddedilenler dahil | Üye |
| 2 | `PATCH /api/ben/sifre` | Şifreyi değiştirir | Üye |
| 2 | `DELETE /api/ben/oturumlar` | Tüm cihazlardan çıkar | Üye |
| 2 | `POST /api/sikayetler` | Yeni şikâyet açar | Üye |
| 2 | `POST /api/sikayetler/:id/yorumlar` | Yorum ekler | Üye |
| 3 | `GET /api/admin/sikayetler` | Tüm şikâyetler, bekleyenler dahil | Admin |
| 3 | `PATCH /api/admin/sikayetler/:id` | Durumu değiştirir | Admin |
| 3 | `DELETE /api/admin/sikayetler/:id` | Şikâyeti siler | Admin |
| 3 | `DELETE /api/admin/yorumlar/:id` | Yorumu siler | Admin |
| 3 | `GET /api/admin/uyeler` | Üyeleri listeler | Admin |
| 3 | `PATCH /api/admin/uyeler/:id` | Üyeyi engeller veya engelini kaldırır | Admin |
| 3 | `GET /api/admin/gunluk` | Adminlerin yaptığı işlemler, en yeni üstte | Admin |

\* `bekliyor` ve `reddedildi` durumundakileri yalnızca adminler ve şikâyeti açan kişi görür; diğerleri `404` alır.

## Şikâyet listesi

`GET /api/sikayetler?arama=hizli` — `arama` isteğe bağlıdır, şikâyet edilen kullanıcı adında arar.

Tüm listeler en fazla 50 kayıt verir. Sonraki 50 için `?sayfa=2` yazılır. 50'den az kayıt geldiyse son sayfadır.

Örnek cevap: [`frontend/ornek-veri/sikayetler.json`](../frontend/ornek-veri/sikayetler.json)

| Alan | Açıklama |
|---|---|
| `id` | Şikâyet numarası |
| `sikayetEdilen` | Şikâyet edilen oyuncunun kullanıcı adı |
| `aciklama` | Ne olduğunun anlatımı |
| `durum` | `bekliyor`, `inceleniyor`, `banlandi` veya `reddedildi` |
| `acan` | Şikâyeti açan üyenin kullanıcı adı |
| `tarih` | Açılma zamanı |
| `yorumSayisi` | Yorum sayısı |

## Şikâyet detayı

Örnek cevaplar: [`sikayet-1.json`](../frontend/ornek-veri/sikayet-1.json), [`sikayet-2.json`](../frontend/ornek-veri/sikayet-2.json), [`sikayet-3.json`](../frontend/ornek-veri/sikayet-3.json)

Listedeki alanlara ek olarak:

- `kanitlar`: `tur` alanı `gorsel` ise `url` resmin adresidir. `tur` alanı `youtube` ise `videoId` 11 karakterlik video kimliğidir.
- `yorumlar`: `id`, `yazan`, `metin`, `tarih`. En eski üstte.

## Kayıt ve giriş

```json
{ "kullaniciAdi": "MaviKaptan", "sifre": "..." }
```

- Kullanıcı adı 3-20 karakter; İngilizce harf, rakam ve alt çizgi. Şifre 8-128 karakter.
- Kayıt, giriş ve `GET /api/ben` aynı cevabı verir: `{ "kullaniciAdi": "MaviKaptan", "admin": false }`
- Kayıt `201`, giriş `200` döner. Çıkış `204` döner, cevabın içi boştur.
- Oturum, JavaScript'in okuyamadığı (`HttpOnly`) bir çerezde tutulur. Frontend'in bir şey saklaması gerekmez.
- `admin` alanı yalnızca admin menüsünü göstermek içindir. Yetkiyi her istekte backend denetler.
- Kullanıcı adı `admin` veya `moderator` ile başlayamaz.
- Şifre değiştirme: `{ "eskiSifre": "...", "yeniSifre": "..." }`. Cevap `204`; diğer cihazlardaki oturumlar kapanır.

Oturum kuralları:

- Oturum en fazla 30 gün sürer. 7 gün (adminlerde 1 gün) kullanılmazsa kapanır.
- Bir üyenin aynı anda en fazla 5 oturumu olur. Yenisi açılınca en uzun süredir kullanılmayan kapanır.
- Bu yüzden her istek `401` dönebilir. Frontend o zaman giriş sayfasını açar.

## Şikâyet açma

`multipart/form-data` olarak gönderilir (`FormData`):

| Alan | Kural |
|---|---|
| `sikayetEdilen` | Zorunlu, kullanıcı adı kuralıyla aynı |
| `aciklama` | Zorunlu, 20-1000 karakter |
| `gorseller` | En fazla 3 dosya; PNG, JPEG veya WebP; her biri en fazla 5 MB |
| `youtubeLinki` | İsteğe bağlı |

En az bir görsel veya YouTube linki zorunludur. Video dosyası yüklenmez, YouTube linki verilir. Cevap `201` ve şikâyet detayıdır; durum `bekliyor` olur.

Görseller WebP olarak yeniden kaydedilir ve içlerindeki konum bilgisi silinir. Yayında olmayan şikâyetin görselini de yalnızca adminler ve şikâyeti açan kişi açabilir.

## Yorum ve durum

- Yorum: `{ "metin": "..." }`, 1-500 karakter. Yalnızca `inceleniyor` ve `banlandi` durumundaki şikâyetlere yazılır. Cevap `201` ve eklenen yorumdur.

## Admin

- Şikâyet listesi: `?durum=bekliyor` ve `?arama=` ile süzülür. Bekleyenlerde en eski üsttedir.
- Durum değiştirme: `{ "durum": "inceleniyor" }`. Cevap `200` ve şikâyet detayıdır. İzin verilmeyen geçiş `409` alır:

| Şu anki durum | Geçebileceği durumlar |
|---|---|
| `bekliyor` | `inceleniyor`, `reddedildi` |
| `inceleniyor` | `banlandi`, `reddedildi` |
| `banlandi`, `reddedildi` | `inceleniyor` (kararı geri alma) |

- Silme: Cevap `204`, içi boştur.
- Üye: `id`, `kullaniciAdi`, `admin`, `engelli`, `kayitTarihi` (`null` olabilir), `sikayetSayisi`, `yorumSayisi`. `?arama=` ile süzülür.
- Engelleme: `{ "engelli": true }`. Cevap `200` ve üyedir. Üyenin oturumları hemen kapanır. Adminler engellenemez.
- Günlük kaydı: `id`, `admin`, `islem`, `hedef`, `ayrinti`, `tarih`. `islem`: `durum`, `sikayet-sil`, `yorum-sil`, `uye-engelle` veya `engel-kaldir`.

## Hatalar

```json
{ "hata": "Açıklama en az 20 karakter olmalı." }
```

`hata` metni kullanıcıya olduğu gibi gösterilebilir.

| Kod | Anlamı |
|:---:|---|
| `400` | Gönderilen bilgi hatalı |
| `401` | Giriş yapılmamış |
| `403` | Yetki yok, hesap engelli veya eski şifre yanlış |
| `404` | Bulunamadı |
| `409` | Kullanıcı adı alınmış veya bu durum değişikliğine izin yok |
| `413` | Dosya çok büyük |
| `429` | Çok fazla istek, biraz bekle |
