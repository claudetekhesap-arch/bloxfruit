// Şikâyet kartlarını yükler ve gösterir. Sayfada #kart-listesi, #liste-mesaji,
// #kart-kalibi ve #daha-fazla bulunmalıdır.
import { DURUM_ADLARI, iste, mesajGoster, tarihYaz } from "./ortak.js";

const SAYFA_BOYU = 50; // Backend bir seferde en fazla bu kadar kayıt verir.

const liste = document.querySelector("#kart-listesi");
const mesaj = document.querySelector("#liste-mesaji");
const kalip = document.querySelector("#kart-kalibi");
const dahaFazla = document.querySelector("#daha-fazla");

let sonIstek = 0;
let gosterilen = { yol: "", arama: "", bosMesaji: "", sayfa: 1 };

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

async function yukle(istenen) {
  // Yavaş gelen eski bir cevap, yeni aramanın sonucunun üstüne yazılmasın.
  const buIstek = ++sonIstek;
  dahaFazla.disabled = true;
  try {
    const soru = new URLSearchParams({ sayfa: istenen.sayfa });
    if (istenen.arama) soru.set("arama", istenen.arama);
    const sikayetler = await iste(`${istenen.yol}?${soru}`);
    if (buIstek !== sonIstek) return;

    const kartlar = sikayetler.map(kartOlustur);
    if (istenen.sayfa === 1) liste.replaceChildren(...kartlar);
    else liste.append(...kartlar);

    gosterilen = istenen;
    dahaFazla.hidden = sikayetler.length < SAYFA_BOYU;
    mesajGoster(mesaj, liste.children.length === 0 ? istenen.bosMesaji : "");
  } catch (hata) {
    if (buIstek !== sonIstek) return;
    // Yeni bir aramada eski sonuçlar kalırsa aranan bulunmuş sanılır.
    if (istenen.sayfa === 1) {
      liste.replaceChildren();
      dahaFazla.hidden = true;
    }
    mesajGoster(mesaj, hata.message);
    throw hata;
  } finally {
    if (buIstek === sonIstek) dahaFazla.disabled = false;
  }
}

dahaFazla.addEventListener("click", () => {
  yukle({ ...gosterilen, sayfa: gosterilen.sayfa + 1 }).catch(console.error);
});

export function listeyiGoster({ yol, arama = "", bosMesaji }) {
  return yukle({ yol, arama, bosMesaji, sayfa: 1 });
}
