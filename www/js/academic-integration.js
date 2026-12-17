(() => {
    const studentRoles = ['student','qa_student','tutor_seeker'];
    const teacherRoles = ['teacher','tutor','coach','qa_coach'];

    function tracks(p = DB.currentProfile || {}) {
        const g = Number(p.grade_number);
        if (!Number.isInteger(g) || g < 1 || g > 13) return [];

        if (g === 8 && p.exam_goal === 'LGS') return ['LGS'];

        if (g >= 9 && p.exam_goal === 'YKS') {
            if (p.exam_track === 'DIL') return ['TYT','YDT'];
            if (p.exam_track === 'TYT') return ['TYT'];
            if (['SAY','EA','SOZ'].includes(p.exam_track)) {
                return ['TYT','AYT'];
            }
        }

        return [];
    }

    function subjects(p = DB.currentProfile || {}) {
        const g = Number(p.grade_number);

        if (!Number.isInteger(g) || g < 1 || g > 13) return [];

        if (p.exam_goal === 'LGS' && g === 8) {
            return [
                'Türkçe','Matematik','Fen Bilimleri',
                'T.C. İnkılap Tarihi ve Atatürkçülük',
                'Din Kültürü ve Ahlak Bilgisi','İngilizce'
            ];
        }

        if (p.exam_goal === 'YKS' && g >= 9) {
            const tyt = [
                'TYT Türkçe','TYT Matematik','TYT Geometri',
                'TYT Fizik','TYT Kimya','TYT Biyoloji',
                'TYT Tarih','TYT Coğrafya','TYT Felsefe',
                'TYT Din Kültürü'
            ];

            const ayt = {
                SAY:[
                    'AYT Matematik','AYT Geometri',
                    'AYT Fizik','AYT Kimya','AYT Biyoloji'
                ],
                EA:[
                    'AYT Matematik','AYT Geometri',
                    'AYT Edebiyat','AYT Tarih-1','AYT Coğrafya-1'
                ],
                SOZ:[
                    'AYT Edebiyat','AYT Tarih-1',
                    'AYT Coğrafya-1','AYT Tarih-2',
                    'AYT Coğrafya-2','AYT Felsefe Grubu',
                    'AYT Din Kültürü'
                ],
                TYT:[]
            };

            if (p.exam_track === 'DIL') {
                const language = {
                    English:'İngilizce',
                    German:'Almanca',
                    French:'Fransızca',
                    Arabic:'Arapça',
                    Russian:'Rusça'
                }[p.foreign_language];

                return language ? [...tyt,'YDT '+language] : tyt;
            }

            return ayt[p.exam_track]
                ? [...tyt,...ayt[p.exam_track]]
                : [];
        }

        if (p.exam_goal !== 'school' || g === 13) return [];

        if (g <= 4) {
            return [
                'Türkçe','Matematik',
                ...(g <= 3 ? ['Hayat Bilgisi'] : ['Sosyal Bilgiler']),
                ...(g >= 3 ? ['Fen Bilimleri'] : []),
                ...(g >= 2 ? ['İngilizce'] : []),
                ...(g === 4 ? ['Din Kültürü ve Ahlak Bilgisi'] : []),
                'Görsel Sanatlar','Müzik',
                g === 4 ? 'Beden Eğitimi ve Oyun' : 'Beden Eğitimi ve Oyun'
            ];
        }

        if (g <= 8) {
            return [
                'Türkçe','Matematik','Fen Bilimleri',
                g === 8 ? 'T.C. İnkılap Tarihi ve Atatürkçülük'
                        : 'Sosyal Bilgiler',
                'İngilizce','Din Kültürü ve Ahlak Bilgisi',
                'Görsel Sanatlar','Müzik','Beden Eğitimi',
                ...(g <= 6 ? ['Bilişim Teknolojileri ve Yazılım'] : []),
                ...(g >= 7 ? ['Teknoloji ve Tasarım'] : [])
            ];
        }

        return [
            'Türk Dili ve Edebiyatı','Matematik',
            'Fizik','Kimya','Biyoloji','Tarih','Coğrafya',
            'Yabancı Dil','Din Kültürü ve Ahlak Bilgisi',
            'Beden Eğitimi',
            ...(g >= 10 ? ['Felsefe'] : [])
        ];
    }

    function label(p = DB.currentProfile || {}) {
        if (!p.grade_number) return 'Eğitim profili tamamlanmadı';

        const grade = Number(p.grade_number) === 13
            ? 'Mezun'
            : p.grade_number + '. Sınıf';

        return grade + (
            p.exam_goal === 'LGS' ? ' / LGS' :
            p.exam_goal === 'YKS' ? ' / YKS - ' + (p.exam_track || 'Alan seçilmedi') :
            ' / Okul'
        );
    }

    window.EduAcademic.tracks = tracks;
    window.EduAcademic.subjects = subjects;
    window.EduAcademic.label = label;

    function editor() {
        const host = document.getElementById('ecAcademicSettings');
        if (!host || !DB.currentUser) return;

        const p = DB.currentProfile || {};
        const student = studentRoles.includes(state.role);

        const options = (items, selected) => items.map(([v,l]) =>
            `<option value="${escapeHtml(String(v))}"
             ${String(v)===String(selected)?'selected':''}>
             ${escapeHtml(l)}</option>`
        ).join('');

        host.innerHTML = `
        <form id="ecAcademicEditForm">
          <div style="display:grid;gap:14px;
               grid-template-columns:repeat(auto-fit,minmax(180px,1fr))">

          ${student ? `
            <label>Sınıf
              <select id="ecEditGrade">
                ${options([
                    ['','Sınıf seç'],
                    ...Array.from({length:12},(_,i)=>[i+1,(i+1)+'. Sınıf']),
                    [13,'Mezun']
                ],p.grade_number)}
              </select>
            </label>

            <label>Hedef
              <select id="ecEditGoal"></select>
            </label>

            <label id="ecEditTrackWrap">YKS alanı
              <select id="ecEditTrack">
                ${options([
                    ['','Alan seç'],['SAY','Sayısal'],
                    ['EA','Eşit ağırlık'],['SOZ','Sözel'],
                    ['DIL','Dil'],['TYT','Yalnızca TYT']
                ],p.exam_track)}
              </select>
            </label>

            <label id="ecEditLangWrap">YDT dili
              <select id="ecEditLang">
                ${options([
                    ['English','İngilizce'],['German','Almanca'],
                    ['French','Fransızca'],['Arabic','Arapça'],
                    ['Russian','Rusça']
                ],p.foreign_language)}
              </select>
            </label>
          ` : `
            <label>Kademe
              <select id="ecEditLevel">
                ${options([
                    ['','Kademe seç'],['ilkokul','İlkokul'],
                    ['ortaokul','Ortaokul'],['lise','Lise']
                ],p.grade_level)}
              </select>
            </label>

            <label>Branş
              <input id="ecEditBranch" maxlength="300"
                  value="${escapeHtml(p.branches || '')}">
            </label>

            <div id="ecEditGrades"></div>
          `}
          </div>

          <button type="submit" class="btn btn-primary"
              style="margin-top:18px">
              Eğitim Profilini Kaydet
          </button>
        </form>`;

        const $ = id => document.getElementById(id);

        function syncTrack() {
            const yks = $('ecEditGoal').value === 'YKS';
            $('ecEditTrackWrap').hidden = !yks;
            $('ecEditLangWrap').hidden =
                !yks || $('ecEditTrack').value !== 'DIL';
        }

        function syncGoal(initial=false) {
            const g = Number($('ecEditGrade').value);
            const list = !g ? [['','Sınıf seç']] :
                g === 13 ? [['YKS','YKS']] : [
                    ['school','Okul dersleri'],
                    ...(g === 8 ? [['LGS','LGS']] : []),
                    ...(g >= 9 ? [['YKS','YKS']] : [])
                ];

            $('ecEditGoal').innerHTML =
                options(list,initial?p.exam_goal:'school');

            syncTrack();
        }

        function syncGrades(initial=false) {
            const level = $('ecEditLevel');
            const box = $('ecEditGrades');

            level.closest('label').hidden = true;

            const current = (p.teaching_grades || []).map(Number);

            box.innerHTML = `
                <strong>Ders verdiğin sınıflar</strong>
                <div class="ec-grade-checks"
                    style="margin-top:14px">
                    ${Array.from({length:12},(_,i)=>`
                        <label>
                            <input type="checkbox" value="${i+1}"
                            ${current.includes(i+1)?'checked':''}>
                            ${i+1}. Sınıf
                        </label>
                    `).join('')}
                </div>

                <button type="button" class="btn btn-light"
                    id="ecEditAllGrades"
                    style="margin-top:12px">
                    Tüm sınıfları seç
                </button>
            `;

            function updateLevel() {
                const first = Number(
                    box.querySelector('input:checked')?.value || 0
                );

                level.value = !first ? '' :
                    first<=4 ? 'ilkokul' :
                    first<=8 ? 'ortaokul' : 'lise';
            }

            box.onchange = updateLevel;

            $('ecEditAllGrades').onclick = () => {
                const checks = [...box.querySelectorAll('input')];
                const all = checks.every(x=>x.checked);
                checks.forEach(x=>x.checked=!all);
                updateLevel();
            };

            $('ecEditBranch').placeholder =
                'Birden fazla branş yazabilirsin';

            updateLevel();
        }

        if(student) {
            syncGoal(true);
            $('ecEditGrade').onchange = ()=>syncGoal();
            $('ecEditGoal').onchange = syncTrack;
            $('ecEditTrack').onchange = syncTrack;
        } else {
            syncGrades(true);
            $('ecEditLevel').onchange = ()=>syncGrades();
        }

        $('ecAcademicEditForm').onsubmit = async e => {
            e.preventDefault();

            const uid = DB.currentUser?.id;
            if(!uid) return;

            let values;

            if(student) {
                const g = Number($('ecEditGrade').value);
                const goal = $('ecEditGoal').value;
                const track = $('ecEditTrack').value;

                if(!Number.isInteger(g)||g<1||g>13) {
                    return showToast('Sınıfını seç.');
                }

                if(goal==='YKS'&&!track) {
                    return showToast('YKS alanını seç.');
                }

                values = {
                    grade_number:g,
                    grade_level:goal==='LGS'?'lgs':
                        goal==='YKS'?'yks':
                        g<=4?'ilkokul':g<=8?'ortaokul':'lise',
                    exam_goal:goal,
                    exam_track:goal==='YKS'?track:null,
                    foreign_language:goal==='YKS'&&track==='DIL'
                        ?$('ecEditLang').value:null
                };
            } else {
                const level = $('ecEditLevel').value;
                const branch = $('ecEditBranch').value.trim();
                const grades = [...$('ecEditGrades')
                    .querySelectorAll('input:checked')]
                    .map(x=>Number(x.value));

                if(!level||!branch||!grades.length) {
                    return showToast('Kademe, branş ve sınıfları seç.');
                }

                values = {
                    grade_level:level,
                    branches:branch,
                    teaching_grades:grades
                };
            }

            const button = e.target.querySelector('button[type=submit]');
            button.disabled = true;

            try {
                const {data,error} = await supabaseClient
                    .from('profiles')
                    .update(values)
                    .eq('id',uid)
                    .select('*')
                    .single();

                if(error) throw error;
                if(DB.currentUser?.id !== uid) return;

                DB.currentProfile = data;
                showToast('Eğitim profilin kaydedildi.');
                renderApp();

            } catch(err) {
                showToast('Kaydedilemedi: '+err.message);
            } finally {
                button.disabled = false;
            }
        };
    }

    const oldSettings = pageRegistry.notifications.render;

    pageRegistry.notifications.render = function(...args) {
        const original = oldSettings.apply(this,args);

        if(![...studentRoles,...teacherRoles].includes(state.role)) {
            return original;
        }

        return `
          <article class="card" style="margin-bottom:20px;padding:22px">
            <h2>Eğitim Profilim</h2>
            <p>Sınıfını, alanını ve eğitim hedefini güncelle.</p>
            <div id="ecAcademicSettings"></div>
          </article>
          ${original}`;
    };

    const previous = renderApp;

    renderApp = function() {
        previous();

        if(state.page==='notifications') editor();

        if(state.role==='student' &&
           state.page==='lessons' &&
           !subjects().length) {

            const notice = document.createElement('article');
            notice.className = 'card';
            notice.style.marginBottom = '18px';

            notice.innerHTML = `
              <h3>Eğitim profilini tamamla</h3>
              <p>Sana uygun dersleri gösterebilmemiz için
                 sınıfını ve eğitim hedefini seç.</p>
              <button class="btn btn-primary">
                Eğitim Profilimi Düzenle
              </button>`;

            notice.querySelector('button').onclick=()=>{
                state.page='notifications';
                renderApp();
            };

            content.prepend(notice);
        }
    };
})();

