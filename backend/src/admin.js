import { Router } from "express";
import { GORSEL_ADRESI, gorselleriSil } from "./gorseller.js";
import { oturumlariKapat } from "./hesaplar.js";
import { IstekHatasi, aramaOku, numaraOku, sayfaOku } from "./kurallar.js";
import { DURUMLAR, SAYFA_BOYU, sikayetBul, sikayetleriListele } from "./sikayetler.js";

// Yanlış karar geri alınabilsin diye sonuçlanan şikâyet yeniden incelemeye dönebilir.
const GECISLER = {
  bekliyor: ["inceleniyor", "reddedildi"],
  inceleniyor: ["banlandi", "reddedildi"],
  banlandi: ["inceleniyor"],
  reddedildi: ["inceleniyor"],
};

function adminGerekli(req, res, next) {
  if (!req.kullanici) throw new IstekHatasi(401, "Önce giriş yapmalısın.");
  if (!req.kullanici.admin) throw new IstekHatasi(403, "Bu işlem için admin olmalısın.");
  next();
}

export function adminAdresleri(db, gorselKlasoru) {
  const yonlendirici = Router();
  yonlendirici.use(adminGerekli);

  const gunlugeYaz = (req, islem, hedef, ayrinti) =>
    db
      .prepare(
        "INSERT INTO gunluk (admin_id, islem, hedef, ayrinti, tarih) VALUES (?, ?, ?, ?, ?)",
      )
      .run(req.kullanici.id, islem, hedef, ayrinti, new Date().toISOString());

  // Değişiklik ile günlük kaydı birlikte yazılır; biri olmazsa diğeri de olmaz.
  const birlikte = (is) => {
    db.exec("BEGIN");
    try {
      is();
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  };

  const sikayetiGetir = (req) => {
    const sikayet = sikayetBul(db, numaraOku(req.params.id), req.kullanici);
    if (!sikayet) throw new IstekHatasi(404, "Şikâyet bulunamadı.");
    return sikayet;
  };

  yonlendirici.get("/sikayetler", (req, res) => {
    const { durum } = req.query;
    if (durum !== undefined && !DURUMLAR.includes(durum)) {
      throw new IstekHatasi(400, "Böyle bir durum yok.");
    }
    res.json(
      sikayetleriListele(db, {
        durum,
        arama: aramaOku(req.query.arama),
        sayfa: sayfaOku(req.query.sayfa),
        // Bekleyenlerde en uzun süredir bekleyen üstte: kimse unutulmaz.
        eskidenYeniye: durum === "bekliyor",
      }),
    );
  });

  yonlendirici.patch("/sikayetler/:id", (req, res) => {
    const sikayet = sikayetiGetir(req);
    const yeni = req.body?.durum;
    if (!DURUMLAR.includes(yeni)) throw new IstekHatasi(400, "Böyle bir durum yok.");
    if (!GECISLER[sikayet.durum].includes(yeni)) {
      throw new IstekHatasi(409, "Şikâyet bu durumdan istenen duruma geçemez.");
    }
    birlikte(() => {
      db.prepare("UPDATE sikayetler SET durum = ? WHERE id = ?").run(yeni, sikayet.id);
      gunlugeYaz(req, "durum", `sikayet:${sikayet.id}`, `${sikayet.durum} -> ${yeni}`);
    });
    res.json(sikayetBul(db, sikayet.id, req.kullanici));
  });

  yonlendirici.delete("/sikayetler/:id", async (req, res) => {
    const sikayet = sikayetiGetir(req);
    birlikte(() => {
      db.prepare("DELETE FROM sikayetler WHERE id = ?").run(sikayet.id);
      gunlugeYaz(req, "sikayet-sil", `sikayet:${sikayet.id}`, sikayet.sikayetEdilen);
    });
    const dosyalar = sikayet.kanitlar
      .filter((k) => k.tur === "gorsel" && k.url.startsWith(GORSEL_ADRESI))
      .map((k) => k.url.slice(GORSEL_ADRESI.length));
    await gorselleriSil(gorselKlasoru, dosyalar);
    res.status(204).end();
  });

  yonlendirici.delete("/yorumlar/:id", (req, res) => {
    const id = numaraOku(req.params.id);
    const yorum = db
      .prepare(
        `SELECT y.sikayet_id AS sikayetId, k.kullanici_adi AS yazan
         FROM yorumlar y JOIN kullanicilar k ON k.id = y.yazan_id WHERE y.id = ?`,
      )
      .get(id);
    if (!yorum) throw new IstekHatasi(404, "Yorum bulunamadı.");
    birlikte(() => {
      db.prepare("DELETE FROM yorumlar WHERE id = ?").run(id);
      gunlugeYaz(req, "yorum-sil", `sikayet:${yorum.sikayetId}`, `Yazan: ${yorum.yazan}`);
    });
    res.status(204).end();
  });

  const UYE_SECIM = `
    SELECT k.id, k.kullanici_adi AS kullaniciAdi, k.admin, k.engelli,
           k.kayit_tarihi AS kayitTarihi,
           (SELECT COUNT(*) FROM sikayetler s WHERE s.acan_id = k.id) AS sikayetSayisi,
           (SELECT COUNT(*) FROM yorumlar y WHERE y.yazan_id = k.id) AS yorumSayisi
    FROM kullanicilar k`;
  const uyeyiVer = (uye) => ({ ...uye, admin: uye.admin === 1, engelli: uye.engelli === 1 });

  yonlendirici.get("/uyeler", (req, res) => {
    const uyeler = db
      .prepare(
        `${UYE_SECIM}
         WHERE :arama = '' OR instr(lower(k.kullanici_adi), lower(:arama)) > 0
         ORDER BY k.id DESC LIMIT :adet OFFSET :atla`,
      )
      .all({
        arama: aramaOku(req.query.arama),
        adet: SAYFA_BOYU,
        atla: (sayfaOku(req.query.sayfa) - 1) * SAYFA_BOYU,
      });
    res.json(uyeler.map(uyeyiVer));
  });

  yonlendirici.patch("/uyeler/:id", (req, res) => {
    const id = numaraOku(req.params.id);
    const engelli = req.body?.engelli;
    if (typeof engelli !== "boolean") {
      throw new IstekHatasi(400, "engelli alanı true veya false olmalı.");
    }
    const bul = db.prepare(`${UYE_SECIM} WHERE k.id = ?`);
    const uye = bul.get(id);
    if (!uye) throw new IstekHatasi(404, "Üye bulunamadı.");
    if (uye.admin) throw new IstekHatasi(403, "Admin hesabı engellenemez.");
    birlikte(() => {
      db.prepare("UPDATE kullanicilar SET engelli = ? WHERE id = ?").run(engelli ? 1 : 0, id);
      if (engelli) oturumlariKapat(db, id);
      gunlugeYaz(req, engelli ? "uye-engelle" : "engel-kaldir", `uye:${id}`, uye.kullaniciAdi);
    });
    res.json(uyeyiVer(bul.get(id)));
  });

  yonlendirici.get("/gunluk", (req, res) => {
    res.json(
      db
        .prepare(
          `SELECT g.id, k.kullanici_adi AS admin, g.islem, g.hedef, g.ayrinti, g.tarih
           FROM gunluk g JOIN kullanicilar k ON k.id = g.admin_id
           ORDER BY g.id DESC LIMIT ? OFFSET ?`,
        )
        .all(SAYFA_BOYU, (sayfaOku(req.query.sayfa) - 1) * SAYFA_BOYU),
    );
  });

  return yonlendirici;
}
