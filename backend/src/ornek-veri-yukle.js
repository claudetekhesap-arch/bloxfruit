import { ornekVeriYukle } from "./ornek-veri.js";
import { veritabaniAc } from "./veritabani.js";

const db = veritabaniAc();
console.log(
  ornekVeriYukle(db)
    ? "Örnek veri yüklendi."
    : "Veritabanında zaten şikâyet var, hiçbir şey değiştirilmedi.",
);
db.close();
