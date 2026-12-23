# Backend

Node.js 26, Express ve Node'un yerleşik SQLite'ı. Komutlar `backend/` klasöründe çalıştırılır.
PowerShell `npm` komutunu engellerse yerine `npm.cmd` yazın.

| Komut | Ne yapar? |
|---|---|
| `npm install` | Paketleri kurar (ilk seferde) |
| `npm run ornek-veri` | Boş veritabanına örnek şikâyetleri yükler |
| `npm run dev` | Sunucuyu açar, kod değişince yeniden başlatır |
| `npm test` | Testleri çalıştırır |

API: <http://127.0.0.1:3000/api/sikayetler>. Aynı adres `frontend/` klasöründeki sayfaları da sunar.

Veriler `backend/veri.db` dosyasında durur ve GitHub'a gönderilmez.
