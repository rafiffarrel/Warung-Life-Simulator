/** Title screen, pause menu, saves, settings, Kode Warung, the first-day guide and the error screen. */
export const title = {
  tagline: 'Jaga warung, rukun dengan tetangga, kuliahkan Raka.',
  continue: 'Lanjutkan',
  newGame: 'Main Baru',
  load: 'Muat',
  settings: 'Pengaturan',
  credits: 'Kredit',
  newGameTitle: 'Mulai permainan baru?',
  newGameBody:
    'Simpanan otomatis ({summary}) akan diganti permainan baru. Simpanan di slot 1–3 tetap aman.',
  start: 'Mulai',
  footer: 'Semua gambar, suara, dan musik di game ini dibuat dengan kode.',
};

export const pause = {
  button: 'Jeda',
  title: 'Jeda',
  resume: 'Lanjut main',
  save: 'Simpan permainan',
  settings: 'Pengaturan',
  toTitle: 'Ke menu utama',
  toTitleNote: 'Permainan disimpan otomatis sebelum keluar.',
};

export const saves = {
  loadTitle: 'Muat permainan',
  saveTitle: 'Simpan ke slot',
  auto: 'Otomatis',
  slot: 'Slot {n}',
  empty: 'Kosong',
  summary: 'Hari ke-{day} · {money}',
  level: 'Level {level}',
  savedAt: 'Disimpan {when}',
  loadButton: 'Muat',
  saveButton: 'Simpan',
  deleteButton: 'Hapus',
  saved: 'Tersimpan di slot {n}.',
  saveFailed: 'Gagal menyimpan. Coba salin Kode Warung sebagai cadangan.',
  overwriteTitle: 'Timpa slot {n}?',
  overwriteBody: 'Isi slot ini ({summary}) akan diganti dengan permainan sekarang.',
  deleteTitle: 'Hapus {slot}?',
  deleteBody: 'Simpanan ini ({summary}) akan hilang dan tidak bisa dikembalikan.',
  importCode: 'Masukkan Kode Warung',
  none: 'Belum ada simpanan. Ayo mulai main baru!',
  broken: 'Simpanan rusak',
};

export const settings = {
  title: 'Pengaturan',
  sound: 'Suara',
  master: 'Volume utama',
  music: 'Musik',
  sfx: 'Efek suara',
  display: 'Tampilan',
  textSpeed: 'Kecepatan teks',
  textSpeeds: {
    slow: 'Lambat',
    normal: 'Sedang',
    fast: 'Langsung',
  },
  graphics: 'Grafis',
  graphicsNote: 'Rendah mematikan bayangan dan mengurangi hujan supaya HP tetap adem.',
  qualities: {
    low: 'Rendah',
    medium: 'Sedang',
    high: 'Tinggi',
  },
  language: 'Bahasa',
  languageValue: 'Bahasa Indonesia',
  languageNote: 'Bahasa lain menyusul.',
  help: 'Bantuan',
  rescue: 'Pak Darmo nyangkut? Pindahkan',
  rescueNote: 'Pak Darmo dipindahkan ke rumahnya di belakang warung.',
  backup: 'Cadangan',
  exportCode: 'Salin Kode Warung',
  importCode: 'Masukkan Kode Warung',
  data: 'Data',
  reset: 'Hapus semua simpanan',
  resetTitle: 'Hapus semua simpanan?',
  resetBody:
    'Simpanan otomatis dan slot 1–3 akan dihapus, lalu kembali ke menu utama. Pengaturan tetap disimpan.',
  resetConfirm: 'Ya, hapus semua',
  credits: 'Kredit',
  volumeValue: '{value}%',
};

