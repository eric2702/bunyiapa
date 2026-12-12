import type { DeviceCategory, Language, SafetyLevel, SignalQuality } from '../types/diagnosis';

export const DEVICE_CATEGORIES: Array<{
  id: DeviceCategory;
  label: Record<Language, string>;
}> = [
  { id: 'motorbike', label: { id: 'Motor', en: 'Motorbike' } },
  { id: 'ac', label: { id: 'AC', en: 'AC' } },
  { id: 'fridge', label: { id: 'Kulkas', en: 'Fridge' } },
  { id: 'washing_machine', label: { id: 'Mesin Cuci', en: 'Washer' } },
  { id: 'electrical', label: { id: 'Listrik', en: 'Outlet' } },
  { id: 'other', label: { id: 'Lainnya', en: 'Other' } },
];

export const UI_COPY = {
  id: {
    nav: {
      analyze: 'Cek Bunyi',
      history: 'Riwayat',
      guide: 'Cara Kerja',
      newScan: 'Scan Baru',
    },
    hero: {
      title: 'Mesin kamu rusak?',
      subtitle: 'Rekam bunyinya 5 detik. Cek masalah & biaya wajarnya.',
    },
    capture: {
      tapToListen: 'Dengarkan',
      tapToStop: 'Stop',
      listening: 'Mendengarkan...',
      uploadAudio: 'Unggah audio',
      addPhoto: 'Tambah foto',
      photoReady: 'Foto siap',
      addNote: 'Catatan',
      notePlaceholder: 'Contoh: bunyi saat gas awal atau kulkas tidak dingin...',
      diagnoseBtn: 'Analisa Sekarang',
      analyzingBtn: 'Menganalisa...',
      changeAudio: 'Ganti',
      trySample: 'Atau coba contoh bunyi:',
      micDenied: 'Mikrofon tidak aktif. Unggah audio atau pilih contoh bunyi di bawah.',
      validationMissingAudio: 'Rekam suara, unggah file, atau pilih contoh bunyi dulu.',
      validationTooShort: 'Rekaman minimal 1 detik agar bunyi terbaca.',
    },
    stage: {
      playAudio: 'Putar',
      pauseAudio: 'Jeda',
      analyzingTitle: 'Mendengarkan pola bunyi...',
      analyzingDesc: 'Mengecek risiko keamanan dan estimasi biaya perbaikan.',
      analyzingSteps: [
        'Membaca gelombang & frekuensi audio',
        'Mencocokkan pola bunyi mesin',
        'Menilai keamanan & estimasi biaya wajar (Rp)',
      ],
    },
    report: {
      tabs: {
        causes: 'Penyebab',
        pricing: 'Anti-Getok Harga',
        refine: 'Tanya Lanjut',
      },
      immediateAction: 'Lakukan sekarang',
      fairCostLabel: 'Biaya wajar',
      topSuspectLabel: 'Dugaan utama',
      acousticCues: 'Yang terdengar',
      diyCheckLabel: 'Cek mandiri',
      costDisclaimer: 'Kisaran referensi bengkel / teknisi di Indonesia.',
      antiScamHeading: 'Tanyakan ke teknisi',
      scriptHeading: 'Pesan untuk bengkel',
      copyScript: 'Salin Pesan',
      copied: 'Tersalin',
      downloadReport: 'Unduh (.txt)',
      scanAnother: 'Cek Bunyi Lain',
      refineHeading: 'Bantu pertajam hasil',
      refinePlaceholder: 'Jawab singkat di sini...',
      refineSubmit: 'Perbarui',
      refining: 'Memperbarui...',
      updatedCause: 'Dugaan terbaru',
      nextStepLabel: 'Langkah berikut',
    },
    history: {
      heading: 'Riwayat Cek',
      subheading: 'Tersimpan lokal di perangkatmu.',
      emptyTitle: 'Belum ada riwayat',
      emptyDesc: 'Hasil analisa bunyi akan tersimpan di sini.',
      openScan: 'Buka',
      deleteScan: 'Hapus',
      startFirst: 'Cek Bunyi Pertama',
    },
    guide: {
      aboutLabel: 'Tentang BunyiApa',
      aboutTitle: 'Mekanik suara untuk mesin sehari-hari.',
      aboutBody:
        'Banyak orang bingung saat motor berdecit, kulkas bunyi klik, AC bergetar, atau stop kontak mendesis — takut bahaya, sekaligus takut digetok harga di bengkel. BunyiApa mendengarkan audio asli (bukan sekadar teks) untuk memberi diagnosa awal yang jujur sebelum kamu panggil teknisi.',
      heading: 'Cara Menggunakan',
      subheading: 'Cukup 3 langkah sederhana sebelum ke bengkel.',
      steps: [
        {
          num: '01',
          title: 'Pilih Mesin & Rekam',
          body: 'Pilih jenis perangkat (motor, AC, kulkas, mesin cuci, atau stop kontak), lalu tekan tombol Dengarkan selama 5–10 detik.',
        },
        {
          num: '02',
          title: 'Analisa Suara Asli',
          body: 'Audio asli (+ foto atau catatan opsional) dianalisa langsung oleh Gemini untuk mengenali pola decit, klik relay, getaran, atau percikan listrik.',
        },
        {
          num: '03',
          title: 'Dapatkan Hasil & Skrip',
          body: 'Lihat status keamanan, 3 dugaan penyebab teratas, kisaran biaya wajar (Rp), serta checklist dan pesan siap kirim ke bengkel.',
        },
      ],
      benefitsTitle: 'Yang Kamu Dapatkan',
      benefits: [
        {
          title: 'Peringatan Bahaya Cepat',
          desc: 'Tahu kapan harus langsung cabut listrik atau berhenti berkendara.',
        },
        {
          title: 'Dugaan Jujur, Bukan Tebakan',
          desc: '3 penyebab paling mungkin lengkap dengan tingkat keyakinan dan cek mandiri aman.',
        },
        {
          title: 'Patokan Harga Wajar (Rp)',
          desc: 'Kisaran biaya komponen & jasa teknisi lokal di Indonesia.',
        },
        {
          title: 'Checklist Anti-Getok Harga',
          desc: 'Pertanyaan penting dan skrip WhatsApp agar tidak mudah ditawarkan ganti part yang masih bagus.',
        },
      ],
      tipsTitle: 'Tips Agar Hasil Akurat',
      tips: [
        'Dekatkan mikrofon 15–30 cm dari sumber bunyi, tetap jaga jarak aman dari kipas atau percikan listrik.',
        'Rekam minimal 5 detik agar bunyi berulang (seperti klik kulkas atau getaran AC) tertangkap utuh.',
        'Jika bunyi hanya muncul di kondisi tertentu, tulis 1 kalimat singkat di tombol Catatan.',
      ],
      videoTitle: 'Video Tutorial & Demo',
      videoSubtitle: 'Tonton alur lengkap BunyiApa dalam 1 menit.',
      videoDownload: 'Unduh video (.mp4)',
      startBtn: 'Mulai Cek Bunyi',
    },
    safetyLabels: {
      SAFE: 'Aman Dipantau',
      CAUTION: 'Periksa Segera',
      DANGER: 'Bahaya — Hentikan / Cabut',
    } as Record<SafetyLevel, string>,
    signalLabels: {
      clear: 'Jernih',
      quiet: 'Pelan',
      clipped: 'Keras',
    } as Record<SignalQuality, string>,
    likelihoodLabels: {
      High: 'Tinggi',
      Medium: 'Sedang',
      Low: 'Rendah',
    },
  },
  en: {
    nav: {
      analyze: 'Scan',
      history: 'History',
      guide: 'How It Works',
      newScan: 'New Scan',
    },
    hero: {
      title: 'Machine acting up?',
      subtitle: 'Record the noise for 5 seconds. Know the fault and fair price.',
    },
    capture: {
      tapToListen: 'Listen',
      tapToStop: 'Stop',
      listening: 'Listening...',
      uploadAudio: 'Upload audio',
      addPhoto: 'Add photo',
      photoReady: 'Photo added',
      addNote: 'Add note',
      notePlaceholder: 'Example: squeals on takeoff, or fridge not cooling...',
      diagnoseBtn: 'Analyze Sound',
      analyzingBtn: 'Analyzing...',
      changeAudio: 'Change',
      trySample: 'Or try a real sample:',
      micDenied: 'Microphone unavailable. Upload an audio clip or pick a sample below.',
      validationMissingAudio: 'Record audio, upload a clip, or tap a sample first.',
      validationTooShort: 'Clip must be at least 1 second long.',
    },
    stage: {
      playAudio: 'Play',
      pauseAudio: 'Pause',
      analyzingTitle: 'Listening to acoustic signature...',
      analyzingDesc: 'Checking safety risk and fair local repair pricing.',
      analyzingSteps: [
        'Reading audio waveform & frequencies',
        'Matching mechanical & electrical sound patterns',
        'Assessing safety risk & fair local pricing (IDR)',
      ],
    },
    report: {
      tabs: {
        causes: 'Causes',
        pricing: 'Fair Price & Tips',
        refine: 'Follow-Up',
      },
      immediateAction: 'Do this now',
      fairCostLabel: 'Fair cost',
      topSuspectLabel: 'Top suspect',
      acousticCues: 'What was heard',
      diyCheckLabel: 'Safe check',
      costDisclaimer: 'Reference range for repair shops in Indonesia.',
      antiScamHeading: 'Ask the technician',
      scriptHeading: 'Message for the shop',
      copyScript: 'Copy Script',
      copied: 'Copied',
      downloadReport: 'Save (.txt)',
      scanAnother: 'Scan Another',
      refineHeading: 'Sharpen diagnosis',
      refinePlaceholder: 'Reply briefly here...',
      refineSubmit: 'Update',
      refining: 'Updating...',
      updatedCause: 'Updated suspect',
      nextStepLabel: 'Next step',
    },
    history: {
      heading: 'Saved Scans',
      subheading: 'Stored locally on your device.',
      emptyTitle: 'No scans yet',
      emptyDesc: 'Your completed sound diagnoses will appear here.',
      openScan: 'Open',
      deleteScan: 'Delete',
      startFirst: 'Start First Scan',
    },
    guide: {
      aboutLabel: 'About BunyiApa',
      aboutTitle: 'An everyday sound mechanic in your pocket.',
      aboutBody:
        'When a motorbike squeals, a fridge clicks repeatedly, an AC rattles, or a wall outlet buzzes, most people have no idea if it is dangerous—or if a repair shop is overcharging them. BunyiApa listens directly to the raw audio to give you honest, safety-first guidance before you pay.',
      heading: 'How to Use',
      subheading: 'Three simple steps before visiting the shop.',
      steps: [
        {
          num: '01',
          title: 'Pick & Record',
          body: 'Choose the machine (motorbike, AC, fridge, washer, or outlet) and tap Listen for 5–10 seconds.',
        },
        {
          num: '02',
          title: 'Raw Audio Analysis',
          body: 'The actual audio (+ optional photo or note) is analyzed natively by Gemini to recognize squeals, clicks, rattles, or electrical arcing.',
        },
        {
          num: '03',
          title: 'Safety & Fair Pricing',
          body: 'Get an immediate safety verdict, top 3 probable causes, fair local IDR repair ranges, and an anti-overcharge shop script.',
        },
      ],
      benefitsTitle: 'What You Get',
      benefits: [
        {
          title: 'Safety First',
          desc: 'Know immediately whether to unplug/stop riding or monitor safely.',
        },
        {
          title: 'Honest Ranked Causes',
          desc: 'Top 3 suspects with clear confidence levels and safe DIY checks.',
        },
        {
          title: 'Fair Local Cost (IDR)',
          desc: 'Realistic parts and labor range for repair shops in Indonesia.',
        },
        {
          title: 'Anti-Overcharge Checklist',
          desc: 'Smart questions and a ready-to-send script to avoid unnecessary part swaps.',
        },
      ],
      tipsTitle: 'Tips for Best Results',
      tips: [
        'Hold your mic 15–30 cm from the sound while staying safely away from moving parts or sparks.',
        'Record at least 5 seconds so repeating noises (like a fridge relay click or fan rattle) are captured clearly.',
        'Tap Add note if the noise only happens in a specific moment (such as braking or startup).',
      ],
      videoTitle: '1-Minute Tutorial & Demo',
      videoSubtitle: 'Watch the complete end-to-end walkthrough inside the app.',
      videoDownload: 'Download video (.mp4)',
      startBtn: 'Start Scanning',
    },
    safetyLabels: {
      SAFE: 'Safe to Monitor',
      CAUTION: 'Inspect Soon',
      DANGER: 'Danger — Stop / Unplug',
    } as Record<SafetyLevel, string>,
    signalLabels: {
      clear: 'Clear',
      quiet: 'Quiet',
      clipped: 'Loud',
    } as Record<SignalQuality, string>,
    likelihoodLabels: {
      High: 'High',
      Medium: 'Medium',
      Low: 'Low',
    },
  },
} as const;

export const SAMPLE_SHORT_LABELS: Record<string, Record<Language, string>> = {
  'fridge-relay': { id: 'Kulkas Klik', en: 'Fridge Click' },
  'outlet-arc': { id: 'Listrik Desis', en: 'Outlet Buzz' },
  'scooter-cvt': { id: 'Motor Decit', en: 'Scooter Squeal' },
  'ac-rattle': { id: 'AC Getar', en: 'AC Rattle' },
};

export function getDeviceLabel(category: DeviceCategory, lang: Language): string {
  const match = DEVICE_CATEGORIES.find((d) => d.id === category);
  if (match) return match.label[lang];
  if (category === 'fan_appliance') return lang === 'id' ? 'Kipas / Pompa' : 'Fan / Pump';
  if (category === 'car') return lang === 'id' ? 'Mobil' : 'Car';
  return lang === 'id' ? 'Lainnya' : 'Other';
}
