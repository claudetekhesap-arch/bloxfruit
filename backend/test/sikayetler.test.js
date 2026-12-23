import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { ornekVeriYukle } from "../src/ornek-veri.js";
import { uygulamaOlustur } from "../src/uygulama.js";
import { veritabaniAc } from "../src/veritabani.js";

const ornek = (ad) =>
  JSON.parse(readFileSync(new URL(`../../frontend/ornek-veri/${ad}`, import.meta.url), "utf8"));

let db, sunucu, adres;

before(async () => {
  db = veritabaniAc(":memory:");
  ornekVeriYukle(db);
  const ekle = db.prepare(
    `INSERT INTO sikayetler (id, sikayet_edilen, aciklama, durum, acan_id, tarih)
     VALUES (?, ?, 'Yayında olmayan şikâyet', ?, 1, '2026-12-23T10:00:00Z')`,
  );
  ekle.run(10, "gizli_bekleyen", "bekliyor");
  ekle.run(11, "gizli_reddedilen", "reddedildi");

  await new Promise((hazir) => {
    sunucu = uygulamaOlustur(db).listen(0, "127.0.0.1", hazir);
  });
  adres = `http://127.0.0.1:${sunucu.address().port}`;
});

after(() => {
  sunucu.close();
  db.close();
});

async function iste(yol) {
  const cevap = await fetch(adres + yol);
  return { kod: cevap.status, veri: await cevap.json() };
}

test("liste, frontend'in örnek verisiyle birebir aynı", async () => {
  const { kod, veri } = await iste("/api/sikayetler");
  assert.equal(kod, 200);
  assert.deepEqual(veri, ornek("sikayetler.json"));
});

test("detay, frontend'in örnek verisiyle birebir aynı", async () => {
  const { kod, veri } = await iste("/api/sikayetler/1");
  assert.equal(kod, 200);
  assert.deepEqual(veri, ornek("sikayet-1.json"));
});

test("bekleyen ve reddedilen şikâyetler sızmaz", async () => {
  assert.deepEqual((await iste("/api/sikayetler?arama=gizli")).veri, []);
  assert.equal((await iste("/api/sikayetler/10")).kod, 404);
  assert.equal((await iste("/api/sikayetler/11")).kod, 404);
});

test("arama büyük-küçük harfe bakmaz", async () => {
  const { veri } = await iste("/api/sikayetler?arama=HIZLI");
  assert.deepEqual(veri.map((s) => s.id), [1]);
});

test("aramadaki özel karakterler joker sayılmaz", async () => {
  assert.equal((await iste("/api/sikayetler?arama=%25")).veri.length, 0);
  assert.equal((await iste("/api/sikayetler?arama=k_h")).veri.length, 1);
  assert.equal((await iste("/api/sikayetler?arama=o_n")).veri.length, 0);
  assert.equal((await iste("/api/sikayetler?arama='%20OR%201=1--")).veri.length, 0);
});

test("hatalı istekler JSON hata döner", async () => {
  for (const [yol, kod] of [
    ["/api/sikayetler/999", 404],
    ["/api/sikayetler/abc", 404],
    ["/api/yok", 404],
    ["/api/sikayetler?arama=a&arama=b", 400],
    ["/api/sikayetler/%E0%A4%A", 400],
  ]) {
    const cevap = await iste(yol);
    assert.equal(cevap.kod, kod, yol);
    assert.equal(typeof cevap.veri.hata, "string", yol);
  }
});

test("örnek veri dolu veritabanına ikinci kez yüklenmez", () => {
  assert.equal(ornekVeriYukle(db), false);
});
