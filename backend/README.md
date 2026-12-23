# Backend

Node.js 26, Express ve Node'un yerleşik SQLite'ı. Komutlar `backend/` klasöründe çalıştırılır.
PowerShell `npm` komutunu engellerse yerine `npm.cmd` yazın.

| Komut | Ne yapar? |
|---|---|
| `npm install` | Paketleri kurar (ilk seferde) |
| `npm run ornek-veri` | Boş veritabanına örnek şikâyetleri yükler |
| `npm run dev` | Sunucuyu açar, kod değişince yeniden başlatır |
| `npm test` | Testleri çalıştırır |
| `npm run hesap -- admin-yap KullaniciAdi` | Kayıtlı üyeyi admin yapar |
| `npm run hesap -- admin-kaldir KullaniciAdi` | Admin yetkisini alır |
| `npm run hesap -- sifre-sifirla KullaniciAdi` | Şifresini unutan üyeye geçici şifre verir |

İlk admin için önce siteden normal bir hesap açılır, sonra `admin-yap` çalıştırılır. Siteden admin yetkisi verilemez.

## Ayarlar

Hepsi isteğe bağlıdır, ortam değişkeni olarak verilir.

| Ad | Ne işe yarar? |
|---|---|
| `PORT`, `HOST` | Sunucunun adresi (varsayılan `127.0.0.1:3000`) |
| `VERITABANI` | Veritabanı dosyasının yolu |
| `NODE_ENV=production` | Yayında mutlaka verilir; oturum çerezi yalnızca HTTPS ile gönderilir |
| `ARA_SUNUCU_SAYISI` | Site nginx gibi bir ara sunucunun arkasındaysa kaç tane olduğu (genelde `1`) |

API: <http://127.0.0.1:3000/api/sikayetler>. Aynı adres `frontend/` klasöründeki sayfaları da sunar.

Veriler `backend/veri.db` dosyasında, yüklenen görseller `backend/yuklenenler/` klasöründe durur. İkisi de GitHub'a gönderilmez.
