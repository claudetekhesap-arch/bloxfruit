import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import sharp from "sharp";
import { uygulamaOlustur } from "../src/uygulama.js";
import { veritabaniAc } from "../src/veritabani.js";

const SIFRE = "deneme-sifresi";
const SAAT = 60 * 60 * 1000;
const BOL = { sure: 60_000, adet: 10_000 };
const SINIRLAR = {
  genel: BOL,
  kayit: BOL,
  giris: BOL,
  hataliGiris: BOL,
  sikayet: BOL,
  yorum: BOL,
};

let db, sunucu, adres, klasor;

const ac = (sinirlar) =>
  new Promise((hazir) => {
    const s = uygulamaOlustur(db, { gorselKlasoru: klasor, sinirlar }).listen(0, "127.0.0.1", () =>
      hazir(s),
    );
  });
const adresi = (s) => `http://127.0.0.1:${s.address().port}`;

before(async () => {
  klasor = mkdtempSync(path.join(tmpdir(), "yonetim-test-"));
  db = veritabaniAc(":memory:");
  sunucu = await ac(SINIRLAR);
  adres = adresi(sunucu);
});

after(() => {
  sunucu.close();
  db.close();
  rmSync(klasor, { recursive: true, force: true });
});

beforeEach(() => {
  db.exec("DELETE FROM gunluk; DELETE FROM sikayetler; DELETE FROM kullanicilar;");
});

async function iste(method, yol, { cerez, json, form, basliklar = {}, kok = adres } = {}) {
  const cevap = await fetch(kok + yol, {
    method,
    headers: {
      ...basliklar,
      ...(cerez && { cookie: cerez }),
      ...(json && { "content-type": "application/json" }),
    },
    body: json ? JSON.stringify(json) : form,
  });
  const metin = await cevap.text();
  return {
    kod: cevap.status,
    veri: metin.startsWith("{") || metin.startsWith("[") ? JSON.parse(metin) : metin,
    cerez: cevap.headers.get("set-cookie")?.split(";")[0],
    basliklar: cevap.headers,
  };
}

const giris = (kullaniciAdi, sifre = SIFRE, ek = {}) =>
  iste("POST", "/api/giris", { json: { kullaniciAdi, sifre }, ...ek });

async function uye(kullaniciAdi, { admin = false } = {}) {
  const { kod, cerez } = await iste("POST", "/api/kayit", { json: { kullaniciAdi, sifre: SIFRE } });
  assert.equal(kod, 201);
  if (admin) {
    db.prepare("UPDATE kullanicilar SET admin = 1 WHERE kullanici_adi = ?").run(kullaniciAdi);
  }
  return cerez;
}

const uyeId = (ad) =>
  db.prepare("SELECT id FROM kullanicilar WHERE kullanici_adi = ?").get(ad).id;

async function sikayetAc(cerez, gorsel) {
  const form = new FormData();
  form.append("sikayetEdilen", "hileci_1");
  form.append("aciklama", "Sürekli uçuyor ve kimse ona vuramıyor.");
  if (gorsel) form.append("gorseller", new Blob([gorsel]), "kanit.png");
  else form.append("youtubeLinki", "https://youtu.be/2Nik3Le2rDo");
  const { kod, veri } = await iste("POST", "/api/sikayetler", { cerez, form });
  assert.equal(kod, 201);
  return veri;
}

test("admin adresleri ziyaretçiye 401, üyeye 403 verir", async () => {
  const cerez = await uye("Uye");
  for (const [method, yol] of [
    ["GET", "/api/admin/sikayetler"],
    ["PATCH", "/api/admin/sikayetler/1"],
    ["DELETE", "/api/admin/sikayetler/1"],
    ["DELETE", "/api/admin/yorumlar/1"],
    ["GET", "/api/admin/uyeler"],
    ["PATCH", "/api/admin/uyeler/1"],
    ["GET", "/api/admin/gunluk"],
  ]) {
    assert.equal((await iste(method, yol)).kod, 401, yol);
    assert.equal((await iste(method, yol, { cerez })).kod, 403, yol);
  }
});

