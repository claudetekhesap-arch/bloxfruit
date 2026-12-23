import express from "express";
import { fileURLToPath } from "node:url";
import { yayindakileriListele, yayindakiniBul } from "./sikayetler.js";

const FRONTEND = fileURLToPath(new URL("../../frontend", import.meta.url));

export function uygulamaOlustur(db) {
  const app = express();
  app.disable("x-powered-by");

  app.get("/api/sikayetler", (req, res) => {
    const { arama = "" } = req.query;
    if (typeof arama !== "string") {
      return res.status(400).json({ hata: "Arama tek bir yazı olmalı." });
    }
    res.json(yayindakileriListele(db, arama.trim()));
  });

  app.get("/api/sikayetler/:id", (req, res) => {
    const id = Number(req.params.id);
    const sikayet = Number.isSafeInteger(id) ? yayindakiniBul(db, id) : null;
    if (!sikayet) return res.status(404).json({ hata: "Şikâyet bulunamadı." });
    res.json(sikayet);
  });

  app.use("/api", (req, res) => {
    res.status(404).json({ hata: "Böyle bir adres yok." });
  });

  app.use(express.static(FRONTEND));

  // Express hata yakalayıcıyı dört parametresinden tanır.
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const kod = err.status >= 400 && err.status < 500 ? err.status : 500;
    if (kod === 500) console.error(err);
    res.status(kod).json({
      hata: kod === 500 ? "Sunucuda bir sorun oluştu." : "İstek hatalı.",
    });
  });

  return app;
}
