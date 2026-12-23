import { girisAdresi, oturumKapandiysaYonlendir } from "./menu.js";
import { DURUM_ADLARI, iste, mesajGoster, tarihYaz } from "./ortak.js";

const mesaj = document.querySelector("#detay-mesaji");
const detay = document.querySelector("#detay");
const yorumFormu = document.querySelector("#yorum-formu");
const id = new URLSearchParams(location.search).get("id");

// Yayında olmayan şikâyeti yalnızca açan kişi ve adminler görür; yoruma da kapalıdır.
const DURUM_NOTLARI = {
  bekliyor: "Bu şikâyet admin onayı bekliyor. Şimdilik yalnızca şikâyeti açan kişi ve adminler görebilir.",
  reddedildi: "Kanıt yetersiz bulundu. Bu şikâyeti yalnızca açan kişi ve adminler görebilir.",
};

function gorselOlustur(kanit, sira) {
  const img = document.createElement("img");
  img.src = kanit.url;
  img.alt = `Kanıt görseli ${sira}`;
  return img;
}

function videoOlustur(kanit, sira) {
  const iframe = document.createElement("iframe");
  // encodeURIComponent, bozuk bir kimliğin adresi değiştirmesini engeller.
  iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(kanit.videoId)}`;
  iframe.title = `Kanıt videosu ${sira}`;
  iframe.allowFullscreen = true;
  // YouTube, hangi siteden geldiğini bilmeden videoyu oynatmaz.
  iframe.referrerPolicy = "strict-origin-when-cross-origin";
  return iframe;
}

function kanitOlustur(kanit, i) {
  const li = document.createElement("li");
  li.append(kanit.tur === "youtube" ? videoOlustur(kanit, i + 1) : gorselOlustur(kanit, i + 1));
  return li;
}

function yorumOlustur(yorum) {
  const li = document.querySelector("#yorum-kalibi").content.cloneNode(true).firstElementChild;
  li.querySelector(".yazan").textContent = yorum.yazan;
  li.querySelector(".metin").textContent = yorum.metin;
  tarihYaz(li.querySelector("time"), yorum.tarih);
  return li;
}

function yorumSayisiniYaz() {
  const sayi = detay.querySelector("#yorumlar").children.length;
  detay.querySelector("#yorum-basligi").textContent = `Yorumlar (${sayi})`;
  detay.querySelector("#yorum-yok").hidden = sayi > 0;
}

function detayiGoster(sikayet) {
  const yaz = (secici, metin) => {
    detay.querySelector(secici).textContent = metin;
  };
  document.title = `${sikayet.sikayetEdilen} - Hileci Şikâyet Forumu`;
  detay.classList.add(`durum-${sikayet.durum}`);
  yaz("h1", sikayet.sikayetEdilen);
  yaz(".durum", DURUM_ADLARI[sikayet.durum]);
  yaz(".aciklama", sikayet.aciklama);
  yaz(".acan", `${sikayet.acan} bildirdi`);
  tarihYaz(detay.querySelector(".bilgi time"), sikayet.tarih);

  detay.querySelector("#kanitlar").replaceChildren(...sikayet.kanitlar.map(kanitOlustur));
  detay.querySelector("#yorumlar").replaceChildren(...sikayet.yorumlar.map(yorumOlustur));
  yorumSayisiniYaz();

  const not = DURUM_NOTLARI[sikayet.durum] ?? "";
  mesajGoster(detay.querySelector("#durum-notu"), not);
  detay.querySelector("#yorum-bolumu").hidden = not !== "";
  detay.hidden = false;
}

async function detayiYukle() {
  const bulunamadi = "Bu şikâyet bulunamadı. Kaldırılmış veya henüz yayınlanmamış olabilir.";

  if (!/^\d+$/.test(id)) return mesajGoster(mesaj, bulunamadi);
  try {
    detayiGoster(await iste(`/sikayetler/${id}`));
    mesajGoster(mesaj, "");
  } catch (hata) {
    console.error(hata);
    mesajGoster(mesaj, hata.kod === 404 ? bulunamadi : hata.message);
  }
}

yorumFormu.addEventListener("submit", async (olay) => {
  olay.preventDefault();
  const dugme = yorumFormu.querySelector("button");
  const hataYazisi = yorumFormu.querySelector("#form-hatasi");
  dugme.disabled = true;
  mesajGoster(hataYazisi, "");
  try {
    const yorum = await iste(`/sikayetler/${id}/yorumlar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ metin: yorumFormu.elements.metin.value }),
    });
    detay.querySelector("#yorumlar").append(yorumOlustur(yorum));
    yorumSayisiniYaz();
    yorumFormu.reset();
  } catch (hata) {
    if (oturumKapandiysaYonlendir(hata)) return;
    mesajGoster(hataYazisi, hata.message);
  } finally {
    dugme.disabled = false;
  }
});

document.querySelector("#yorum-girisi").href = girisAdresi();
detayiYukle();
