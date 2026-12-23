import { listeyiGoster } from "./liste.js";
import { oturumKapandiysaYonlendir } from "./menu.js";

listeyiGoster({
  yol: "/ben/sikayetler",
  bosMesaji: "Henüz şikâyet açmadın.",
}).catch((hata) => {
  if (!oturumKapandiysaYonlendir(hata)) console.error(hata);
});
