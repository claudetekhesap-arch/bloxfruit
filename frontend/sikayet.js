import { DURUM_ADLARI, detayAdresi, mesajGoster, tarihYaz } from "./ortak.js";

const mesaj = document.querySelector("#detay-mesaji");
const detay = document.querySelector("#detay");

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
  yaz("#yorum-basligi", `Yorumlar (${sikayet.yorumlar.length})`);
  tarihYaz(detay.querySelector(".bilgi time"), sikayet.tarih);

  detay.querySelector("#kanitlar").replaceChildren(...sikayet.kanitlar.map(kanitOlustur));
  detay.querySelector("#yorumlar").replaceChildren(...sikayet.yorumlar.map(yorumOlustur));
  detay.querySelector("#yorum-yok").hidden = sikayet.yorumlar.length > 0;
  detay.hidden = false;
}

async function detayiYukle() {
  const id = new URLSearchParams(location.search).get("id");
  const bulunamadi = "Bu şikâyet bulunamadı. Kaldırılmış veya henüz yayınlanmamış olabilir.";

  if (!/^\d+$/.test(id)) return mesajGoster(mesaj, bulunamadi);
  try {
    const cevap = await fetch(detayAdresi(id));
    if (cevap.status === 404) return mesajGoster(mesaj, bulunamadi);
    if (!cevap.ok) throw new Error(`Sunucu ${cevap.status} döndü`);
    detayiGoster(await cevap.json());
    mesajGoster(mesaj, "");
  } catch (hata) {
    console.error(hata);
    mesajGoster(mesaj, "Şikâyet yüklenemedi. Bağlantını kontrol edip sayfayı yenile.");
  }
}

detayiYukle();
