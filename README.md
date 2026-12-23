# Hileci Şikâyet Forumu

Blox Fruits oyuncularının hilecileri kanıtıyla şikâyet ettiği, diğer oyuncuların yorum yaptığı ve adminlerin tek yerden takip ettiği web uygulaması.

> Bu site bir hayran projesidir. Blox Fruits veya Roblox ile resmî bir bağlantısı yoktur.

## Sorun

Oyun içindeki şikâyetler adminlerin karşısına çıkmıyor, hileciler takip edilmiyor. Bu sitede her şikâyetin kanıtı ve durumu görünür, hiçbiri kaybolmaz.

## Kim ne yapabilir?

| | Ziyaretçi | Üye | Admin |
|---|:---:|:---:|:---:|
| Yayındaki şikâyetleri ve yorumları okuma | ✓ | ✓ | ✓ |
| Şikâyet açma, yorum yazma | | ✓ | ✓ |
| Bekleyen şikâyetleri görme, durum değiştirme | | | ✓ |
| Şikâyet veya yorum silme, üye engelleme | | | ✓ |

"Admin", bu sitenin adminidir. Oyunun kendi adminleri siteyi kullanmak isterse onlara da admin hesabı açılır.

## Bir şikâyetin yolculuğu

```
bekliyor ──> inceleniyor ──> banlandi
    │             └────────> reddedildi
    └──────────────────────> reddedildi
```

- `bekliyor`: Yeni açıldı. Yalnızca adminler ve şikâyeti açan kişi görür.
- `inceleniyor`: Admin kanıtı uygun buldu. Herkes görür, üyeler yorum yapar.
- `banlandi`: Oyuncunun oyunda banlandığı doğrulandı. Herkes görür.
- `reddedildi`: Kanıt yetersiz. Yalnızca adminler ve şikâyeti açan kişi görür.

Admin yanlış karar verirse sonuçlanan şikâyeti yeniden `inceleniyor` durumuna alabilir. Adminlerin her işlemi günlüğe yazılır.

Şikâyetler onaydan sonra yayınlanır. Böylece kimse kanıtsız yere herkesin önünde suçlanmaz.

## Sürümler

1. **Okuma:** Şikâyet listesi ve şikâyet detayı
2. **Katılma:** Kayıt, giriş, şikâyet açma, yorum yazma
3. **Yönetme:** Admin paneli, durum değiştirme, silme

Bir sürüm çalışmadan sonrakine geçilmez.

## Klasörler

| Klasör | İçinde ne var? | Sorumlu |
|---|---|---|
| `frontend/` | Sayfalar, CSS, tarayıcıda çalışan JavaScript | Frontend geliştirici |
| `frontend/ornek-veri/` | Backend hazır olana kadar kullanılan örnek veri | Ortak |
| `backend/` | API, veritabanı, dosya yükleme | Backend geliştirici |
| `docs/api.md` | İki tarafın anlaştığı veri biçimi | Ortak |
| `docs/frontend-gorevleri.md` | Frontend görev listesi | Ortak |

`docs/api.md` ve örnek veri birbirini tutmalıdır. Biri değişirse diğeri de aynı pull request'te değişir.

## Çalışma düzeni

1. Her görev için `main`'den yeni bir branch açılır: `frontend/sikayet-listesi`, `backend/giris` gibi.
2. İş bitince pull request açılır, diğer kişi inceler, sonra birleştirilir.

## Güvenlik kuralları

- Koda, commit'lere ve siteye gerçek ad, okul, telefon, adres veya yüz fotoğrafı konmaz.
- Şikâyette yalnızca oyundaki kullanıcı adı yazılır. Kanıtta sohbet varsa diğer kişilerin adları kapatılır.
- Üyelikte e-posta istenmez. Roblox şifresi asla istenmez.
- Kullanıcıdan gelen yazı sayfaya `innerHTML` ile değil `textContent` ile eklenir.
