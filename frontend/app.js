// Backend'e geçerken yalnızca bu adres "/api/sikayetler" olacak.
const VERI_ADRESI = "ornek-veri/sikayetler.json";

const DURUM_ADLARI = {
  bekliyor: "Bekliyor",
  inceleniyor: "İnceleniyor",
  banlandi: "Banlandı",
  reddedildi: "Reddedildi",
};

const liste = document.querySelector("#kart-listesi");
const mesaj = document.querySelector("#liste-mesaji");
const kalip = document.querySelector("#kart-kalibi");

// Veride UTC olan tarih, ziyaretçinin kendi saat dilimine göre yazılır.
const tarihBicimi = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long" });

function kartOlustur(sikayet) {
  const kart = kalip.content.cloneNode(true).firstElementChild;
  kart.classList.add(`durum-${sikayet.durum}`);

  // Yazılar kullanıcıdan gelir. textContent, içlerindeki HTML'in çalışmasını engeller.
  const yaz = (secici, metin) => {
    kart.querySelector(secici).textContent = metin;
  };
  yaz("h3", sikayet.sikayetEdilen);
  yaz(".durum", DURUM_ADLARI[sikayet.durum]);
  yaz(".aciklama", sikayet.aciklama);
  yaz(".acan", `${sikayet.acan} bildirdi`);
  yaz("time", tarihBicimi.format(new Date(sikayet.tarih)));
  yaz(".yorum-sayisi", `${sikayet.yorumSayisi} yorum`);
  kart.querySelector("time").dateTime = sikayet.tarih;

  return kart;
}

function mesajGoster(metin) {
  mesaj.textContent = metin;
  mesaj.hidden = metin === "";
}

async function sikayetleriGoster() {
  try {
    const cevap = await fetch(VERI_ADRESI);
    if (!cevap.ok) throw new Error(`Sunucu ${cevap.status} döndü`);
    const sikayetler = await cevap.json();

    liste.replaceChildren(...sikayetler.map(kartOlustur));
    mesajGoster(sikayetler.length === 0 ? "Henüz şikâyet yok" : "");
  } catch (hata) {
    console.error(hata);
    mesajGoster("Şikâyetler yüklenemedi. Bağlantını kontrol edip sayfayı yenile.");
  }
}

sikayetleriGoster();
