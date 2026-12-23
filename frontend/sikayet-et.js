import { ben, girisAdresi, oturumKapandiysaYonlendir } from "./menu.js";
import { iste, mesajGoster } from "./ortak.js";

const EN_COK_GORSEL = 3;
const EN_BUYUK_MB = 5;

const form = document.querySelector("#sikayet-formu");
const gorseller = document.querySelector("#gorseller");
const hataYazisi = document.querySelector("#form-hatasi");

ben.then((kullanici) => {
  if (kullanici) form.hidden = false;
  else location.replace(girisAdresi());
});

// Backend de denetler. Buradaki denetim, büyük dosyaları boşuna göndermemek içindir.
function kanitHatasi() {
  const dosyalar = [...gorseller.files];
  if (dosyalar.length > EN_COK_GORSEL) return `En fazla ${EN_COK_GORSEL} görsel seçebilirsin.`;
  const buyuk = dosyalar.find((d) => d.size > EN_BUYUK_MB * 1024 * 1024);
  if (buyuk) return `"${buyuk.name}" ${EN_BUYUK_MB} MB'tan büyük. Daha küçük bir görsel seç.`;
  if (dosyalar.length === 0 && !form.elements.youtubeLinki.value.trim()) {
    return "Kanıt olarak en az bir görsel veya YouTube linki ekle.";
  }
  return "";
}

form.addEventListener("submit", async (olay) => {
  olay.preventDefault();
  const hataMetni = kanitHatasi();
  mesajGoster(hataYazisi, hataMetni);
  if (hataMetni) return;

  const dugme = form.querySelector("button");
  dugme.disabled = true;
  dugme.textContent = "Gönderiliyor…";
  try {
    const sikayet = await iste("/sikayetler", { method: "POST", body: new FormData(form) });
    location.replace(`sikayet.html?id=${sikayet.id}`);
  } catch (hata) {
    if (oturumKapandiysaYonlendir(hata)) return;
    mesajGoster(hataYazisi, hata.message);
    dugme.disabled = false;
    dugme.textContent = "Şikâyeti gönder";
  }
});
