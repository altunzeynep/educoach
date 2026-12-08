const STORAGE_KEY = 'educoach_app_data_v1';

const defaultData = {
  tasks: [
    { id: 1, title: 'Türkçe paragraf testi', detail: '40 soru • 50 dakika', tag: 'Türkçe', done: true, day: 'today' },
    { id: 2, title: 'Üslü ifadeler konu tekrarı', detail: 'Video + 20 soru', tag: 'Matematik', done: true, day: 'today' },
    { id: 3, title: 'DNA ve genetik kod', detail: '30 soru • 40 dakika', tag: 'Fen', done: false, day: 'today' },
    { id: 4, title: 'İngilizce Unit 2 kelime', detail: '15 dakika tekrar', tag: 'İngilizce', done: false, day: 'today' },
    { id: 5, title: 'Matematik denemesi', detail: 'Planlandı', tag: 'Matematik', done: false, day: 'tomorrow' }
  ],
  exams: [
    { id: 1, name: 'LGS Prova 8', date: '4 Ağu 2026', tr: 17.75, mat: 8.25, fen: 12.50, total: 42.50, score: 386, diff: '+3,25', tone: 'green' },
    { id: 2, name: 'Kurum Geneli 7', date: '28 Tem 2026', tr: 16.50, mat: 7.00, fen: 11.75, total: 39.25, score: 362, diff: '+1,75', tone: 'green' },
    { id: 3, name: 'LGS Prova 6', date: '21 Tem 2026', tr: 15.75, mat: 7.50, fen: 10.25, total: 37.50, score: 348, diff: '-0,50', tone: 'red' }
  ],
  tutoringListings: [
    {
      id: 101,
      teacher: 'Ayşe Yılmaz',
      role: 'Matematik Öğretmeni',
      subject: 'Matematik & Geometri',
      level: 'İlkokul & Ortaokul (LGS)',
      mode: 'Online / İstanbul Yüz Yüze',
      price: '₺650 / saat',
      bio: 'Yeni nesil soru çözümü, temel kavram oturtma ve haftalık ödev takibi.',
      applied: false
    },
    {
      id: 102,
      teacher: 'Merve Aydın',
      role: 'Eğitim Koçu',
      subject: 'LGS Sınav Koçluğu',
      level: '8. Sınıf',
      mode: 'Online',
      price: '₺550 / saat',
      bio: 'Haftalık ders programı, pomodoro takibi, deneme analizi ve veli geri bildirimi.',
      applied: true
    },
    {
      id: 103,
      teacher: 'Mehmet Demir',
      role: 'Fen Bilimleri Öğretmeni',
      subject: 'Fen Bilimleri',
      level: 'Ortaokul',
      mode: 'Online / Kadıköy - Fatih',
      price: '₺600 / saat',
      bio: 'Deney temelli konu anlatımı ve çıkmış soru analizleri.',
      applied: false
    }
  ],
  coachNotes: [
    { id: 1, date: '6 Ağustos 2026', text: 'Bu hafta matematik çalışmalarında daha istikrarlı. Problem sorularında süre yönetimine ağırlık verilmeli.' },
    { id: 2, date: '1 Ağustos 2026', text: 'Temmuz hedeflerinin %82’si tamamlandı. Ağustos ayında fen bilimleri için ek iki çalışma planlandı.' }
  ],
  messages: [
    { id: 1, sender: 'other', text: 'Merhaba Zeynep, kareköklü ifadelerle ilgili gönderdiğin soruyu inceledim.' },
    { id: 2, sender: 'me', text: 'Merhaba öğretmenim, özellikle son adımda takıldım.' },
    { id: 3, sender: 'other', text: 'Çözümü görsel olarak ekledim. Kök içlerini sadeleştirdikten sonra ortak çarpan parantezine almalısın.' }
  ]
};

const DB = {
  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        this.save(defaultData);
        return JSON.parse(JSON.stringify(defaultData));
      }
      return { ...defaultData, ...JSON.parse(raw) };
    } catch {
      return JSON.parse(JSON.stringify(defaultData));
    }
  },
  save(data) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.warn('Depolama yazılamadı:', e);
    }
  },
  reset() {
    const fresh = JSON.parse(JSON.stringify(defaultData));
    this.save(fresh);
    return fresh;
  }
};