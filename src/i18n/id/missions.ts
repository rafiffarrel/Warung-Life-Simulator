import type { MissionId, SideMissionId } from '../../content/missions';
import type { LocationId } from '../../content/village';

/** Residents' side-stories, daily tasks, the Misi app and the Peta app. */
export const missions = {
  title: {
    euis_arisan: 'Suguhan Arisan',
    euis_resep: 'Resep Rahasia Bu Euis',
    ujang_kopi: 'Kopi Buat ke Sawah',
    ujang_panen: 'Musim Panen',
    karta_radio: 'Radio Bah Karta',
    karta_ronda: 'Malam Ronda',
    nining_cucian: 'Cucian Menumpuk',
    nining_lapang: 'Hati yang Lapang',
    lilis_kelas: 'Hadiah buat Murid',
    lilis_lomba: 'Lomba Agustusan',
    asep_langganan: 'Langganan Ojek',
    asep_hujan: 'Ngojek Pas Hujan',
    harian_layani: 'Warung Ramai',
    harian_ramai: 'Laris Manis',
    harian_bintang: 'Pelayanan Prima',
    harian_ngobrol: 'Silaturahmi',
    harian_akrab: 'Akrab Sekampung',
    harian_hadiah: 'Berbagi Rezeki',
    harian_sapu: 'Warung Bersih',
    harian_untung: 'Untung Hari Ini',
    harian_mancing: 'Rezeki dari Kolam',
    harian_kerja: 'Kerja Sampingan',
  } satisfies Record<MissionId, string>,
  intro: {
    euis_arisan:
      'Bu Euis kebagian jadi tuan rumah arisan RT. Dia butuh gula dan teh buat suguhan ibu-ibu.',
    euis_resep:
      'Bu Euis mau mengajari resep bala-bala andalannya, asal Pak Darmo bantu bahan-bahannya.',
    ujang_kopi: 'Mang Ujang mau ngopi bareng petani lain di saung. Kopinya beli di warung saja.',
    ujang_panen: 'Panen tiba! Mang Ujang butuh banyak air minum buat yang bantu di sawah.',
    karta_radio:
      'Radio tua Bah Karta mati. Kalau dibantu baterai, katanya ada radio lama buat warung.',
    karta_ronda: 'Bah Karta jadi koordinator ronda malam. Bapak-bapak butuh kopi biar melek.',
    nining_cucian: 'Cucian Ceu Nining menumpuk. Dia butuh deterjen dan sabun, cepat-cepat.',
    nining_lapang:
      'Ceu Nining sedang banyak pikiran. Mungkin yang dia butuhkan cuma teman ngobrol.',
    lilis_kelas: 'Bu Lilis mau memberi hadiah kecil buat murid yang rajin.',
    lilis_lomba: 'SD mau mengadakan lomba Agustusan. Bu Lilis butuh air minum buat peserta.',
    asep_langganan:
      'Kang Asep menawarkan langganan ojek buat belanja warung, asal Pak Darmo sering ngobrol.',
    asep_hujan: 'Musim hujan, Kang Asep tetap ngojek. Kopi hangat bikin semangat.',
  } satisfies Record<SideMissionId, string>,
  rewards: {
    money: '{amount}',
    reputation: 'Reputasi +{n}',
    affinity: 'Keakraban {name} +{n}',
    unlockItem: 'Boleh jual {item}',
    upgradeDiscount: 'Diskon {pct}% {upgrade}',
    loyal: '{name} jadi langganan',
    perk: {
      ojekHalfFee: 'Ongkir ojek setengah harga',
    },
  },
} as const;

export const misi = {
  title: 'Misi',
  tabs: {
    utama: 'Utama',
    warga: 'Warga',
    harian: 'Harian',
    acara: 'Acara',
  },
  main: {
    level: 'Naikkan warung ke Level {level}',
    ukt: 'Kirim UKT semester {n} ({amount})',
    uktDue: 'Paling lambat hari ke-{day}',
    rent: 'Bayar sewa {amount} ke Haji Rohman',
    kiosk: 'Beli kios dari Haji Rohman',
    kioskHint: 'Terbuka di Level 10 · {price}',
    won: 'Raka sudah sarjana dan kios milik sendiri. Warung jalan terus!',
  },
  step: 'Langkah {n} dari {total}',
  reward: 'Hadiah',
  from: 'Dari {name}',
  where: '{name} sekarang di {place}.',
  whereIndoors: '{name} sedang di dalam rumah.',
  showOnMap: 'Tunjukkan di peta',
  tracking: 'Ditandai di peta',
  empty: 'Belum ada misi dari warga. Sering-sering ngobrol, ya.',
  dailyHint: 'Tugas harian berganti setiap pagi.',
  done: 'Selesai',
  finished: 'Misi selesai',
  deliver: 'Serahkan {qty} {item}',
  deliverHint: 'Dibayar harga pasaran.',
} as const;

export const peta = {
  title: 'Peta Kampung',
  you: 'Pak Darmo',
  target: 'Tujuan',
  noTarget: 'Pilih misi lalu ketuk "Tunjukkan di peta".',
  clear: 'Hapus tujuan',
  distance: '{m} meter dari sini',
  places: {
    masjid: 'Masjid',
    sd: 'SD',
    pesantren: 'Pesantren',
    sawahBarat: 'Sawah barat',
    sawahTimur: 'Sawah timur',
    lapangan: 'Lapangan',
    posRonda: 'Pos ronda',
    warungNasi: 'Warung nasi',
    pangkalan: 'Pangkalan ojek',
    kolam: 'Kolam',
    rumahRohman: 'Rumah Haji Rohman',
  } satisfies Record<LocationId, string>,
  home: 'Rumahnya',
  warung: 'Warung',
  rumahDarmo: 'Rumah',
} as const;
