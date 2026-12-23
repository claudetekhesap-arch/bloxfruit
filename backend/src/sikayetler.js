const SECIM = `
  SELECT s.id,
         s.sikayet_edilen AS sikayetEdilen,
         s.aciklama,
         s.durum,
         k.kullanici_adi AS acan,
         s.tarih,
         (SELECT COUNT(*) FROM yorumlar y WHERE y.sikayet_id = s.id) AS yorumSayisi
  FROM sikayetler s
  JOIN kullanicilar k ON k.id = s.acan_id
`;

export const SAYFA_BOYU = 50;
export const DURUMLAR = ["bekliyor", "inceleniyor", "banlandi", "reddedildi"];
const YAYIN_DURUMLARI = ["inceleniyor", "banlandi"];
const YAYINDA = `s.durum IN ('${YAYIN_DURUMLARI.join("', '")}')`;

// Yayında olmayanları yalnızca şikâyeti açan kişi ve adminler görür.
const GOREBILIR = `(${YAYINDA} OR s.acan_id = :kullaniciId OR :admin = 1)`;
const bakan = (kullanici) => ({
  kullaniciId: kullanici?.id ?? null,
  admin: kullanici?.admin ? 1 : 0,
});

export const yayindaMi = (sikayet) => YAYIN_DURUMLARI.includes(sikayet.durum);

export function sikayetleriListele(
  db,
  { yayinda = false, durum = null, acanId = null, arama = "", sayfa = 1, eskidenYeniye = false },
) {
  const yon = eskidenYeniye ? "ASC" : "DESC";
  // LIKE yerine instr: kullanıcı adlarında sık geçen "_" LIKE'ta joker karakterdir.
  return db
    .prepare(
      `${SECIM}
       WHERE (:yayinda = 0 OR ${YAYINDA})
         AND (:durum IS NULL OR s.durum = :durum)
         AND (:acanId IS NULL OR s.acan_id = :acanId)
         AND (:arama = '' OR instr(lower(s.sikayet_edilen), lower(:arama)) > 0)
       ORDER BY s.tarih ${yon}, s.id ${yon}
       LIMIT :adet OFFSET :atla`,
    )
    .all({
      yayinda: yayinda ? 1 : 0,
      durum,
      acanId,
      arama,
      adet: SAYFA_BOYU,
      atla: (sayfa - 1) * SAYFA_BOYU,
    });
}

export function sikayetBul(db, id, kullanici) {
  const sikayet = db
    .prepare(`${SECIM} WHERE s.id = :id AND ${GOREBILIR}`)
    .get({ id, ...bakan(kullanici) });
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

export function gorseliGorebilirMi(db, url, kullanici) {
  return Boolean(
    db
      .prepare(
        `SELECT 1 FROM kanitlar b JOIN sikayetler s ON s.id = b.sikayet_id
         WHERE b.tur = 'gorsel' AND b.deger = :url AND ${GOREBILIR}`,
      )
      .get({ url, ...bakan(kullanici) }),
  );
}

export function sikayetEkle(db, { sikayetEdilen, aciklama, acanId, gorselUrlleri, videoId }) {
  const kanitEkle = db.prepare("INSERT INTO kanitlar (sikayet_id, tur, deger) VALUES (?, ?, ?)");
  db.exec("BEGIN");
  try {
    const id = db
      .prepare(
        "INSERT INTO sikayetler (sikayet_edilen, aciklama, acan_id, tarih) VALUES (?, ?, ?, ?)",
      )
      .run(sikayetEdilen, aciklama, acanId, new Date().toISOString()).lastInsertRowid;
    for (const url of gorselUrlleri) kanitEkle.run(id, "gorsel", url);
    if (videoId) kanitEkle.run(id, "youtube", videoId);
    db.exec("COMMIT");
    return id;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function yorumEkle(db, sikayetId, yazan, metin) {
  const tarih = new Date().toISOString();
  const id = db
    .prepare("INSERT INTO yorumlar (sikayet_id, yazan_id, metin, tarih) VALUES (?, ?, ?, ?)")
    .run(sikayetId, yazan.id, metin, tarih).lastInsertRowid;
  return { id, yazan: yazan.kullaniciAdi, metin, tarih };
}
