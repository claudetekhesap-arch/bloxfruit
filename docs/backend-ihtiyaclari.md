# Frontend'in backend'den ihtiyaçları

Frontend geliştiriciden backend geliştiriciye. Temel anlaşma hâlâ [api.md](api.md); burada o anlaşmanın frontend'de nerede kullanılacağı ve **eksik kalan yerleri** yazar.

"Öneri" yazanlar henüz kararlaştırılmadı. Kabul edilen, `api.md`'ye eklenir.

## Önce bunlara karar verelim

Sürüm 2 sayfalarını etkileyen açık konular:

| # | Eksik | Neden gerekli? | Öneri |
|:---:|---|---|---|
| 1 | Üyenin kendi şikâyetlerini listeleyen adres yok | Yeni şikâyet `bekliyor` olur ve listede çıkmaz. Üye sayfayı kapatınca şikâyetini bir daha bulamaz. | `GET /api/ben/sikayetler`: ana listeyle aynı biçim, tüm durumlar |
| 2 | Hatanın hangi kutuya ait olduğu belli değil | Mesajı formda doğru kutunun altında gösterebilmek için | `{ "hata": "...", "alan": "aciklama" }`; `alan` isteğe bağlı |
| 3 | Giriş yapmamış kişiye `GET /api/ben` ne döner? | Menü her sayfada buna bakıp "Giriş Yap" veya kullanıcı adını gösterecek | `401` |
| 4 | Hangi YouTube linkleri kabul edilir? | Üyeler linki farklı yerlerden kopyalar | `youtube.com/watch?v=`, `youtu.be/`, `youtube.com/shorts/`; backend `videoId`'yi kendisi ayırır |
| 5 | Çıkış ve silme isteği ne döner? | Frontend cevapta JSON arayıp aramayacağını bilmeli | `204`, gövdesiz |
| 6 | İzin verilmeyen durum geçişi ne döner? | README'deki yolculukta örneğin `reddedildi`den `banlandi`ya geçiş yok | `400` ve `hata` metni |

## Sürüm 1: Okuma

Backend tarafı hazır, **yeni bir şey gerekmiyor**.

| Sayfa | Kullandığı adres |
|---|---|
| Ana sayfa | `GET /api/sikayetler` |
| Detay sayfası | `GET /api/sikayetler/:id` |

- Frontend şimdilik örnek veriyle çalışıyor. İki taraf birleşince `frontend/ortak.js` içindeki iki adres değişecek.
- Arama, gelen liste üzerinde tarayıcıda yapılıyor; `?arama=` şimdilik kullanılmıyor.

## Sürüm 2: Katılma

| Sayfa | Kullanacağı adres | Beklenen |
|---|---|---|
| Her sayfanın menüsü | `GET /api/ben`, `POST /api/cikis` | Kullanıcı adı ve `admin` bilgisi |
| Kayıt | `POST /api/kayit` | Hesap açılınca giriş de yapılmış olur. Ad alınmışsa `409` |
| Giriş | `POST /api/giris` | Yanlış bilgide `401`. Mesaj, adın mı şifrenin mi yanlış olduğunu söylemez |
| Şikâyet Et | `POST /api/sikayetler` | `201` ve `id`'yi de içeren şikâyet detayı; frontend detay sayfasına yönlendirir |
| Detay, yorum kutusu | `POST /api/sikayetler/:id/yorumlar` | `201` ve listedekiyle aynı biçimde yorum: `id`, `yazan`, `metin`, `tarih` |
| Detay, bekleyen şikâyet | `GET /api/sikayetler/:id` | Şikâyeti açan kişi ve admin, `bekliyor` ve `reddedildi` durumunu da görür; diğerleri `404` alır |
| Şikâyetlerim (öneri 1) | `GET /api/ben/sikayetler` | Üyenin kendi şikâyetleri |

## Sürüm 3: Yönetme

| Düğme veya bölüm | Kullanacağı adres | Beklenen |
|---|---|---|
| Bekleyenler listesi | `GET /api/admin/sikayetler` | Ana listeyle aynı biçim, tüm durumlar |
| "Yayınla", "Reddet", "Banlandı" | `PATCH /api/admin/sikayetler/:id` | `200` ve güncel detay |
| Şikâyet silme | `DELETE /api/admin/sikayetler/:id` | Kanıt dosyaları da diskten silinir |
| Yorum silme | `DELETE /api/admin/yorumlar/:id` | |

## Her adres için

- Her hata, `hata` alanı olan bir JSON olsun; `413` ve `429` da. Frontend bu metni olduğu gibi gösterecek.
- `kanitlar[].url` aynı siteden açılan bir adres olsun. Dosya adı, yükleyenin verdiği ad olmasın; o adda kişisel bilgi bulunabilir.
- Kullanıcı yazıları olduğu gibi (ham) gelsin. HTML'e karşı korumayı frontend `textContent` ile yapıyor; backend de çevirirse ekranda `&lt;` gibi yazılar çıkar.

## Güvenlik: yalnızca backend'in yapabilecekleri

Frontend'deki kontroller kolaylık içindir, isteği elle gönderen biri onları atlar.

- [ ] Tüm uzunluk, dosya ve yetki kuralları backend'de de kontrol edilir.
- [ ] `bekliyor` ve `reddedildi` şikâyetlerin **görselleri** de gizlidir. Adresi bilen herkes açabiliyorsa şikâyeti gizlemek yetmez.
- [ ] Görselin türüne uzantısından değil içeriğinden bakılır. SVG kabul edilmez, içinde kod çalışabilir.
- [ ] Görseldeki gizli bilgiler (EXIF) silinir. Telefonla çekilen fotoğrafta konum bulunabilir.
- [ ] Oturum çerezi `HttpOnly`, `SameSite=Lax` ve yayında `Secure` olur.
- [ ] Şifreler `scrypt` veya `argon2` gibi yavaş bir yöntemle, özeti alınarak saklanır.
- [ ] Giriş, kayıt, şikâyet ve yorum istekleri sınırlanır (`429`).

## Sonraya kalabilir

- Şikâyet sayısı yüzleri geçince liste sayfalara bölünmeli. O zaman arama da `?arama=` ile backend'de yapılır.
