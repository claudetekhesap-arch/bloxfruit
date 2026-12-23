import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

export const VARSAYILAN_YOL = fileURLToPath(new URL("../veri.db", import.meta.url));

// sifre_hash boşsa o hesapla giriş yapılamaz (örnek veri hesapları).
const SEMA = `
  CREATE TABLE IF NOT EXISTS kullanicilar (
    id INTEGER PRIMARY KEY,
    kullanici_adi TEXT NOT NULL UNIQUE COLLATE NOCASE,
    sifre_hash TEXT,
    admin INTEGER NOT NULL DEFAULT 0 CHECK (admin IN (0, 1))
  );

  CREATE TABLE IF NOT EXISTS sikayetler (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sikayet_edilen TEXT NOT NULL,
    aciklama TEXT NOT NULL,
    durum TEXT NOT NULL DEFAULT 'bekliyor'
      CHECK (durum IN ('bekliyor', 'inceleniyor', 'banlandi', 'reddedildi')),
    acan_id INTEGER NOT NULL REFERENCES kullanicilar(id),
    tarih TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS kanitlar (
    id INTEGER PRIMARY KEY,
    sikayet_id INTEGER NOT NULL REFERENCES sikayetler(id) ON DELETE CASCADE,
    tur TEXT NOT NULL CHECK (tur IN ('gorsel', 'youtube')),
    deger TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS kanitlar_sikayet ON kanitlar(sikayet_id);

  CREATE TABLE IF NOT EXISTS yorumlar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sikayet_id INTEGER NOT NULL REFERENCES sikayetler(id) ON DELETE CASCADE,
    yazan_id INTEGER NOT NULL REFERENCES kullanicilar(id),
    metin TEXT NOT NULL,
    tarih TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS yorumlar_sikayet ON yorumlar(sikayet_id);
`;

export function veritabaniAc(yol = VARSAYILAN_YOL) {
  const db = new DatabaseSync(yol);
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(SEMA);
  return db;
}
