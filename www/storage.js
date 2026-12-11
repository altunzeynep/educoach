const EduStorage = {
  KEY: 'educoach_production_v1',
  getEmpty() {
    return {
      students: [],
      tasks: [],
      exams: [],
      notes: [],
      messages: [],
      announcements: [],
      questions: [],
      questionThreads: {},
      tutoringListings: [],
      payoutRequests: []
    };
  },
  load() {
    try {
      // Eski demo anahtarlarini temizle
      ['educoach_db_v1', 'educoach_demo_v1', 'educoach_v1'].forEach(k => localStorage.removeItem(k));
      const raw = localStorage.getItem(this.KEY);
      if (!raw) return this.getEmpty();
      return Object.assign(this.getEmpty(), JSON.parse(raw));
    } catch (e) {
      return this.getEmpty();
    }
  },
  save(data) {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(data));
    } catch (e) {}
  }
};