export const warungCode = {
  exportTitle: 'Kode Warung',
  exportBody:
    'Kode ini berisi seluruh permainan Bapak. Simpan di catatan atau kirim ke HP lain, lalu masukkan lewat "Masukkan Kode Warung".',
  making: 'Sedang membuat kode…',
  copy: 'Salin',
  copied: 'Kode Warung sudah disalin.',
  copyFailed: 'Tidak bisa menyalin otomatis. Pilih teksnya lalu salin manual.',
  download: 'Unduh .txt',
  fileName: 'kode-warung-hari-{day}.txt',
  importTitle: 'Masukkan Kode Warung',
  importBody: 'Tempel Kode Warung di bawah ini, lalu periksa dulu sebelum dimuat.',
  placeholder: 'WK1.…',
  pickFile: 'Pilih file .txt',
  check: 'Periksa kode',
  checking: 'Memeriksa…',
  valid: 'Kode benar: {summary}, level {level}.',
  replaceNote: 'Permainan yang sedang berjalan akan diganti.',
  useCode: 'Muat kode ini',
  errors: {
    format: 'Ini bukan Kode Warung. Kodenya selalu diawali "WK1.".',
    checksum: 'Kodenya tidak cocok. Mungkin ada huruf yang hilang atau berubah saat disalin.',
    corrupt: 'Kodenya rusak dan tidak bisa dibaca.',
    invalid: 'Isi kodenya tidak dikenali oleh versi game ini.',
  },
};

export const credits = {
  title: 'Kredit',
  body: 'Sebuah game santai tentang warung kecil di kampung, tetangga yang rukun, dan seorang bapak yang menabung untuk kuliah anaknya.',
  made: 'Semua bangunan, tokoh, ikon, efek suara, dan musik gamelan dibuat langsung dengan kode: tanpa gambar atau rekaman dari luar.',
  tech: 'Dibuat dengan React, Three.js, React Three Fiber, Zustand, dan Tailwind CSS.',
  thanks: 'Terima kasih sudah mampir ke warung!',
};

export const tutorial = {
  title: 'Hari pertama',
  progress: 'Langkah {n} dari {total}',
  progressShort: '{n}/{total}',
  fold: 'Lipat panduan',
  unfold: 'Buka panduan',
  steps: {
    order: {
      title: 'Pesan barang',
      body: 'Buka HP, pilih Belanja, lalu pesan barang. Pakai ojek supaya cepat sampai.',
    },
    unpack: {
      title: 'Rapikan ke rak',
      body: 'Tunggu ojek datang, lalu dekati kardus di depan warung dan bongkar isinya ke rak.',
    },
    open: {
      title: 'Buka warung',
      body: 'Jaga warung di meja, lalu tekan "Buka warung". Jam buka yang disarankan 06.00–21.00.',
    },
    serve: {
      title: 'Layani pembeli',
      body: 'Masukkan pesanan ke kresek dan beri kembalian yang pas. Sudah {current} dari {target} pembeli.',
    },
    close: {
      title: 'Tutup warung',
      body: 'Kalau sudah cukup, tekan "Tutup warung" di meja. Malam hari pembeli juga makin sepi.',
    },
    sleep: {
      title: 'Istirahat',
      body: 'Pulang dan tidur di kasur. Laporan hari ini akan muncul.',
    },
  },
  openShop: 'Buka Belanja',
  show: 'Tunjukkan',
  skip: 'Lewati panduan',
  skipTitle: 'Lewati panduan hari pertama?',
  skipBody: 'Panduan tidak akan muncul lagi di permainan ini.',
  skipConfirm: 'Lewati',
  places: {
    counter: 'Meja warung',
    boxes: 'Kardus kiriman',
    bed: 'Kasur Pak Darmo',
  },
};

export const errorScreen = {
  title: 'Waduh, ada yang error',
  body: 'Maaf, ada yang salah. Salin Kode Warung dulu supaya permainan Bapak aman, lalu muat ulang.',
  reload: 'Muat ulang',
};

export const systemToasts = {
  tutorial: {
    done: 'Hari pertama beres! Warung sekarang sepenuhnya di tangan Bapak.',
    skipped: 'Panduan dilewati. Semangat, Pak!',
    kurirLater: 'Kurir baru datang besok pagi. Sambil menunggu, buka warung dulu.',
  },
  rescue: {
    done: 'Pak Darmo sudah di rumah lagi.',
    busy: 'Selesaikan dulu yang sedang dikerjakan, Pak.',
  },
  save: {
    failed: 'Gagal menyimpan. Salin Kode Warung untuk cadangan.',
  },
};
