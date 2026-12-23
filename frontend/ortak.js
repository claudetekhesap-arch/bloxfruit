// Birden çok sayfanın kullandığı parçalar.

export const DURUM_ADLARI = {
  bekliyor: "Bekliyor",
  inceleniyor: "İnceleniyor",
  banlandi: "Banlandı",
  reddedildi: "Reddedildi",
};

// "mesaj" kullanıcıya gösterilebilir. "kod" HTTP kodudur, sunucuya ulaşılamadıysa 0'dır.
export class ApiHatasi extends Error {
  constructor(kod, mesaj) {
    super(mesaj);
    this.kod = kod;
  }
}

// Tüm API istekleri buradan geçer: await iste("/sikayetler/1")
export async function iste(yol, secenekler) {
  let cevap;
  try {
    cevap = await fetch(`/api${yol}`, secenekler);
  } catch {
    throw new ApiHatasi(0, "Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene.");
  }
  if (cevap.status === 204) return null;

  // Araya giren bir sunucu JSON yerine HTML hata sayfası dönebilir.
  const veri = await cevap.json().catch(() => null);
  if (!cevap.ok || veri === null) {
    throw new ApiHatasi(cevap.status, veri?.hata ?? "Sunucuda bir sorun oluştu. Biraz sonra yeniden dene.");
  }
  return veri;
}

// Veride UTC olan tarih, ziyaretçinin kendi saat dilimine göre yazılır.
const tarihBicimi = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long" });

export function tarihYaz(timeOgesi, tarih) {
  timeOgesi.dateTime = tarih;
  timeOgesi.textContent = tarihBicimi.format(new Date(tarih));
}

export function mesajGoster(oge, metin) {
  oge.textContent = metin;
  oge.hidden = metin === "";
}
