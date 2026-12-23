import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import multer from "multer";
import sharp from "sharp";
import { IstekHatasi } from "./kurallar.js";

export const VARSAYILAN_KLASOR = fileURLToPath(new URL("../yuklenenler", import.meta.url));
export const GORSEL_ADRESI = "/yuklenenler/";

const EN_COK = 3;
const EN_BUYUK_MB = 5;

const yukle = multer({
  storage: multer.memoryStorage(),
  limits: { files: EN_COK, fileSize: EN_BUYUK_MB * 1024 * 1024, fields: 10, fieldSize: 16 * 1024 },
}).array("gorseller", EN_COK);

export function gorselleriAl(req, res, next) {
  yukle(req, res, (err) => {
    if (err?.code === "LIMIT_FILE_SIZE") {
      return next(new IstekHatasi(413, `Her görsel en fazla ${EN_BUYUK_MB} MB olabilir.`));
    }
    if (err?.code === "LIMIT_FILE_COUNT" || err?.code === "LIMIT_UNEXPECTED_FILE") {
      return next(new IstekHatasi(400, `En fazla ${EN_COK} görsel yükleyebilirsin.`));
    }
    if (err) return next(new IstekHatasi(400, "Form okunamadı."));
    next();
  });
}

// Görsel yeniden kaydedilir: sahte dosyalar elenir, fotoğraftaki konum bilgisi silinir.
async function temizle(veri) {
  try {
    const gorsel = sharp(veri, { limitInputPixels: 40_000_000 });
    const { format } = await gorsel.metadata();
    if (!["png", "jpeg", "webp"].includes(format)) throw new Error(`Desteklenmeyen tür: ${format}`);
    return await gorsel
      .rotate()
      .resize({ width: 2560, height: 2560, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
  } catch {
    throw new IstekHatasi(400, "Görseller PNG, JPEG veya WebP olmalı.");
  }
}

export async function gorselleriKaydet(klasor, dosyalar) {
  const temizler = [];
  for (const dosya of dosyalar) temizler.push(await temizle(dosya.buffer));

  await mkdir(klasor, { recursive: true });
  const adlar = temizler.map(() => `${randomUUID()}.webp`);
  try {
    for (const [i, veri] of temizler.entries()) await writeFile(path.join(klasor, adlar[i]), veri);
  } catch (err) {
    await gorselleriSil(klasor, adlar);
    throw err;
  }
  return adlar;
}

export async function gorselleriSil(klasor, adlar) {
  await Promise.all(adlar.map((ad) => rm(path.join(klasor, ad), { force: true })));
}
