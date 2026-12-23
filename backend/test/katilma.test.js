import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, beforeEach, test } from "node:test";
import sharp from "sharp";
import { youtubeOku } from "../src/kurallar.js";
import { uygulamaOlustur } from "../src/uygulama.js";
import { veritabaniAc } from "../src/veritabani.js";

const SIFRE = "deneme-sifresi";
const ACIKLAMA = "Sürekli uçuyor ve kimse ona vuramıyor.";
const VIDEO = "https://youtu.be/2Nik3Le2rDo";
const BOL = { sure: 60_000, adet: 1000 };
const SINIRLAR = { kayit: BOL, giris: BOL, sikayet: BOL, yorum: BOL };

let db, sunucu, adres, klasor, png, konumluJpeg;

function sunucuAc(sinirlar) {
  return new Promise((hazir) => {
    const s = uygulamaOlustur(db, { gorselKlasoru: klasor, sinirlar }).listen(0, "127.0.0.1", () =>
      hazir(s),
    );
  });
}

before(async () => {
  const tuval = { create: { width: 40, height: 30, channels: 3, background: "#4a6cf7" } };
  png = await sharp(tuval).png().toBuffer();
  konumluJpeg = await sharp(tuval)
    .jpeg()
    .withExif({ IFD3: { GPSLatitudeRef: "N", GPSLatitude: "41/1 0/1 0/1" } })
    .toBuffer();
  klasor = mkdtempSync(path.join(tmpdir(), "sikayet-test-"));
  db = veritabaniAc(":memory:");
  sunucu = await sunucuAc(SINIRLAR);
  adres = `http://127.0.0.1:${sunucu.address().port}`;
});

after(() => {
  sunucu.close();
  db.close();
  rmSync(klasor, { recursive: true, force: true });
});

beforeEach(() => {
  db.exec("DELETE FROM sikayetler; DELETE FROM kullanicilar;");
});

async function iste(yol, { cerez, json, form, method = json || form ? "POST" : "GET" } = {}) {
  const headers = {};
  if (cerez) headers.cookie = cerez;
  if (json) headers["content-type"] = "application/json";
  const cevap = await fetch(adres + yol, {
    method,
    headers,
    body: json ? JSON.stringify(json) : form,
  });
  const jsonMu = cevap.headers.get("content-type")?.includes("json");
  return {
    kod: cevap.status,
    veri: jsonMu ? await cevap.json() : Buffer.from(await cevap.arrayBuffer()),
    cerez: cevap.headers.get("set-cookie"),
  };
}

async function uye(kullaniciAdi) {
  const cevap = await iste("/api/kayit", { json: { kullaniciAdi, sifre: SIFRE } });
  assert.equal(cevap.kod, 201);
  return cevap.cerez.split(";")[0];
}

function form(alanlar = {}, gorseller = []) {
  const f = new FormData();
  const hepsi = { sikayetEdilen: "hileci_1", aciklama: ACIKLAMA, ...alanlar };
  for (const [ad, deger] of Object.entries(hepsi)) f.append(ad, deger);
  for (const g of gorseller) f.append("gorseller", new Blob([g]), "kanit.png");
  return f;
}

const durumYap = (id, durum) =>
  db.prepare("UPDATE sikayetler SET durum = ? WHERE id = ?").run(durum, id);

test("kayıt, oturum, çıkış ve yeniden giriş", async () => {
  const kayit = await iste("/api/kayit", { json: { kullaniciAdi: "MaviKaptan", sifre: SIFRE } });
  assert.equal(kayit.kod, 201);
  assert.deepEqual(kayit.veri, { kullaniciAdi: "MaviKaptan", admin: false });
  assert.match(kayit.cerez, /HttpOnly/);
  assert.match(kayit.cerez, /SameSite=Strict/);

  const cerez = kayit.cerez.split(";")[0];
  assert.deepEqual((await iste("/api/ben", { cerez })).veri, kayit.veri);
  assert.equal((await iste("/api/cikis", { cerez, method: "POST" })).kod, 204);
  assert.equal((await iste("/api/ben", { cerez })).kod, 401);

  const giris = await iste("/api/giris", { json: { kullaniciAdi: "mavikaptan", sifre: SIFRE } });
  assert.equal(giris.kod, 200);
  assert.deepEqual(giris.veri, kayit.veri);
});

