const SUPABASE_URL = 'https://uwxuhduvzrkiiainodut.supabase.co';
const SUPABASE_KEY = 'sb_publishable_d27mAkdiIu5VvSV2BEVFHg_bJTOGT0X';

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const STORAGE_KEY = 'educoach_app_data_v3';

const defaultData = {
  tasks: [],
  exams: [],
  studyMinutes: 0,
  studySessions: [],
  tutoringListings: [],
  tutoringRequests: [],
  approvedStudents: [],
  linkedStudents: [],
  activeStudentId: null,
  activeStudentName: null,
  messages: [],
  coachNotes: []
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
    const data = { ...defaultData };
    const uid = this.currentUser?.id;
    const role = this.currentProfile?.role || this.currentUser?.user_metadata?.role || 'student';

    // 1. Kullanıcının başvurularını ve eğitmense gelen talepleri çek
    let myAppliedListingIds = [];
    if (uid) {
      const { data: myReqs } = await supabaseClient
        .from('tutoring_requests')
        .select('listing_id')
        .eq('student_id', uid);
      if (myReqs) myAppliedListingIds = myReqs.map(r => r.listing_id);

      const { data: incomingReqs } = await supabaseClient
        .from('tutoring_requests')
        .select('*')
        .eq('teacher_id', uid)
        .order('created_at', { ascending: false });

      if (incomingReqs) {
        data.tutoringRequests = incomingReqs;
        // Onaylanan öğrencileri benzersiz şekilde listele (Öğretmen / Koç paneli için)
        const studentMap = new Map();
        incomingReqs
          .filter(r => r.status === 'Onaylandı')
          .forEach(r => {
            if (!studentMap.has(r.student_id)) {
              studentMap.set(r.student_id, {
                id: r.student_id,
                name: r.student_name || 'Öğrenci',
                status: 'Aktif Öğrenci'
              });
            }
          });
        data.approvedStudents = Array.from(studentMap.values());
      }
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

    // 3. Hedef öğrenci ID'sini belirle (Öğrenciyse kendisi, veliyse bağlı öğrencisi)
    let targetStudentId = uid;

    if (uid && role === 'parent') {
      const { data: links } = await supabaseClient
        .from('parent_student_links')
        .select('*')
        .eq('parent_id', uid)
        .order('created_at', { ascending: true });

      if (links && links.length > 0) {
        data.linkedStudents = links.map(l => ({
          linkId: l.id,
          id: l.student_id,
          name: l.student_name || 'Öğrenci'
        }));

        const savedActive = this.load().activeStudentId;
        const found = data.linkedStudents.find(s => s.id === savedActive) || data.linkedStudents[0];
        data.activeStudentId = found.id;
        data.activeStudentName = found.name;
        targetStudentId = found.id;
      } else {
        targetStudentId = null;
      }
    }

    // 4. Hedef öğrencinin görevlerini, denemelerini, Pomodoro sürelerini ve koç notlarını çek
    if (targetStudentId) {
      const [tasksRes, examsRes, sessionsRes, notesRes] = await Promise.all([
        supabaseClient
          .from('tasks')
          .select('*')
          .eq('student_id', targetStudentId)
          .order('created_at', { ascending: false }),
        supabaseClient
          .from('exam_results')
          .select('*')
          .eq('student_id', targetStudentId)
          .order('created_at', { ascending: false }),
        supabaseClient
          .from('study_sessions')
          .select('*')
          .eq('student_id', targetStudentId)
          .order('created_at', { ascending: false }),
        supabaseClient
          .from('coach_notes')
          .select('*')
          .eq('student_id', targetStudentId)
          .order('created_at', { ascending: false })
      ]);

      if (!tasksRes.error && tasksRes.data) {
        data.tasks = tasksRes.data.map(t => ({
          id: t.id,
          title: t.title,
          detail: t.due_date ? `Son tarih: ${t.due_date}` : 'Günlük hedef',
          tag: t.subject || 'Genel',
          done: t.is_completed,
          day: 'today'
        }));
      }

      if (!examsRes.error && examsRes.data) {
        data.exams = examsRes.data.map(e => ({
          id: e.id,
          name: e.exam_name,
          date: e.exam_date || new Date(e.created_at).toLocaleDateString('tr-TR'),
          tr: Number(e.tr || 0),
          mat: Number(e.mat || 0),
          fen: Number(e.fen || 0),
          total: Number(e.total || 0),
          score: Number(e.score || 0),
          diff: e.diff || '+0,00',
          tone: String(e.diff || '').startsWith('-') ? 'red' : 'green'
        }));
      }

      if (!sessionsRes.error && sessionsRes.data) {
        data.studySessions = sessionsRes.data;
        data.studyMinutes = sessionsRes.data.reduce((sum, s) => sum + Number(s.minutes || 0), 0);
      }

      if (!notesRes.error && notesRes.data) {
        data.coachNotes = notesRes.data.map(n => ({
          id: n.id,
          author: n.author_name,
          date: new Date(n.created_at).toLocaleDateString('tr-TR'),
          text: n.note_text
        }));
      }
    }

    // 5. Canlı mesajları çek
    if (uid) {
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