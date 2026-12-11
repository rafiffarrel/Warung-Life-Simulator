import type { EventId } from '../../content/events';
import type { FishId } from '../../content/fish';
import type { CosmeticId } from '../../content/rewards';
import type { SideJobId } from '../../content/sideJobs';
import type { RivalId } from '../../sim/systems/aduLaris';

/** Village events, the event banner and the Acara tab. */
export const events = {
  names: {
    jumatan: 'Jumatan',
    pengajian: 'Pengajian',
    kerjaBakti: 'Kerja bakti',
    tujuhbelasan: 'Lomba 17 Agustus',
    sahur: 'Sahur',
    puasa: 'Puasa',
    ngabuburit: 'Ngabuburit',
    lebaran: 'Lebaran',
    banjir: 'Banjir',
    matiListrik: 'Mati listrik',
    hargaNaik: 'Harga naik',
    rombongan: 'Rombongan',
    maling: 'Maling',
  } satisfies Record<EventId, string>,
  about: {
    jumatan: 'Sholat Jumat di masjid. Bapak-bapak tidak belanja dulu.',
    pengajian: 'Pengajian malam Jumat di masjid. Ibu-ibu bawa kue.',
    kerjaBakti: 'Bersih-bersih kampung di lapangan. Pak RT senang kalau ikut.',
    tujuhbelasan: 'Lomba makan kerupuk dan balap karung. Kerupuk dan bendera laris.',
    sahur: 'Warga makan sahur. Mi dan telur dicari.',
    puasa: 'Siang hari warga berpuasa, warung sepi.',
    ngabuburit: 'Menjelang buka puasa, pembeli takjil ramai.',
    lebaran: 'Hari raya! Uang THR bikin belanja lebih banyak.',
    banjir: 'Air naik. Angkat barang di rak bawah sebelum terlambat.',
    matiListrik: 'Kulkas dan QRIS tidak jalan. Lilin dicari orang.',
    hargaNaik: 'Harga di agen naik. Wajar kalau harga jual ikut naik.',
    rombongan: 'Satu pembeli belanja banyak untuk rombongan.',
    maling: 'Ada yang mengambil barang dari rak.',
  } satisfies Record<EventId, string>,
  until: 'sampai {time}',
  at: '{weekday}, {time}',
  today: 'Hari ini, {time}',
  joinAt: 'Bisa ikut di {place}',
  joined: 'Sudah ikut',
  none: 'Tidak ada acara minggu ini.',
  power: 'Listrik mati sampai {time}',
  spike: '{category} naik {pct}%',
  flood: {
    title: 'Air mulai naik!',
    body: 'Angkat barang di rak bawah ke bale-bale sebelum banjir masuk warung.',
    lift: 'Angkat barang',
    lifted: 'Barang sudah aman di atas',
    goBack: 'Cepat ke warung!',
    timeLeft: 'Air sampai sekitar {time}',
  },
  ramadan: {
    title: 'Bulan Ramadan',
    sahur: 'Bangun sahur jam 03.00',
    sahurHint: 'Ada pembeli sahur, tapi harinya lebih panjang.',
    on: 'Ya',
    off: 'Tidak',
  },
  action: {
    masjid: 'Ikut ke masjid',
    lapangan: 'Ikut ke lapangan',
  },
  away: {
    event: 'Ikut {event}…',
    job: '{job}…',
  },
} as const;

/** Fishing at the pond. */
export const fishing = {
  names: {
    wader: 'Wader',
    mujair: 'Mujair',
    nila: 'Nila',
    lele: 'Lele',
    gurame: 'Gurame',
    belut: 'Belut',
  } satisfies Record<FishId, string>,
  title: 'Mancing di kolam',
  waiting: 'Menunggu umpan dimakan…',
  bite: 'Ada yang makan umpan! Tarik!',
  hint: 'Tahan tombol supaya ikannya tetap di kotak hijau sampai penuh.',
  hold: 'Tahan',
  stop: 'Udahan',
  again: 'Lempar lagi',
  catch: 'Tarikan',
  pantry: 'Ikan dibawa',
  sellHint: 'Jual ke Teh Imas atau bakar di rumah.',
  grill: 'Bakar {fish}',
  kenyang: '+{n} Kenyang',
} as const;