test("şifre ve oturum kodu veritabanında açık durmaz", async () => {
  const cerez = await uye("MaviKaptan");
  const kayitlar = JSON.stringify([
    db.prepare("SELECT * FROM kullanicilar").all(),
    db.prepare("SELECT * FROM oturumlar").all(),
  ]);
  assert.ok(!kayitlar.includes(SIFRE));
  assert.ok(!kayitlar.includes(cerez.split("=")[1]));
});

test("süresi dolan oturum geçmez", async () => {
  const cerez = await uye("MaviKaptan");
  db.exec("UPDATE oturumlar SET bitis = 1");
  assert.equal((await iste("/api/ben", { cerez })).kod, 401);
});

test("kayıt ve giriş hataları", async () => {
  await uye("MaviKaptan");
  db.exec("INSERT INTO kullanicilar (kullanici_adi) VALUES ('OrnekHesap')");
  for (const [yol, json, kod] of [
    ["/api/kayit", { kullaniciAdi: "MAVIKAPTAN", sifre: SIFRE }, 409],
    ["/api/kayit", { kullaniciAdi: "ab", sifre: SIFRE }, 400],
    ["/api/kayit", { kullaniciAdi: "boş luk", sifre: SIFRE }, 400],
    ["/api/kayit", { kullaniciAdi: "YesilKorsan", sifre: "kisa" }, 400],
    ["/api/kayit", {}, 400],
    ["/api/giris", { kullaniciAdi: "MaviKaptan", sifre: "yanlis-sifre" }, 401],
    ["/api/giris", { kullaniciAdi: "OlmayanUye", sifre: SIFRE }, 401],
    ["/api/giris", { kullaniciAdi: "OrnekHesap", sifre: SIFRE }, 401],
  ]) {
    const cevap = await iste(yol, { json });
    assert.equal(cevap.kod, kod, JSON.stringify(json));
    assert.equal(typeof cevap.veri.hata, "string");
  }
});

test("şikâyet onaylanana kadar yalnızca açana ve admine görünür", async () => {
  const [acan, baskasi, admin] = [await uye("Acan"), await uye("Baskasi"), await uye("Yonetici")];
  db.exec("UPDATE kullanicilar SET admin = 1 WHERE kullanici_adi = 'Yonetici'");

  const { kod, veri } = await iste("/api/sikayetler", {
    cerez: acan,
    form: form({ youtubeLinki: VIDEO }, [png]),
  });
  assert.equal(kod, 201);
  assert.equal(veri.durum, "bekliyor");
  assert.equal(veri.acan, "Acan");
  assert.deepEqual(veri.kanitlar[1], { tur: "youtube", videoId: "2Nik3Le2rDo" });

  const sikayet = `/api/sikayetler/${veri.id}`;
  const gorsel = veri.kanitlar[0].url;
  for (const yol of [sikayet, gorsel]) {
    assert.equal((await iste(yol, { cerez: acan })).kod, 200);
    assert.equal((await iste(yol, { cerez: admin })).kod, 200);
    assert.equal((await iste(yol, { cerez: baskasi })).kod, 404);
    assert.equal((await iste(yol)).kod, 404);
  }
  assert.deepEqual((await iste("/api/sikayetler", { cerez: acan })).veri, []);

  durumYap(veri.id, "inceleniyor");
  assert.equal((await iste(sikayet)).kod, 200);
  assert.equal((await iste(gorsel)).kod, 200);
  assert.equal((await iste("/api/sikayetler")).veri.length, 1);
});

test("yüklenen fotoğraftaki konum bilgisi silinir", async () => {
  assert.ok((await sharp(konumluJpeg).metadata()).exif, "test fotoğrafında konum olmalı");
  const cerez = await uye("Acan");
  const { veri } = await iste("/api/sikayetler", { cerez, form: form({}, [konumluJpeg]) });
  const bilgi = await sharp((await iste(veri.kanitlar[0].url, { cerez })).veri).metadata();
  assert.equal(bilgi.format, "webp");
  assert.equal(bilgi.exif, undefined);
});

