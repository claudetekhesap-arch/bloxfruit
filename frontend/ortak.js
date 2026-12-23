// Birden çok sayfanın kullandığı parçalar.

// Backend'e geçerken yalnızca bu iki adres değişecek:
// "/api/sikayetler" ve `/api/sikayetler/${id}`
export const LISTE_ADRESI = "ornek-veri/sikayetler.json";
export const detayAdresi = (id) => `ornek-veri/sikayet-${id}.json`;

export const DURUM_ADLARI = {
  bekliyor: "Bekliyor",
  inceleniyor: "İnceleniyor",
  banlandi: "Banlandı",
  reddedildi: "Reddedildi",
};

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