/** Side jobs and their mini-games. */
export const jobs = {
  names: {
    sawah: 'Bantu tanam padi',
    gas: 'Angkut tabung gas',
    les: 'Ngajar les anak',
  } satisfies Record<SideJobId, string>,
  about: {
    sawah: 'Mang Ujang butuh tangan buat tanam bibit padi. Tanam pas irama.',
    gas: 'Pak RT minta bantu angkat tabung gas ke mobil bak. Angkat pas di zona hijau.',
    les: 'Fikri mengajar anak-anak berhitung di pos ronda. Bantu jawab soalnya.',
  } satisfies Record<SideJobId, string>,
  wage: 'Upah sampai {amount} · Energi −{energi} · {minutes} menit',
  start: 'Mulai kerja',
  cancel: 'Nanti saja',
  done: 'Selesai',
  score: 'Hasil kerja {pct}%',
  pay: 'Upah {amount}',
  rhythm: {
    hint: 'Ketuk saat lingkaran pas menutup bibit.',
    tap: 'Tanam',
    perfect: 'Pas!',
    good: 'Lumayan',
    miss: 'Meleset',
  },
  timing: {
    hint: 'Ketuk "Angkat" saat penanda di zona hijau.',
    lift: 'Angkat!',
    tube: 'Tabung {n} dari {total}',
  },
  quiz: {
    hint: 'Pilih jawaban yang benar sebelum waktunya habis.',
    question: 'Soal {n} dari {total}',
    correct: 'Betul!',
    wrong: 'Kurang tepat',
  },
} as const;

/** The Hadiah app: the daily check-in calendar. */
export const hadiah = {
  title: 'Hadiah Harian',
  intro:
    'Buka setiap hari untuk hadiah. Setiap hari ke-4 lebih besar, hari ke-30 dapat sarung kotak.',
  day: 'Hari {n}',
  streak: 'Berturut-turut: {n} hari',
  claim: 'Ambil hadiah hari ini',
  claimed: 'Hadiah hari ini sudah diambil. Datang lagi besok!',
  missed: 'Kalau terlewat sehari, hitungan mulai lagi dari hari 1.',
  wear: 'Pakai {item}',
  takeOff: 'Lepas {item}',
  cosmetics: {
    sarungKotak: 'Sarung kotak',
  } satisfies Record<CosmeticId, string>,
} as const;

/** The Adu Laris app: a one-minute sales sprint against three rival warungs. */
export const aduLaris = {
  title: 'Adu Laris',
  intro: 'Satu menit melayani pembeli secepatnya. Skor = pembeli × rata-rata bintang.',
  rivals: {
    buTati: 'Warung Bu Tati',
    mangDadang: 'Toko Mang Dadang',
    tehRina: 'Kios Teh Rina',
  } satisfies Record<RivalId, string>,
  you: 'Warung Pak Darmo',
  start: 'Mulai sprint',
  doneToday: 'Sudah main hari ini. Besok lagi, ya.',
  time: '{s} detik',
  served: 'Dilayani {n}',
  wants: 'Mau:',
  tapHint: 'Ketuk barang yang diminta.',
  waiting: 'Menunggu pembeli…',
  score: 'Skor {score}',
  rank: 'Juara {rank}',
  prize: 'Hadiah {amount}',
  weekBest: 'Terbaik minggu ini: {score}',
  titles: 'Gelar Juara Mingguan: {n}×',
  titleWon: 'Juara Adu Laris minggu ini!',
  finish: 'Kirim hasil',
} as const;

