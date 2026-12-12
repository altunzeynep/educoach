// EduCoach: cloud data remains in memory; local preferences are account scoped.
const EduStorage = {
  getEmpty() {
    const keys = ['students','tasks','exams','notes','messages','announcements','questions','questionThreads','tutoringListings','tutoringRequests','payoutRequests','coachNotes','studySessions','approvedStudents','linkedStudents','pendingApprovalStudents','pendingParentLinks','parentLinks','myTeachers','teacherStudents','teacherClasses','classMembers','classAnnouncements','teacherParents','notebooks','notebookPages','tutors','assignments'];
    return Object.assign(Object.fromEntries(keys.map(k=>[k,[]])),{studyMinutes:0,activeStudentId:null,activeStudentName:null,user:null});
  },
  clearLegacy() { for (const k of ['educoach_db_v1','educoach_demo_v1','educoach_v1','educoach_production_v1']) localStorage.removeItem(k); },
  load() { this.clearLegacy(); return this.getEmpty(); },
  save() { /* Personal cloud records are never cached in localStorage. */ }
};
const cfg = window.EDUCOACH_CONFIG || {};
let supabaseClient = null;
if (window.supabase && /^https:\/\//.test(cfg.url || '') && cfg.key && !cfg.key.includes('YOUR_')) {
  try { supabaseClient = window.supabase.createClient(cfg.url,cfg.key); } catch (err) { console.error('Supabase configuration:',err.message); }
}
const DB = {
  currentUser:null,currentProfile:null,
  save() { /* Supabase is the source of truth. */ },
  async fetchCloudData() {
    const uid=this.currentUser?.id, role=this.currentProfile?.role;
    if(!uid || !supabaseClient) return EduStorage.getEmpty();
    const result=EduStorage.getEmpty();
    result.user={id:uid};
    const errors=[];
    const read=async(table,filter=q=>q)=>{
      const {data,error}=await filter(supabaseClient.from(table).select('*'));
      if(error){errors.push(table+': '+error.message);return [];}
      return data||[];
    };
    const ordered=q=>q.order('created_at',{ascending:false});
    const [links,relationships,listings,requests,messages]=await Promise.all([
      read('parent_student_links'),read('student_teachers'),read('tutoring_listings',ordered),read('tutoring_requests',ordered),read('messages',q=>q.order('created_at',{ascending:true}))]);
    result.messages=messages;
    result.parentLinks=links.map(l=>({...l,student:{id:l.student_id,full_name:l.student_name,name:l.student_name}}));
    result.pendingParentLinks=links.filter(l=>l.student_id===uid&&l.status==='pending');
    result.pendingApprovalStudents=links.filter(l=>l.parent_id===uid&&l.status==='pending');
    result.linkedStudents=links.filter(l=>l.parent_id===uid&&l.status==='approved').map(l=>({id:l.student_id,name:l.student_name,full_name:l.student_name}));
    result.myTeachers=relationships.filter(l=>l.student_id===uid).map(l=>({id:l.teacher_id,full_name:'Öğretmen',subject_label:l.subject_label||'',branches:l.subject_label||''}));
    result.teacherStudents=relationships.filter(l=>l.teacher_id===uid).map(l=>({id:l.student_id,full_name:'Öğrenci',name:'Öğrenci',subject_label:l.subject_label||''}));
    result.approvedStudents=role==='parent'?result.linkedStudents:role==='teacher'?result.teacherStudents:[];
    result.tutors=result.myTeachers.map(t=>({id:t.id,name:t.full_name,subject:t.subject_label}));
    result.tutoringRequests=requests;
    result.tutoringListings=listings.map(l=>({...l,teacherId:l.teacher_id,teacher:l.teacher_name||'Eğitmen',subject:l.subject||'',role:'Eğitmen',price:`${l.hourly_rate} TL / saat`,level:l.grade_level||'',mode:l.location_type||'',bio:l.description||'',applied:requests.some(r=>r.student_id===uid&&String(r.listing_id)===String(l.id))}));
    if(role==='teacher') {
      [result.teacherClasses,result.classMembers,result.classAnnouncements]=await Promise.all([read('teacher_classes',ordered),read('class_members'),read('class_announcements',ordered)]);
    }
    let sid=role==='student'?uid:null;
    if(role==='parent') {
      const selected=result.linkedStudents.find(s=>s.id===state.selectedManagedStudentId)||result.linkedStudents[0];
      sid=selected?.id||null;result.activeStudentId=sid;result.activeStudentName=selected?.name||null;
    }
    if(sid){
      const f=q=>ordered(q.eq('student_id',sid));
      const [tasks,exams,sessions,notes,assignments]=await Promise.all([read('tasks',f),read('exam_results',f),read('study_sessions',f),read('coach_notes',f),read('assignments',ordered)]);
      result.tasks=tasks.map(t=>({...t,done:!!t.is_completed,detail:t.due_date||'',tag:t.subject||''}));
      result.exams=exams.map(e=>({...e,name:e.exam_name,date:e.exam_date||e.created_at,tone:String(e.diff||'').startsWith('-')?'red':'green'}));
      result.studySessions=sessions;result.studyMinutes=sessions.reduce((n,x)=>n+Number(x.minutes||0),0);
      result.coachNotes=notes.map(n=>({...n,author:n.author_name,date:n.created_at,text:n.note_text}));result.assignments=assignments;
    }
    if(role==='student') result.classAnnouncements=await read('class_announcements',ordered);
    // Keep non-academic views during refresh; never load stale state from another account.
    if(typeof db!=='undefined' && db.user?.id===uid){
      for(const k of ['questions','questionThreads','notebooks','notebookPages','payoutRequests'])result[k]=db[k]||[];
    }
    if(this.currentUser?.id!==uid)return EduStorage.getEmpty();
    if(errors.length){console.warn('EduCoach veri hataları',errors);if(typeof showToast==='function')showToast('Bazı veriler yüklenemedi. Konsolu kontrol edin.');}
    return result;
  }
};
let db=EduStorage.load();
const landing=document.getElementById('landing'), app=document.getElementById('app'), authSection=document.getElementById('authSection'), toast=document.getElementById('toast'), modalBackdrop=document.getElementById('modalBackdrop'), modalTitle=document.getElementById('modalTitle'), modalSubtitle=document.getElementById('modalSubtitle'), modalBody=document.getElementById('modalBody'), sidebar=document.getElementById('sidebar'), sidebarOverlay=document.getElementById('sidebarOverlay'), sidebarNav=document.getElementById('sidebarNav'), content=document.getElementById('content'), pageTitle=document.getElementById('pageTitle'), profileRole=document.getElementById('profileRole'), userDisplayName=document.getElementById('userDisplayName'), userAvatar=document.getElementById('userAvatar');
