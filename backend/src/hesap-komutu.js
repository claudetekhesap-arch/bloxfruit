// Admin yetkisi yalnızca buradan, sunucunun başındaki kişi tarafından verilir.
import { geciciSifreVer, yetkiVer } from "./hesaplar.js";
import { veritabaniAc } from "./veritabani.js";

const KOMUTLAR = {
  "admin-yap": (db, ad) => yetkiVer(db, ad, true) && `${ad} artık admin.`,
  "admin-kaldir": (db, ad) => yetkiVer(db, ad, false) && `${ad} artık admin değil.`,
  "sifre-sifirla": async (db, ad) => {
    const sifre = await geciciSifreVer(db, ad);
    return sifre && `${ad} için geçici şifre: ${sifre}\nGiriş yapınca değiştirmesini söyleyin.`;
  },
};

const [komut, ad] = process.argv.slice(2);
if (!Object.hasOwn(KOMUTLAR, komut ?? "") || !ad) {
  console.error(`Kullanım: npm run hesap -- <${Object.keys(KOMUTLAR).join("|")}> <kullanıcı adı>`);
  process.exitCode = 1;
} else {
  const db = veritabaniAc(process.env.VERITABANI);
  const mesaj = await KOMUTLAR[komut](db, ad);
  if (mesaj) console.log(mesaj);
  else {
    console.error(`${ad} adında, şifresi olan bir hesap yok. Önce siteden kayıt olunmalı.`);
    process.exitCode = 1;
  }
  db.close();
}