/** Sim messages about events, fishing, side jobs and rewards (merged into `toast`). */
export const eventToasts = {
  event: {
    start: {
      jumatan: 'Waktunya Jumatan. Bapak-bapak ke masjid.',
      pengajian: 'Pengajian malam Jumat di masjid sudah mulai.',
      kerjaBakti: 'Kerja bakti Minggu pagi di lapangan!',
      tujuhbelasan: 'Dirgahayu RI! Lomba 17-an di lapangan.',
      sahur: 'Sahur! Ada yang cari mi dan telur.',
      puasa: 'Bulan puasa: siang hari warung sepi.',
      ngabuburit: 'Ngabuburit! Pembeli takjil mulai ramai.',
      lebaran: 'Selamat Idulfitri! Mohon maaf lahir dan batin.',
      matiListrik: 'Listrik mati! Kulkas dan QRIS tidak jalan, lilin dicari orang.',
      hargaNaik: 'Harga {category} di agen naik {pct}%.',
      rombongan: 'Ada rombongan datang! Belanjanya banyak.',
    },
    end: {
      matiListrik: 'Listrik sudah nyala lagi.',
    },
    maling: 'Ada maling! Barang senilai {amount} hilang dari rak.',
    malingCaught: 'Maling kabur ketahuan CCTV. Warga jadi tenang.',
  },
  flood: {
    warning: 'Hujan deras, jalan mulai banjir! Angkat barang di rak bawah.',
    none: 'Tidak ada banjir.',
    already: 'Barangnya sudah diangkat.',
    far: 'Harus di warung untuk mengangkat barang.',
    tired: 'Pak Darmo terlalu capek untuk mengangkat barang.',
    lifted: 'Barang di rak bawah sudah diangkat ke bale-bale.',
    safe: 'Banjir lewat, barang aman. Alhamdulillah.',
    passed: 'Air banjir sudah surut.',
    lost: 'Banjir merendam barang di rak bawah. Rugi {amount}.',
  },
  join: {
    busy: 'Selesaikan dulu yang sedang dikerjakan.',
    none: 'Tidak ada acara di sini sekarang.',
    far: 'Dekati tempat acaranya dulu.',
    tired: 'Pak Darmo terlalu capek untuk ikut.',
    start: 'Pak Darmo ikut {event}. Warga senang melihatnya.',
    done: 'Acara selesai. Ayo kembali ke warung.',
  },
  job: {
    busy: 'Selesaikan dulu yang sedang dikerjakan.',
    doneToday: 'Kerjaan ini sudah dikerjakan hari ini.',
    closed: 'Bukan waktunya kerjaan ini, Pak.',
    far: 'Datangi tempat kerjanya dulu.',
    tired: 'Pak Darmo terlalu capek untuk kerja sampingan.',
    paid: '{name} membayar upah {amount}. Nuhun!',
    done: 'Kerjaan beres. Capek tapi senang.',
  },
  fishing: {
    far: 'Mancingnya di ujung dermaga kolam.',
    dark: 'Sudah gelap, besok pagi saja mancingnya.',
    tired: 'Terlalu capek buat mancing.',
    lost: 'Yah, {fish} lepas…',
    caught: 'Dapat {fish}!',
    none: 'Tidak ada ikan yang dibawa.',
    ate: '{fish} bakar, enak!',
    sellFar: 'Jual ikannya ke Teh Imas di warung nasi.',
    sold: 'Teh Imas membeli ikannya {amount}.',
  },
  reward: {
    already: 'Hadiah hari ini sudah diambil.',
    claimed: 'Hadiah hari ke-{day}: {amount}!',
    sarung: 'Dapat sarung kotak! Langsung dipakai.',
  },
  aduLaris: {
    done: 'Adu Laris sudah dimainkan hari ini.',
    result: 'Adu Laris: juara {rank}! Hadiah {amount}.',
  },
} as const;
