import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

export const VARSAYILAN_YOL = fileURLToPath(new URL("../veri.db", import.meta.url));

// sifre_hash boşsa o hesapla giriş yapılamaz (örnek veri hesapları).
const ILK_SEMA = `
  CREATE TABLE IF NOT EXISTS kullanicilar (
    id INTEGER PRIMARY KEY,
    kullanici_adi TEXT NOT NULL UNIQUE COLLATE NOCASE,
    sifre_hash TEXT,
    admin INTEGER NOT NULL DEFAULT 0 CHECK (admin IN (0, 1))
  );

  CREATE TABLE IF NOT EXISTS oturumlar (
    ozet TEXT PRIMARY KEY,
    kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
    bitis INTEGER NOT NULL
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

const HESAP_VE_YONETIM = `
  ALTER TABLE kullanicilar ADD COLUMN engelli INTEGER NOT NULL DEFAULT 0 CHECK (engelli IN (0, 1));
  ALTER TABLE kullanicilar ADD COLUMN kayit_tarihi TEXT;
  ALTER TABLE oturumlar ADD COLUMN son_kullanim INTEGER NOT NULL DEFAULT 0;
  CREATE INDEX oturumlar_kullanici ON oturumlar(kullanici_id);

  CREATE TABLE gunluk (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    admin_id INTEGER NOT NULL REFERENCES kullanicilar(id),
    islem TEXT NOT NULL,
    hedef TEXT NOT NULL,
    ayrinti TEXT NOT NULL,
    tarih TEXT NOT NULL
  );
`;

// Tablolar değişince listenin SONUNA yeni adım eklenir, eski adımlar değiştirilmez.
// Böylece içinde veri olan veritabanı da silinmeden güncellenir.
const ADIMLAR = [ILK_SEMA, HESAP_VE_YONETIM];

function guncelle(db) {
  const { user_version: surum } = db.prepare("PRAGMA user_version").get();
  for (let i = surum; i < ADIMLAR.length; i++) {
    db.exec("BEGIN");
    try {
      db.exec(ADIMLAR[i]);
      db.exec(`PRAGMA user_version = ${i + 1}`);
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  }
}

export function veritabaniAc(yol = VARSAYILAN_YOL) {
  const db = new DatabaseSync(yol);
  db.exec("PRAGMA foreign_keys = ON");
  db.exec("PRAGMA busy_timeout = 5000");
  guncelle(db);
  return db;
}
