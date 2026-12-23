import express from "express";
import { rateLimit } from "express-rate-limit";
import { fileURLToPath } from "node:url";
import { adminAdresleri } from "./admin.js";
import {
  GORSEL_ADRESI,
  VARSAYILAN_KLASOR,
  gorselleriAl,
  gorselleriKaydet,
  gorselleriSil,
} from "./gorseller.js";
import { guvenlikBasliklari, yabanciSiteyiEngelle } from "./guvenlik.js";
import {
  disariyaVer,
  girisGerekli,
  girisYap,
  hesapAc,
  oturumBaslat,
  oturumBitir,
  oturumOku,
  oturumlariKapat,
  sifreDegistir,
} from "./hesaplar.js";
import {
  IstekHatasi,
  aciklamaOku,
  aramaOku,
  kullaniciAdiOku,
  numaraOku,
  sayfaOku,
  sifreOku,
  yeniKullaniciAdiOku,
  yorumOku,
  youtubeOku,
} from "./kurallar.js";
import {
  gorseliGorebilirMi,
  sikayetBul,
  sikayetEkle,
  yayindaMi,
  sikayetleriListele,
  yorumEkle,
} from "./sikayetler.js";

const FRONTEND = fileURLToPath(new URL("../../frontend", import.meta.url));
const DAKIKA = 60 * 1000;

const SINIRLAR = {
  genel: { sure: DAKIKA, adet: 300 },
  // Aynı hesaba farklı adreslerden yapılan hatalı denemeler de sayılır.
  hataliGiris: { sure: 15 * DAKIKA, adet: 20 },
  kayit: { sure: 60 * DAKIKA, adet: 20 },
  giris: { sure: 15 * DAKIKA, adet: 30 },
  sikayet: { sure: 60 * DAKIKA, adet: 10 },
  yorum: { sure: 10 * DAKIKA, adet: 20 },
};

// Varsayılan sayım internet adresine göredir; anahtar verilirse ona göre sayılır.
function sinirla({ sure, adet }, anahtar, yalnizcaHatalar = false) {
  return rateLimit({
    windowMs: sure,
    limit: adet,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: yalnizcaHatalar,
    ...(anahtar && { keyGenerator: anahtar }),
    handler: (req, res, next) =>
      next(new IstekHatasi(429, "Çok fazla istek gönderdin, biraz bekle.")),
  });
}

const hesabaGore = (req) => `hesap-${String(req.body?.kullaniciAdi).trim().toLowerCase()}`;
const uyeyeGore = (req) => `uye-${req.kullanici.id}`;

