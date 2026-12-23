// Kullanıcıya gösterilecek hata. Uygulamanın hata yakalayıcısı JSON'a çevirir.
export class IstekHatasi extends Error {
  constructor(status, mesaj) {
    super(mesaj);
    this.status = status;
    this.goster = true;
  }
}

function yazi(deger, ad, enAz, enCok) {
  const temiz = typeof deger === "string" ? deger.trim() : "";
  if (temiz.length < enAz || temiz.length > enCok) {
    throw new IstekHatasi(400, `${ad} ${enAz}-${enCok} karakter olmalı.`);
  }
  return temiz;
}

export function kullaniciAdiOku(deger, ad = "Kullanıcı adı") {
  const temiz = yazi(deger, ad, 3, 20);
  if (!/^[A-Za-z0-9_]+$/.test(temiz)) {
    throw new IstekHatasi(400, `${ad} yalnızca İngilizce harf, rakam ve alt çizgi içerebilir.`);
  }
  return temiz;
}

// Yeni hesaplar yönetici gibi görünen bir ad alamaz.
export function yeniKullaniciAdiOku(deger) {
  const ad = kullaniciAdiOku(deger);
  if (/^(admin|moderator)/i.test(ad)) {
    throw new IstekHatasi(400, "Bu kullanıcı adı kullanılamaz.");
  }
  return ad;
}

// Hatalı numara, olmayan kayıtla aynı cevabı alır.
export function numaraOku(deger) {
  const sayi = Number(deger);
  return Number.isSafeInteger(sayi) ? sayi : -1;
}

export function aramaOku(deger = "") {
  if (typeof deger !== "string") throw new IstekHatasi(400, "Arama tek bir yazı olmalı.");
  return deger.trim();
}

export function sayfaOku(deger = "1") {
  if (typeof deger !== "string" || !/^[1-9]\d{0,5}$/.test(deger)) {
    throw new IstekHatasi(400, "Sayfa numarası 1 veya daha büyük olmalı.");
  }
  return Number(deger);
}

export function sifreOku(deger) {
  // Şifre kırpılmaz: baştaki ve sondaki boşluk da şifrenin parçasıdır.
  if (typeof deger !== "string" || deger.length < 8 || deger.length > 128) {
    throw new IstekHatasi(400, "Şifre 8-128 karakter olmalı.");
  }
  return deger;
}

export const aciklamaOku = (deger) => yazi(deger, "Açıklama", 20, 1000);
export const yorumOku = (deger) => yazi(deger, "Yorum", 1, 500);

// Linkten 11 karakterlik video kimliğini çıkarır. Link boşsa null döner.
export function youtubeOku(deger) {
  if (deger === undefined || deger === "") return null;

  let link;
  try {
    link = new URL(String(deger).trim());
  } catch {
    throw new IstekHatasi(400, "YouTube linki geçerli değil.");
  }

  const site = link.hostname.replace(/^(www|m)\./, "");
  const [ilk, ikinci] = link.pathname.split("/").filter(Boolean);
  let kimlik;
  if (site === "youtu.be") kimlik = ilk;
  else if (site === "youtube.com") {
    kimlik = ["shorts", "embed", "live"].includes(ilk) ? ikinci : link.searchParams.get("v");
  }

  if (!/^[A-Za-z0-9_-]{11}$/.test(kimlik ?? "")) {
    throw new IstekHatasi(400, "YouTube linki geçerli değil.");
  }
  return kimlik;
}
