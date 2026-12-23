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
const aramaKutusu = document.querySelector("#arama");

let sikayetler = [];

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

// Kullanıcı adlarında ı ve İ bulunmaz, ama Türkçe klavye yazabilir. İkisi de "i" sayılır.
function sadelestir(metin) {
  return metin.trim().replace(/[ıİ]/g, "i").toLowerCase();
}

function listeyiGoster() {
  const aranan = sadelestir(aramaKutusu.value);
  const uyanlar = sikayetler.filter((s) => sadelestir(s.sikayetEdilen).includes(aranan));

  liste.replaceChildren(...uyanlar.map(kartOlustur));
  if (sikayetler.length === 0) mesajGoster("Henüz şikâyet yok");
  else if (uyanlar.length === 0) mesajGoster("Bu ada uyan şikâyet yok. Adın bir bölümünü yazmayı dene.");
  else mesajGoster("");
}

async function sikayetleriYukle() {
  try {
    const cevap = await fetch(VERI_ADRESI);
    if (!cevap.ok) throw new Error(`Sunucu ${cevap.status} döndü`);
    sikayetler = await cevap.json();
    listeyiGoster();

    // Veri gelmeden arama yapılırsa "yükleniyor" yazısı kaybolmasın diye burada bağlanır.
    aramaKutusu.addEventListener("input", listeyiGoster);
  } catch (hata) {
    console.error(hata);
    mesajGoster("Şikâyetler yüklenemedi. Bağlantını kontrol edip sayfayı yenile.");
  }
}

sikayetleriYukle();