test("kayıtta admin alanı göndermek yetki vermez", async () => {
  const { veri } = await iste("POST", "/api/kayit", {
    json: { kullaniciAdi: "Kurnaz", sifre: SIFRE, admin: true },
  });
  assert.equal(veri.admin, false);
  const taklit = await iste("POST", "/api/kayit", {
    json: { kullaniciAdi: "Admin_1", sifre: SIFRE },
  });
  assert.equal(taklit.kod, 400);
});

test("admin şikâyeti yayınlar, sonuçlandırır ve kararı geri alır", async () => {
  const [acan, admin] = [await uye("Acan"), await uye("Yonetici", { admin: true })];
  const { id } = await sikayetAc(acan);
  const yol = `/api/admin/sikayetler/${id}`;
  const yap = (durum) => iste("PATCH", yol, { cerez: admin, json: { durum } });

  const bekleyen = await iste("GET", "/api/admin/sikayetler?durum=bekliyor", { cerez: admin });
  assert.deepEqual(bekleyen.veri.map((s) => s.id), [id]);

  assert.equal((await yap("banlandi")).kod, 409);
  assert.equal((await yap("olmayan")).kod, 400);
  assert.equal((await yap("inceleniyor")).veri.durum, "inceleniyor");
  assert.equal((await iste("GET", "/api/sikayetler")).veri.length, 1);
  assert.equal((await yap("reddedildi")).kod, 200);
  assert.equal((await iste("GET", "/api/sikayetler")).veri.length, 0);
  assert.equal((await yap("inceleniyor")).kod, 200);
  assert.equal((await yap("banlandi")).kod, 200);

  const benim = await iste("GET", "/api/ben/sikayetler", { cerez: acan });
  assert.deepEqual(benim.veri.map((s) => s.durum), ["banlandi"]);
  assert.deepEqual((await iste("GET", "/api/ben/sikayetler", { cerez: admin })).veri, []);

  const gunluk = (await iste("GET", "/api/admin/gunluk", { cerez: admin })).veri;
  assert.equal(gunluk.length, 4);
  assert.equal(gunluk[0].admin, "Yonetici");
  assert.equal(gunluk[0].ayrinti, "inceleniyor -> banlandi");
});

test("silinen şikâyetin görseli ve yorumları da silinir", async () => {
  const cerez = await uye("Yonetici", { admin: true });
  const png = await sharp({
    create: { width: 9, height: 9, channels: 3, background: "red" },
  }).png().toBuffer();
  const once = readdirSync(klasor).length;
  const { id } = await sikayetAc(cerez, png);
  assert.equal(readdirSync(klasor).length, once + 1);
  await iste("PATCH", `/api/admin/sikayetler/${id}`, { cerez, json: { durum: "inceleniyor" } });
  const yorumYol = `/api/sikayetler/${id}/yorumlar`;
  const ilk = (await iste("POST", yorumYol, { cerez, json: { metin: "bir" } })).veri;
  await iste("POST", yorumYol, { cerez, json: { metin: "iki" } });

  assert.equal((await iste("DELETE", `/api/admin/yorumlar/${ilk.id}`, { cerez })).kod, 204);
  assert.equal((await iste("DELETE", `/api/admin/yorumlar/${ilk.id}`, { cerez })).kod, 404);
  assert.equal((await iste("GET", `/api/sikayetler/${id}`)).veri.yorumSayisi, 1);

  assert.equal((await iste("DELETE", `/api/admin/sikayetler/${id}`, { cerez })).kod, 204);
  assert.equal((await iste("GET", `/api/sikayetler/${id}`, { cerez })).kod, 404);
  assert.equal(readdirSync(klasor).length, once);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM yorumlar").get().n, 0);
});

