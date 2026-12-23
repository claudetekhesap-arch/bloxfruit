// Giriş ve kayıt sayfaları. Hangi adrese gönderileceği formun data-yol özelliğindedir.
import { ben } from "./menu.js";
import { iste, mesajGoster } from "./ortak.js";

const form = document.querySelector("#hesap-formu");
const hataYazisi = document.querySelector("#form-hatasi");
const donus = new URLSearchParams(location.search).get("donus") ?? "";

// Yalnızca bu sitenin sayfalarına dönülür; link başka bir siteye yönlendiremez.
const donusSayfasi = /^[a-z-]+\.html(\?id=\d+)?$/.test(donus) ? donus : "index.html";

// Giriş ile kayıt arasında geçince dönülecek sayfa unutulmasın.
if (donusSayfasi !== "index.html") {
  document.querySelector("#diger-sayfa").search = `?donus=${encodeURIComponent(donusSayfasi)}`;
}

ben.then((kullanici) => {
  if (kullanici) location.replace(donusSayfasi);
});

form.addEventListener("submit", async (olay) => {
  olay.preventDefault();
  const dugme = form.querySelector("button");
  dugme.disabled = true;
  mesajGoster(hataYazisi, "");
  try {
    await iste(form.dataset.yol, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    location.replace(donusSayfasi);
  } catch (hata) {
    mesajGoster(hataYazisi, hata.message);
    dugme.disabled = false;
  }
});
