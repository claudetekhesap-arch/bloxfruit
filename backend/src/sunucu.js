import { uygulamaOlustur } from "./uygulama.js";
import { veritabaniAc } from "./veritabani.js";

const PORT = Number(process.env.PORT) || 3000;

// Yalnızca bu bilgisayardan erişilir. Yayına alırken HOST ayarlanır.
const HOST = process.env.HOST || "127.0.0.1";

uygulamaOlustur(veritabaniAc(process.env.VERITABANI)).listen(PORT, HOST, (err) => {
  if (err) throw err;
  console.log(`Sunucu hazır: http://${HOST}:${PORT}/api/sikayetler`);
});
