import { readFileSync } from "node:fs";

const oku = (ad) =>
  JSON.parse(readFileSync(new URL(`../../frontend/ornek-veri/${ad}`, import.meta.url), "utf8"));

const IKINCI_SIKAYETIN_YORUMLARI = [
  "Bana da yukarıdan saldırdı.",
  "Ekran görüntüsü çok net.",
  "Üç gündür aynı şeyi yapıyor.",
  "Umarım banlanır.",
  "Banlanmış, teşekkürler!",
].map((metin, i) => ({
  yazan: i % 2 ? "YesilKorsan" : "KirmiziDenizci",
  metin,
  tarih: `2026-12-21T15:0${i}:00Z`,
}));

// Boş veritabanını frontend'in örnek verisiyle doldurur. Doluysa dokunmaz.
export function ornekVeriYukle(db) {
  if (db.prepare("SELECT 1 FROM sikayetler LIMIT 1").get()) return false;

  const detay = oku("sikayet-1.json");
  const yorumlar = { 1: detay.yorumlar, 2: IKINCI_SIKAYETIN_YORUMLARI };
  const kanitlar = { 1: detay.kanitlar };

  const kullaniciId = (ad) => {
    db.prepare("INSERT OR IGNORE INTO kullanicilar (kullanici_adi) VALUES (?)").run(ad);
    return db.prepare("SELECT id FROM kullanicilar WHERE kullanici_adi = ?").get(ad).id;
  };

  db.exec("BEGIN");
  try {
    // Eskiden yeniye: yorum numaraları örnek dosyadakilerle aynı çıksın.
    for (const s of oku("sikayetler.json").sort((a, b) => a.id - b.id)) {
      db.prepare(
        `INSERT INTO sikayetler (id, sikayet_edilen, aciklama, durum, acan_id, tarih)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).run(s.id, s.sikayetEdilen, s.aciklama, s.durum, kullaniciId(s.acan), s.tarih);

      for (const k of kanitlar[s.id] ?? [{ tur: "gorsel", url: "ornek-veri/kanit-ornek.svg" }]) {
        db.prepare("INSERT INTO kanitlar (sikayet_id, tur, deger) VALUES (?, ?, ?)").run(
          s.id,
          k.tur,
          k.videoId ?? k.url,
        );
      }

      for (const y of yorumlar[s.id] ?? []) {
        db.prepare(
          "INSERT INTO yorumlar (sikayet_id, yazan_id, metin, tarih) VALUES (?, ?, ?, ?)",
        ).run(s.id, kullaniciId(y.yazan), y.metin, y.tarih);
      }
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  return true;
}
