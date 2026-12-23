import { listeyiGoster } from "./liste.js";

const aramaKutusu = document.querySelector("#arama");
const BEKLEME = 250; // Her tuşta değil, yazma durunca istek gönderilir (milisaniye).

// Kullanıcı adlarında ı ve İ bulunmaz, ama Türkçe klavye yazabilir. İkisi de "i" sayılır.
const sadelestir = (metin) => metin.trim().replace(/[ıİ]/g, "i");

function goster() {
  const arama = sadelestir(aramaKutusu.value);
  listeyiGoster({
    yol: "/sikayetler",
    arama,
    bosMesaji: arama
      ? "Bu ada uyan şikâyet yok. Adın bir bölümünü yazmayı dene."
      : "Henüz şikâyet yok",
  }).catch(console.error);
}

let zamanlayici;
aramaKutusu.addEventListener("input", () => {
  clearTimeout(zamanlayici);
  zamanlayici = setTimeout(goster, BEKLEME);
});

goster();