test("hatalı şikâyetler reddedilir ve geride dosya kalmaz", async () => {
  const cerez = await uye("Acan");
  const once = readdirSync(klasor).length;
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>');
  for (const [ad, govde, kod] of [
    ["kanıt yok", form(), 400],
    ["kısa açıklama", form({ aciklama: "hileci", youtubeLinki: VIDEO }), 400],
    ["hatalı oyuncu adı", form({ sikayetEdilen: "<b>x</b>", youtubeLinki: VIDEO }), 400],
    ["yabancı link", form({ youtubeLinki: "https://ornek.test/watch?v=2Nik3Le2rDo" }), 400],
    ["sahte görsel", form({}, [png, Buffer.from("resim değil")]), 400],
    ["svg", form({}, [svg]), 400],
    ["dört görsel", form({}, [png, png, png, png]), 400],
    ["büyük dosya", form({}, [Buffer.alloc(5 * 1024 * 1024 + 1)]), 413],
  ]) {
    const cevap = await iste("/api/sikayetler", { cerez, form: govde });
    assert.equal(cevap.kod, kod, ad);
    assert.equal(typeof cevap.veri.hata, "string", ad);
  }
  assert.equal((await iste("/api/sikayetler", { form: form({ youtubeLinki: VIDEO }) })).kod, 401);
  assert.equal(readdirSync(klasor).length, once);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM sikayetler").get().n, 0);
});

test("yorumlar yalnızca yayındaki şikâyetlere yazılır", async () => {
  const [acan, baskasi] = [await uye("Acan"), await uye("Baskasi")];
  const { veri } = await iste("/api/sikayetler", {
    cerez: acan,
    form: form({ youtubeLinki: VIDEO }),
  });
  const yol = `/api/sikayetler/${veri.id}/yorumlar`;
  const json = { metin: "  <b>Ben de gördüm</b>  " };

  assert.equal((await iste(yol, { json })).kod, 401);
  assert.equal((await iste(yol, { json, cerez: acan })).kod, 400);
  assert.equal((await iste(yol, { json, cerez: baskasi })).kod, 404);

  durumYap(veri.id, "inceleniyor");
  const yorum = await iste(yol, { json, cerez: baskasi });
  assert.equal(yorum.kod, 201);
  assert.equal(yorum.veri.yazan, "Baskasi");
  assert.equal(yorum.veri.metin, "<b>Ben de gördüm</b>");
  assert.equal((await iste(yol, { json: { metin: "   " }, cerez: baskasi })).kod, 400);
  assert.equal((await iste(yol, { json: { metin: "a".repeat(501) }, cerez: baskasi })).kod, 400);

  const detay = (await iste(`/api/sikayetler/${veri.id}`)).veri;
  assert.deepEqual(detay.yorumlar, [yorum.veri]);
  assert.equal(detay.yorumSayisi, 1);
});

test("çok fazla deneme 429 alır", async () => {
  const dar = await sunucuAc({ ...SINIRLAR, giris: { sure: 60_000, adet: 2 } });
  try {
    const kodlar = [];
    for (let i = 0; i < 3; i++) {
      const cevap = await fetch(`http://127.0.0.1:${dar.address().port}/api/giris`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kullaniciAdi: "Olmayan", sifre: SIFRE }),
      });
      kodlar.push(cevap.status);
      assert.equal(typeof (await cevap.json()).hata, "string");
    }
    assert.deepEqual(kodlar, [401, 401, 429]);
  } finally {
    dar.close();
  }
});

test("YouTube linkinin her biçimi tanınır", () => {
  for (const link of [
    "https://www.youtube.com/watch?v=2Nik3Le2rDo&t=30s",
    "https://m.youtube.com/watch?v=2Nik3Le2rDo",
    "https://youtu.be/2Nik3Le2rDo?si=abc",
    "https://www.youtube.com/shorts/2Nik3Le2rDo",
  ]) {
    assert.equal(youtubeOku(link), "2Nik3Le2rDo", link);
  }
  assert.equal(youtubeOku(""), null);
  assert.throws(() => youtubeOku("https://youtube.com.ornek.test/watch?v=2Nik3Le2rDo"));
});
