// Menüyü giriş durumuna göre düzenler. Giriş gereken sayfalar da buradan yararlanır.
import { iste } from "./ortak.js";

// Giriş yapılmışsa { kullaniciAdi, admin }, yapılmamışsa null.
export const ben = iste("/ben").catch((hata) => {
  if (hata.kod !== 401) console.error(hata);
  return null;
});

// Giriş yapınca bulunulan sayfaya dönülür.
export function girisAdresi() {
  const buSayfa = location.pathname.split("/").pop() + location.search;
  return `giris.html?donus=${encodeURIComponent(buSayfa)}`;
}

// Oturum her an kapanabilir. Kapandıysa giriş sayfasını açar ve true döner.
export function oturumKapandiysaYonlendir(hata) {
  if (hata.kod !== 401) return false;
  location.assign(girisAdresi());
  return true;
}

ben.then((kullanici) => {
  for (const oge of document.querySelectorAll("[data-goster]")) {
    oge.hidden = oge.dataset.goster !== (kullanici ? "uye" : "ziyaretci");
  }
  if (kullanici) document.querySelector("#kullanici-adi").textContent = kullanici.kullaniciAdi;
});

document.querySelector("#cikis").addEventListener("click", async (olay) => {
  olay.target.disabled = true;
  try {
    await iste("/cikis", { method: "POST" });
    location.assign("index.html");
  } catch (hata) {
    olay.target.disabled = false;
    alert(hata.message);
  }
});
