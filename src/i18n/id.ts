/**
 * Bahasa Indonesia dictionary. Every player-facing string lives here so that
 * other languages can be added as files that satisfy the same `Dict` shape.
 */
export const id = {
  hud: {
    day: 'Hari ke-{day}',
    date: '{weekday}, {dayOfMonth} {month}',
    clockLabel: 'Jam',
    weatherLabel: 'Cuaca: {weather}',
  },
  calendar: {
    weekday: {
      senin: 'Senin',
      selasa: 'Selasa',
      rabu: 'Rabu',
      kamis: 'Kamis',
      jumat: 'Jumat',
      sabtu: 'Sabtu',
      minggu: 'Minggu',
    },
    month: {
      januari: 'Januari',
      februari: 'Februari',
      maret: 'Maret',
      april: 'April',
      mei: 'Mei',
      juni: 'Juni',
      juli: 'Juli',
      agustus: 'Agustus',
      september: 'September',
      oktober: 'Oktober',
      november: 'November',
      desember: 'Desember',
    },
  },
  weather: {
    cerah: 'Cerah',
    berawan: 'Berawan',
    hujan: 'Hujan',
    hujanDeras: 'Hujan deras',
  },
  action: {
    bed: 'Tidur',
  },
  controls: {
    joystick: 'Joystick untuk berjalan',
    interactHint: 'Tekan E',
  },
  dev: {
    fps: 'FPS',
    frame: 'Frame',
    calls: 'Draw call',
    triangles: 'Segitiga',
    geometries: 'Geometri',
    position: 'Posisi',
  },
  toast: {
    sleepTooEarly: 'Belum ngantuk, Pak. Tidurnya nanti malam saja, ya.',
    dozedOff: 'Pak Darmo ketiduran di luar… Besok jangan begadang, ya.',
  },
} as const;
