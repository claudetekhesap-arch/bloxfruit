import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { IstekHatasi } from "./kurallar.js";

const scryptAsync = promisify(scrypt);
const SCRYPT = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const CEREZ = "oturum";
const DAKIKA = 60 * 1000;
const GUN = 24 * 60 * DAKIKA;

const OTURUM_SURESI = 30 * GUN;
const BOSTA_KALMA = { uye: 7 * GUN, admin: 1 * GUN };
const EN_COK_OTURUM = 5;

async function sifreHashle(sifre, tuz = randomBytes(16)) {
  const hash = await scryptAsync(sifre, tuz, 32, SCRYPT);
  return `${tuz.toString("hex")}:${hash.toString("hex")}`;
}

async function sifreDogruMu(sifre, kayitli) {
  const [tuz, beklenen] = kayitli.split(":").map((parca) => Buffer.from(parca, "hex"));
  return timingSafeEqual(await scryptAsync(sifre, tuz, 32, SCRYPT), beklenen);
}

// Olmayan hesapta da aynı süre harcanır; süreden hesabın varlığı anlaşılmaz.
const SAHTE_HASH = await sifreHashle(randomBytes(16).toString("hex"));

export async function hesapAc(db, kullaniciAdi, sifre) {
  const sonuc = db
    .prepare(
      `INSERT INTO kullanicilar (kullanici_adi, sifre_hash, kayit_tarihi) VALUES (?, ?, ?)
       ON CONFLICT DO NOTHING`,
    )
    .run(kullaniciAdi, await sifreHashle(sifre), new Date().toISOString());
  if (!sonuc.changes) throw new IstekHatasi(409, "Bu kullanıcı adı alınmış.");
  return { id: sonuc.lastInsertRowid, kullaniciAdi, admin: false };
}

export async function girisYap(db, kullaniciAdi, sifre) {
  const kayit = db
    .prepare(
      `SELECT id, kullanici_adi AS kullaniciAdi, sifre_hash AS hash, admin, engelli
       FROM kullanicilar WHERE kullanici_adi = ?`,
    )
    .get(kullaniciAdi);
  const dogru = await sifreDogruMu(sifre, kayit?.hash ?? SAHTE_HASH);
  if (!dogru || !kayit?.hash) throw new IstekHatasi(401, "Kullanıcı adı veya şifre yanlış.");
  if (kayit.engelli) throw new IstekHatasi(403, "Bu hesap engellendi.");
  return { id: kayit.id, kullaniciAdi: kayit.kullaniciAdi, admin: kayit.admin === 1 };
}

export async function sifreDegistir(db, kullanici, eskiSifre, yeniSifre) {
  const { hash } = db
    .prepare("SELECT sifre_hash AS hash FROM kullanicilar WHERE id = ?")
    .get(kullanici.id);
  if (!(await sifreDogruMu(eskiSifre, hash))) throw new IstekHatasi(403, "Eski şifre yanlış.");
  await sifreYaz(db, kullanici.id, yeniSifre);
}

// Şifre değişince her cihazdaki oturum kapanır; hesabı ele geçiren de dışarıda kalır.
async function sifreYaz(db, id, sifre) {
  db.prepare("UPDATE kullanicilar SET sifre_hash = ? WHERE id = ?").run(
    await sifreHashle(sifre),
    id,
  );
  oturumlariKapat(db, id);
}

// Örnek veri hesaplarının şifresi yoktur; onlara yetki veya şifre verilmez.
const gercekHesap = (db, ad) =>
  db
    .prepare("SELECT id FROM kullanicilar WHERE kullanici_adi = ? AND sifre_hash IS NOT NULL")
    .get(ad);

export function yetkiVer(db, ad, admin) {
  const hesap = gercekHesap(db, ad);
  if (!hesap) return false;
  db.prepare("UPDATE kullanicilar SET admin = ? WHERE id = ?").run(admin ? 1 : 0, hesap.id);
  // Admin engelli kalamaz: paneldeki kural adminlerin engelini kaldırtmaz.
  if (admin) db.prepare("UPDATE kullanicilar SET engelli = 0 WHERE id = ?").run(hesap.id);
  return true;
}

