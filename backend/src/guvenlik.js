import { IstekHatasi } from "./kurallar.js";

const URETIM = process.env.NODE_ENV === "production";

// Tarayıcı yalnızca bu sitenin dosyalarını ve YouTube oynatıcısını açar.
const ICERIK_KURALI = [
  "default-src 'self'",
  "img-src 'self' data: blob: https://i.ytimg.com",
  "style-src 'self' 'unsafe-inline'",
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

export function guvenlikBasliklari(req, res, next) {
  res.set({
    "Content-Security-Policy": ICERIK_KURALI,
    "X-Content-Type-Options": "nosniff",
    // YouTube oynatıcısı hangi siteden açıldığını bilmezse "Hata 153" verir.
    "Referrer-Policy": "strict-origin-when-cross-origin",
  });
  if (URETIM) res.set("Strict-Transport-Security", "max-age=31536000");
  next();
}

// Başka bir site, giriş yapmış üyenin tarayıcısını kullanarak işlem yapamaz.
export function yabanciSiteyiEngelle(req, res, next) {
  const kaynak = req.get("sec-fetch-site");
  const degistirir = !["GET", "HEAD", "OPTIONS"].includes(req.method);
  if (degistirir && kaynak && !["same-origin", "none"].includes(kaynak)) {
    throw new IstekHatasi(403, "Bu istek başka bir siteden geldi.");
  }
  next();
}
