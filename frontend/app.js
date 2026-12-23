import { DURUM_ADLARI, LISTE_ADRESI, mesajGoster, tarihYaz } from "./ortak.js";

const liste = document.querySelector("#kart-listesi");
const mesaj = document.querySelector("#liste-mesaji");
const kalip = document.querySelector("#kart-kalibi");
const aramaKutusu = document.querySelector("#arama");

let sikayetler = [];

function kartOlustur(sikayet) {
  const kart = kalip.content.cloneNode(true).firstElementChild;
  kart.classList.add(`durum-${sikayet.durum}`);

  // Yazılar kullanıcıdan gelir. textContent, içlerindeki HTML'in çalışmasını engeller.
  const yaz = (secici, metin) => {
    kart.querySelector(secici).textContent = metin;
  };
  yaz("h3 a", sikayet.sikayetEdilen);
  kart.querySelector("h3 a").href = `sikayet.html?id=${sikayet.id}`;
  yaz(".durum", DURUM_ADLARI[sikayet.durum]);
  yaz(".aciklama", sikayet.aciklama);
  yaz(".acan", `${sikayet.acan} bildirdi`);
  yaz(".yorum-sayisi", `${sikayet.yorumSayisi} yorum`);
  tarihYaz(kart.querySelector("time"), sikayet.tarih);

  return kart;
}

// Kullanıcı adlarında ı ve İ bulunmaz, ama Türkçe klavye yazabilir. İkisi de "i" sayılır.
function sadelestir(metin) {
  return metin.trim().replace(/[ıİ]/g, "i").toLowerCase();
}

function listeyiGoster() {
  const aranan = sadelestir(aramaKutusu.value);
  const uyanlar = sikayetler.filter((s) => sadelestir(s.sikayetEdilen).includes(aranan));

  liste.replaceChildren(...uyanlar.map(kartOlustur));
  if (sikayetler.length === 0) mesajGoster(mesaj, "Henüz şikâyet yok");
  else if (uyanlar.length === 0) mesajGoster(mesaj, "Bu ada uyan şikâyet yok. Adın bir bölümünü yazmayı dene.");
  else mesajGoster(mesaj, "");
}

async function sikayetleriYukle() {
  try {
    const cevap = await fetch(LISTE_ADRESI);
    if (!cevap.ok) throw new Error(`Sunucu ${cevap.status} döndü`);
    sikayetler = await cevap.json();
    listeyiGoster();

    // Veri gelmeden arama yapılırsa "yükleniyor" yazısı kaybolmasın diye burada bağlanır.
    aramaKutusu.addEventListener("input", listeyiGoster);
  } catch (hata) {
    console.error(hata);
    mesajGoster(mesaj, "Şikâyetler yüklenemedi. Bağlantını kontrol edip sayfayı yenile.");
  }
}

sikayetleriYukle();