test("engellenen üye hemen dışarıda kalır, engeli kalkınca döner", async () => {
  const [kotu, admin] = [await uye("Kotu"), await uye("Yonetici", { admin: true })];
  const yol = `/api/admin/uyeler/${uyeId("Kotu")}`;
  const engelle = (engelli) => iste("PATCH", yol, { cerez: admin, json: { engelli } });

  assert.equal((await engelle("evet")).kod, 400);
  assert.equal((await engelle(true)).veri.engelli, true);
  assert.equal((await iste("GET", "/api/ben", { cerez: kotu })).kod, 401);
  assert.equal((await giris("Kotu")).kod, 403);
  assert.equal((await giris("Kotu", "yanlis-sifre")).kod, 401);
  assert.equal((await engelle(false)).veri.engelli, false);
  assert.equal((await giris("Kotu")).kod, 200);

  const kendisi = `/api/admin/uyeler/${uyeId("Yonetici")}`;
  assert.equal((await iste("PATCH", kendisi, { cerez: admin, json: { engelli: true } })).kod, 403);

  const liste = (await iste("GET", "/api/admin/uyeler?arama=KOTU", { cerez: admin })).veri;
  assert.equal(liste.length, 1);
  assert.ok(!JSON.stringify(liste).includes("hash"));
});

test("bir üyenin en fazla 5 oturumu olur, en eski kullanılan kapanır", async () => {
  const cerezler = [await uye("Uye")];
  for (let i = 0; i < 4; i++) cerezler.push((await giris("Uye")).cerez);
  // İlk oturum az önce kullanılmış, ikincisi en uzun süredir boşta.
  db.exec("UPDATE oturumlar SET son_kullanim = son_kullanim - 3000 + rowid");
  db.exec("UPDATE oturumlar SET son_kullanim = son_kullanim + 2000 WHERE rowid = 1");
  cerezler.push((await giris("Uye")).cerez);

  const kodlar = [];
  for (const cerez of cerezler) kodlar.push((await iste("GET", "/api/ben", { cerez })).kod);
  assert.deepEqual(kodlar, [200, 401, 200, 200, 200, 200]);
});

test("boşta kalan oturum kapanır, adminde daha erken", async () => {
  const [normal, admin] = [await uye("Uye"), await uye("Yonetici", { admin: true })];
  const bosta = (saat) =>
    db.prepare("UPDATE oturumlar SET son_kullanim = ?").run(Date.now() - saat * SAAT);
  const kod = async (cerez) => (await iste("GET", "/api/ben", { cerez })).kod;

  bosta(25);
  assert.equal(await kod(normal), 200);
  assert.equal(await kod(admin), 401);
  bosta(6 * 24);
  assert.equal(await kod(normal), 200);
  const { son_kullanim: son } = db
    .prepare("SELECT son_kullanim FROM oturumlar WHERE kullanici_id = ?")
    .get(uyeId("Uye"));
  assert.ok(Date.now() - son < SAAT, "kullanılan oturum tazelenmeli");
  bosta(8 * 24);
  assert.equal(await kod(normal), 401);
});

test("şifre değişince diğer cihazlar çıkar", async () => {
  const birinci = await uye("Uye");
  const ikinci = (await giris("Uye")).cerez;
  const degistir = (eskiSifre) =>
    iste("PATCH", "/api/ben/sifre", {
      cerez: ikinci,
      json: { eskiSifre, yeniSifre: "yepyeni-sifre" },
    });

  assert.equal((await degistir("yanlis-sifre")).kod, 403);
  const { kod, cerez } = await degistir(SIFRE);
  assert.equal(kod, 204);
  assert.equal((await iste("GET", "/api/ben", { cerez })).kod, 200);
  assert.equal((await iste("GET", "/api/ben", { cerez: birinci })).kod, 401);
  assert.equal((await iste("GET", "/api/ben", { cerez: ikinci })).kod, 401);
  assert.equal((await giris("Uye")).kod, 401);
  assert.equal((await giris("Uye", "yepyeni-sifre")).kod, 200);
});

test("tüm cihazlardan çıkış", async () => {
  const birinci = await uye("Uye");
  const ikinci = (await giris("Uye")).cerez;
  assert.equal((await iste("DELETE", "/api/ben/oturumlar", { cerez: ikinci })).kod, 204);
  for (const cerez of [birinci, ikinci]) {
    assert.equal((await iste("GET", "/api/ben", { cerez })).kod, 401);
  }
});

