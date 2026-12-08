const STORAGE_KEY = 'educoach_app_data_v2';

const defaultData = {
  streak: 7,
  pomodoroSessions: 3,
  tasks: [
    { id: 1, title: 'Türkçe paragraf testi', detail: '40 soru • 50 dakika', tag: 'Türkçe', done: true, assignedBy: 'Öğrenci' },
    { id: 2, title: 'Üslü ifadeler konu tekrarı', detail: 'Video + 20 soru', tag: 'Matematik', done: true, assignedBy: 'Koç Emre' },
    { id: 3, title: 'DNA ve genetik kod', detail: '30 soru • 40 dakika', tag: 'Fen', done: false, assignedBy: 'Koç Emre' },
    { id: 4, title: 'İngilizce Unit 2 kelime', detail: '15 dakika tekrar', tag: 'İngilizce', done: false, assignedBy: 'Öğrenci' }
  ],
  exams: [
    { id: 1, name: 'LGS Prova 5', date: '10 Tem', total: 35.5, score: 342 },
    { id: 2, name: 'Kurum Geneli 6', date: '18 Tem', total: 38.0, score: 356 },
    { id: 3, name: 'LGS Prova 7', date: '26 Tem', total: 40.25, score: 371 },
    { id: 4, name: 'LGS Prova 8', date: '4 Ağu', total: 43.5, score: 392 }
  ],
  tutoringListings: [
    {
      id: 101,
      teacher: 'Zeynep Altun',
      subject: 'Matematik & Geometri',
      level: 'İlkokul & Ortaokul (LGS)',
      mode: 'Online / İstanbul Yüz Yüze',
      price: '₺650 / saat',
      bio: 'Yeni nesil soru çözümü, temel kavram oturtma ve haftalık ödev takibi.'
    },
    {
      id: 102,
      teacher: 'Mert Kaya',
      subject: 'Fen Bilimleri',
      level: '8. Sınıf LGS',
      mode: 'Online',
      price: '₺600 / saat',
      bio: 'Deney temelli konu anlatımı ve LGS çıkmış soru analizi.'
    },
    {
      id: 103,
      teacher: 'Selin Arslan',
      subject: 'Türkçe & Paragraf',
      level: '7-8. Sınıf',
      mode: 'İstanbul Yüz Yüze',
      price: '₺550 / saat',
      bio: 'Hızlı okuma, sözel mantık ve paragraf taktikleri.'
    }
  ],
  applications: [
    { id: 501, listingId: 101, studentName: 'Elif Yılmaz', subject: 'Matematik & Geometri', teacher: 'Zeynep Altun', note: 'Haftada 2 gün LGS yeni nesil soru çözümü istiyorum.', status: 'Beklemede', date: 'Bugün' }
  ]
};

function loadAppData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveAppData(defaultData);
      return JSON.parse(JSON.stringify(defaultData));
    }
    return JSON.parse(raw);
  } catch (e) {
    return JSON.parse(JSON.stringify(defaultData));
  }
}

function saveAppData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function resetAppData() {
  localStorage.removeItem(STORAGE_KEY);
  return loadAppData();
}