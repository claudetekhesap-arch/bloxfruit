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
| 2 | `POST /api/sikayetler` | Yeni şikâyet açar | Üye |
| 2 | `POST /api/sikayetler/:id/yorumlar` | Yorum ekler | Üye |
| 3 | `GET /api/admin/sikayetler` | Tüm şikâyetler, bekleyenler dahil | Admin |
| 3 | `PATCH /api/admin/sikayetler/:id` | Durumu değiştirir | Admin |
| 3 | `DELETE /api/admin/sikayetler/:id` | Şikâyeti siler | Admin |
| 3 | `DELETE /api/admin/yorumlar/:id` | Yorumu siler | Admin |

\* `bekliyor` ve `reddedildi` durumundakileri yalnızca adminler ve şikâyeti açan kişi görür; diğerleri `404` alır.

## Şikâyet listesi

`GET /api/sikayetler?arama=hizli` — `arama` isteğe bağlıdır, şikâyet edilen kullanıcı adında arar.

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

- Kullanıcı adı 3-20 karakter; harf, rakam ve alt çizgi. Şifre en az 8 karakter.
- Kayıt, giriş ve `GET /api/ben` aynı cevabı verir: `{ "kullaniciAdi": "MaviKaptan", "admin": false }`
- Oturum, JavaScript'in okuyamadığı (`HttpOnly`) bir çerezde tutulur. Frontend'in bir şey saklaması gerekmez.

## Şikâyet açma

`multipart/form-data` olarak gönderilir (`FormData`):

| Alan | Kural |
|---|---|
| `sikayetEdilen` | Zorunlu, kullanıcı adı kuralıyla aynı |
| `aciklama` | Zorunlu, 20-1000 karakter |
| `gorseller` | En fazla 3 dosya; PNG, JPEG veya WebP; her biri en fazla 5 MB |
| `youtubeLinki` | İsteğe bağlı |

En az bir görsel veya YouTube linki zorunludur. Video dosyası yüklenmez, YouTube linki verilir. Cevap `201` ve şikâyet detayıdır; durum `bekliyor` olur.

## Yorum ve durum

- Yorum: `{ "metin": "..." }`, 1-500 karakter. Yalnızca `inceleniyor` ve `banlandi` durumundaki şikâyetlere yazılır. Cevap `201` ve eklenen yorumdur.
- Durum: `{ "durum": "inceleniyor" }`. Cevap `200` ve şikâyet detayıdır.

## Hatalar

```json
{ "hata": "Açıklama en az 20 karakter olmalı." }
```

`hata` metni kullanıcıya olduğu gibi gösterilebilir.

| Kod | Anlamı |
|:---:|---|
| `400` | Gönderilen bilgi hatalı |
| `401` | Giriş yapılmamış |
| `403` | Yetki yok |
| `404` | Bulunamadı |
| `409` | Kullanıcı adı alınmış |
| `413` | Dosya çok büyük |
| `429` | Çok fazla istek, biraz bekle |