test("bir hesaba çok hatalı giriş o hesabı geçici kilitler, diğerlerini kilitlemez", async () => {
  await uye("Hedef");
  await uye("Diger");
  const dar = await ac({ ...SINIRLAR, hataliGiris: { sure: 60_000, adet: 2 } });
  const kok = adresi(dar);
  try {
    assert.equal((await giris("Hedef", SIFRE, { kok })).kod, 200);
    assert.equal((await giris("Hedef", "yanlis-sifre", { kok })).kod, 401);
    assert.equal((await giris("HEDEF ", "yanlis-sifre", { kok })).kod, 401);
    assert.equal((await giris("Hedef", SIFRE, { kok })).kod, 429);
    assert.equal((await giris("Diger", SIFRE, { kok })).kod, 200);
  } finally {
    dar.close();
  }
});

test("başka siteden gelen işlem reddedilir, güvenlik başlıkları vardır", async () => {
  const cerez = await uye("Uye");
  for (const [kaynak, kod] of [["cross-site", 403], ["same-site", 403], ["same-origin", 204]]) {
    const basliklar = { "sec-fetch-site": kaynak };
    assert.equal((await iste("POST", "/api/cikis", { cerez, basliklar })).kod, kod, kaynak);
  }
  const { basliklar } = await iste("GET", "/api/sikayetler");
  assert.match(basliklar.get("content-security-policy"), /default-src 'self'/);
  assert.equal(basliklar.get("cache-control"), "no-store");
});

test("listeler 50'şer gelir", async () => {
  await uye("Uye");
  const ekle = db.prepare(
    `INSERT INTO sikayetler (sikayet_edilen, aciklama, durum, acan_id, tarih)
     VALUES ('hileci', 'açıklama', 'inceleniyor', ?, ?)`,
  );
  for (let i = 0; i < 51; i++) ekle.run(uyeId("Uye"), new Date(i * 1000).toISOString());
  assert.equal((await iste("GET", "/api/sikayetler")).veri.length, 50);
  assert.equal((await iste("GET", "/api/sikayetler?sayfa=2")).veri.length, 1);
  assert.equal((await iste("GET", "/api/sikayetler?sayfa=0")).kod, 400);
});

test("eski veritabanı veri kaybetmeden güncellenir, hesap komutu çalışır", async () => {
  const yol = path.join(klasor, "eski.db");
  const eski = new DatabaseSync(yol);
  eski.exec(`
    CREATE TABLE kullanicilar (id INTEGER PRIMARY KEY,
      kullanici_adi TEXT NOT NULL UNIQUE COLLATE NOCASE, sifre_hash TEXT,
      admin INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE oturumlar (ozet TEXT PRIMARY KEY, kullanici_id INTEGER NOT NULL,
      bitis INTEGER NOT NULL);
    INSERT INTO kullanicilar (kullanici_adi, sifre_hash) VALUES ('Eski', 'aa:bb'), ('Ornek', NULL);
  `);
  eski.close();

  const komut = (...args) =>
    promisify(execFile)(
      process.execPath,
      [fileURLToPath(new URL("../src/hesap-komutu.js", import.meta.url)), ...args],
      { env: { ...process.env, VERITABANI: yol } },
    );
  await komut("admin-yap", "Eski");
  assert.match((await komut("sifre-sifirla", "Eski")).stdout, /geçici şifre: \S{12}/);
  await assert.rejects(komut("admin-yap", "Ornek"));
  await assert.rejects(komut("olmayan-komut", "Eski"));

  const yeni = veritabaniAc(yol);
  const kayit = yeni.prepare("SELECT * FROM kullanicilar WHERE kullanici_adi = 'Eski'").get();
  yeni.close();
  assert.equal(kayit.admin, 1);
  assert.equal(kayit.engelli, 0);
  assert.notEqual(kayit.sifre_hash, "aa:bb");
});
