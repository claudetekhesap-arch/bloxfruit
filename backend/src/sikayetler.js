// Herkese açık sorgular. Bekleyen ve reddedilen şikâyetler burada asla dönmez.
const YAYINDAKILER = `
  SELECT s.id,
         s.sikayet_edilen AS sikayetEdilen,
         s.aciklama,
         s.durum,
         k.kullanici_adi AS acan,
         s.tarih,
         (SELECT COUNT(*) FROM yorumlar y WHERE y.sikayet_id = s.id) AS yorumSayisi
  FROM sikayetler s
  JOIN kullanicilar k ON k.id = s.acan_id
  WHERE s.durum IN ('inceleniyor', 'banlandi')
`;

export function yayindakileriListele(db, arama = "") {
  // LIKE yerine instr: kullanıcı adlarında sık geçen "_" LIKE'ta joker karakterdir.
  return db
    .prepare(
      `${YAYINDAKILER}
       AND (?1 = '' OR instr(lower(s.sikayet_edilen), lower(?1)) > 0)
       ORDER BY s.tarih DESC, s.id DESC`,
    )
    .all(arama);
}

export function yayindakiniBul(db, id) {
  const sikayet = db.prepare(`${YAYINDAKILER} AND s.id = ?`).get(id);
  if (!sikayet) return null;

  const kanitlar = db
    .prepare("SELECT tur, deger FROM kanitlar WHERE sikayet_id = ? ORDER BY id")
    .all(id)
    .map(({ tur, deger }) =>
      tur === "youtube" ? { tur, videoId: deger } : { tur, url: deger },
    );

  const yorumlar = db
    .prepare(
      `SELECT y.id, k.kullanici_adi AS yazan, y.metin, y.tarih
       FROM yorumlar y
       JOIN kullanicilar k ON k.id = y.yazan_id
       WHERE y.sikayet_id = ?
       ORDER BY y.tarih, y.id`,
    )
    .all(id);

  return { ...sikayet, kanitlar, yorumlar };
}