export async function geciciSifreVer(db, ad) {
  const hesap = gercekHesap(db, ad);
  if (!hesap) return null;
  const sifre = randomBytes(9).toString("base64url");
  await sifreYaz(db, hesap.id, sifre);
  return sifre;
}

export const disariyaVer = ({ kullaniciAdi, admin }) => ({ kullaniciAdi, admin });

// Veritabanında kodun kendisi değil özeti durur; veritabanı sızsa da oturum çalınamaz.
const ozet = (kod) => createHash("sha256").update(kod).digest("hex");

const cerezAyari = () => ({
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
  path: "/",
});

function cerezOku(req) {
  for (const parca of (req.headers.cookie ?? "").split(";")) {
    const [ad, deger] = parca.trim().split("=");
    if (ad === CEREZ && deger) return deger;
  }
  return null;
}

export function oturumlariKapat(db, kullaniciId) {
  db.prepare("DELETE FROM oturumlar WHERE kullanici_id = ?").run(kullaniciId);
}

export function oturumBaslat(db, req, res, kullaniciId) {
  const simdi = Date.now();
  const eskiKod = cerezOku(req);
  if (eskiKod) db.prepare("DELETE FROM oturumlar WHERE ozet = ?").run(ozet(eskiKod));

  const kod = randomBytes(32).toString("hex");
  db.prepare("DELETE FROM oturumlar WHERE bitis <= ? OR son_kullanim <= ?").run(
    simdi,
    simdi - BOSTA_KALMA.uye,
  );
  db.prepare(
    "INSERT INTO oturumlar (ozet, kullanici_id, bitis, son_kullanim) VALUES (?, ?, ?, ?)",
  ).run(ozet(kod), kullaniciId, simdi + OTURUM_SURESI, simdi);

  // Sınır aşılırsa en uzun süredir kullanılmayan oturum kapanır.
  db.prepare(
    `DELETE FROM oturumlar WHERE kullanici_id = :id AND ozet NOT IN (
       SELECT ozet FROM oturumlar WHERE kullanici_id = :id
       ORDER BY son_kullanim DESC, rowid DESC LIMIT :sinir)`,
  ).run({ id: kullaniciId, sinir: EN_COK_OTURUM });
  res.cookie(CEREZ, kod, { ...cerezAyari(), maxAge: OTURUM_SURESI });
}

export function oturumBitir(db, req, res) {
  const kod = cerezOku(req);
  if (kod) db.prepare("DELETE FROM oturumlar WHERE ozet = ?").run(ozet(kod));
  res.clearCookie(CEREZ, cerezAyari());
}

// Her istekte req.kullanici'yi doldurur; giriş yapılmamışsa null olur.
export function oturumOku(db) {
  const bul = db.prepare(
    `SELECT k.id, k.kullanici_adi AS kullaniciAdi, k.admin, o.son_kullanim AS sonKullanim
     FROM oturumlar o JOIN kullanicilar k ON k.id = o.kullanici_id
     WHERE o.ozet = ? AND o.bitis > ? AND k.engelli = 0`,
  );
  const tazele = db.prepare("UPDATE oturumlar SET son_kullanim = ? WHERE ozet = ?");
  return (req, res, next) => {
    const kod = cerezOku(req);
    const simdi = Date.now();
    const kayit = kod && bul.get(ozet(kod), simdi);
    req.kullanici = null;
    if (kayit) {
      const { id, kullaniciAdi, sonKullanim } = kayit;
      const admin = kayit.admin === 1;
      const bosta = simdi - sonKullanim;
      if (bosta < (admin ? BOSTA_KALMA.admin : BOSTA_KALMA.uye)) {
        req.kullanici = { id, kullaniciAdi, admin };
        // Her istekte diske yazmamak için dakikada en fazla bir kez tazelenir.
        if (bosta > DAKIKA) tazele.run(simdi, ozet(kod));
      }
    }
    next();
  };
}

export function girisGerekli(req, res, next) {
  if (!req.kullanici) throw new IstekHatasi(401, "Önce giriş yapmalısın.");
  next();
}