export function uygulamaOlustur(
  db,
  { gorselKlasoru = VARSAYILAN_KLASOR, sinirlar: ozelSinirlar } = {},
) {
  const sinirlar = { ...SINIRLAR, ...ozelSinirlar };
  const app = express();
  app.disable("x-powered-by");
  // Site bir ara sunucunun (nginx, bulut) arkasındaysa gerçek ziyaretçi adresi için gerekir.
  app.set("trust proxy", Number(process.env.ARA_SUNUCU_SAYISI) || false);
  app.use(guvenlikBasliklari);
  app.use("/api", sinirla(sinirlar.genel), yabanciSiteyiEngelle);
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.use(["/api", GORSEL_ADRESI], oturumOku(db));
  app.use("/api", express.json({ limit: "16kb" }));

  const sikayetiGetir = (req) => {
    const sikayet = sikayetBul(db, numaraOku(req.params.id), req.kullanici);
    if (!sikayet) throw new IstekHatasi(404, "Şikâyet bulunamadı.");
    return sikayet;
  };

  // Hesaplar

  app.post("/api/kayit", sinirla(sinirlar.kayit), async (req, res) => {
    const kullaniciAdi = yeniKullaniciAdiOku(req.body?.kullaniciAdi);
    const kullanici = await hesapAc(db, kullaniciAdi, sifreOku(req.body.sifre));
    oturumBaslat(db, req, res, kullanici.id);
    res.status(201).json(disariyaVer(kullanici));
  });

  const girisSiniri = [
    sinirla(sinirlar.giris),
    sinirla(sinirlar.hataliGiris, hesabaGore, true),
  ];
  app.post("/api/giris", girisSiniri, async (req, res) => {
    const kullaniciAdi = kullaniciAdiOku(req.body?.kullaniciAdi);
    const kullanici = await girisYap(db, kullaniciAdi, sifreOku(req.body.sifre));
    oturumBaslat(db, req, res, kullanici.id);
    res.json(disariyaVer(kullanici));
  });

  app.post("/api/cikis", (req, res) => {
    oturumBitir(db, req, res);
    res.status(204).end();
  });

  app.get("/api/ben", girisGerekli, (req, res) => {
    res.json(disariyaVer(req.kullanici));
  });

  app.get("/api/ben/sikayetler", girisGerekli, (req, res) => {
    const sayfa = sayfaOku(req.query.sayfa);
    res.json(sikayetleriListele(db, { acanId: req.kullanici.id, sayfa }));
  });

  app.patch(
    "/api/ben/sifre",
    girisGerekli,
    sinirla(sinirlar.hataliGiris, uyeyeGore, true),
    async (req, res) => {
      const eskiSifre = sifreOku(req.body?.eskiSifre);
      await sifreDegistir(db, req.kullanici, eskiSifre, sifreOku(req.body.yeniSifre));
      oturumBaslat(db, req, res, req.kullanici.id);
      res.status(204).end();
    },
  );

  // "Tüm cihazlardan çık"
  app.delete("/api/ben/oturumlar", girisGerekli, (req, res) => {
    oturumlariKapat(db, req.kullanici.id);
    oturumBitir(db, req, res);
    res.status(204).end();
  });

  // Şikâyetler

  app.get("/api/sikayetler", (req, res) => {
    const arama = aramaOku(req.query.arama);
    const sayfa = sayfaOku(req.query.sayfa);
    res.json(sikayetleriListele(db, { yayinda: true, arama, sayfa }));
  });

  app.get("/api/sikayetler/:id", (req, res) => {
    res.json(sikayetiGetir(req));
  });

  app.post(
    "/api/sikayetler",
    girisGerekli,
    sinirla(sinirlar.sikayet, uyeyeGore),
    gorselleriAl,
    async (req, res) => {
      const sikayetEdilen = kullaniciAdiOku(
        req.body?.sikayetEdilen,
        "Şikâyet edilen oyuncunun adı",
      );
      const aciklama = aciklamaOku(req.body.aciklama);
      const videoId = youtubeOku(req.body.youtubeLinki);
      const dosyalar = req.files ?? [];
      if (!dosyalar.length && !videoId) {
        throw new IstekHatasi(400, "En az bir görsel veya YouTube linki eklemelisin.");
      }

      const adlar = await gorselleriKaydet(gorselKlasoru, dosyalar);
      let id;
      try {
        id = sikayetEkle(db, {
          sikayetEdilen,
          aciklama,
          acanId: req.kullanici.id,
          gorselUrlleri: adlar.map((ad) => GORSEL_ADRESI + ad),
          videoId,
        });
      } catch (err) {
        await gorselleriSil(gorselKlasoru, adlar);
        throw err;
      }
      res.status(201).json(sikayetBul(db, id, req.kullanici));
    },
  );

  app.post(
    "/api/sikayetler/:id/yorumlar",
    girisGerekli,
    sinirla(sinirlar.yorum, uyeyeGore),
    (req, res) => {
      const sikayet = sikayetiGetir(req);
      if (!yayindaMi(sikayet)) {
        throw new IstekHatasi(400, "Yalnızca yayındaki şikâyetlere yorum yazılabilir.");
      }
      const metin = yorumOku(req.body?.metin);
      res.status(201).json(yorumEkle(db, sikayet.id, req.kullanici, metin));
    },
  );

  app.use("/api/admin", adminAdresleri(db, gorselKlasoru));

  app.use("/api", () => {
    throw new IstekHatasi(404, "Böyle bir adres yok.");
  });

  // Yüklenen görseller, ait oldukları şikâyetle aynı gizlilik kuralına uyar.
  app.get(`${GORSEL_ADRESI}:dosya`, (req, res) => {
    const { dosya } = req.params;
    if (!gorseliGorebilirMi(db, GORSEL_ADRESI + dosya, req.kullanici)) {
      throw new IstekHatasi(404, "Görsel bulunamadı.");
    }
    res.set("Cache-Control", "private, no-cache");
    res.sendFile(dosya, { root: gorselKlasoru, cacheControl: false });
  });

  app.use(express.static(FRONTEND));

  // Express hata yakalayıcıyı dört parametresinden tanır.
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const kod = err.status >= 400 && err.status < 500 ? err.status : 500;
    if (kod === 500) console.error(err);
    const genel = kod === 500 ? "Sunucuda bir sorun oluştu." : "İstek hatalı.";
    res.status(kod).json({ hata: err.goster ? err.message : genel });
  });

  return app;
}
