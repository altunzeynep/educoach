const SUPABASE_URL = 'https://uwxuhduvzrkiiainodut.supabase.co';
const SUPABASE_KEY = 'sb_publishable_d27mAkdiIu5VvSV2BEVFHg_bJTOGT0X';

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const STORAGE_KEY = 'educoach_app_data_v2';

const defaultData = {
  tasks: [],
  exams: [
    { id: 1, name: 'LGS Prova 8', date: '4 Ağu 2026', tr: 17.75, mat: 8.25, fen: 12.50, total: 42.50, score: 386, diff: '+3,25', tone: 'green' },
    { id: 2, name: 'Kurum Geneli 7', date: '28 Tem 2026', tr: 16.50, mat: 7.00, fen: 11.75, total: 39.25, score: 362, diff: '+1,75', tone: 'green' }
  ],
  tutoringListings: [],
  tutoringRequests: [],
  messages: [],
  coachNotes: [
    { id: 1, date: '6 Ağustos 2026', text: 'Bu hafta matematik çalışmalarında daha istikrarlı. Problem sorularında süre yönetimine ağırlık verilmeli.' }
  ]
};

const DB = {
  currentUser: null,
  currentProfile: null,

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

  async fetchCloudData() {
    const data = this.load();
    const uid = this.currentUser?.id;

    // 1. Kullanıcının kendi yaptığı başvuruları çek (applied durumu için)
    let myAppliedListingIds = [];
    if (uid) {
      const { data: myReqs } = await supabaseClient
        .from('tutoring_requests')
        .select('listing_id')
        .eq('student_id', uid);
      if (myReqs) myAppliedListingIds = myReqs.map(r => r.listing_id);

      // Eğitmense bana gelen başvuruları çek
      const { data: incomingReqs } = await supabaseClient
        .from('tutoring_requests')
        .select('*')
        .eq('teacher_id', uid)
        .order('created_at', { ascending: false });
      if (incomingReqs) data.tutoringRequests = incomingReqs;
    }

    // 2. Özel ders ilanlarını buluttan çek
    const { data: listings, error: listErr } = await supabaseClient
      .from('tutoring_listings')
      .select('*')
      .order('created_at', { ascending: false });

    if (!listErr && listings) {
      data.tutoringListings = listings.map(item => ({
        id: item.id,
        teacherId: item.teacher_id,
        teacher: item.teacher_name,
        role: 'Eğitmen',
        subject: item.subject,
        level: item.grade_level,
        mode: item.location_type,
        price: `₺${item.hourly_rate} / saat`,
        bio: item.description || '',
        applied: myAppliedListingIds.includes(item.id)
      }));
    }

    // 3. Görevleri buluttan çek
    if (uid) {
      const { data: tasks, error: taskErr } = await supabaseClient
        .from('tasks')
        .select('*')
        .eq('student_id', uid)
        .order('created_at', { ascending: false });

      if (!taskErr && tasks) {
        data.tasks = tasks.map(t => ({
          id: t.id,
          title: t.title,
          detail: t.due_date ? `Son tarih: ${t.due_date}` : 'Günlük hedef',
          tag: t.subject || 'Genel',
          done: t.is_completed,
          day: 'today'
        }));
      }

      // 4. Canlı mesajları çek (gönderen veya alıcı ben isem)
      const { data: msgs, error: msgErr } = await supabaseClient
        .from('messages')
        .select('*')
        .or(`sender_id.eq.${uid},receiver_id.eq.${uid}`)
        .order('created_at', { ascending: true });

      if (!msgErr && msgs) {
        data.messages = msgs;
      }
    }

    this.save(data);
    return data;
  }
};