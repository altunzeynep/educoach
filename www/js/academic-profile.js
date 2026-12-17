(() => {
    const $ = id => document.getElementById(id);

    const studentRoles = [
        'student','qa_student','tutor_seeker'
    ];

    const educatorRoles = [
        'teacher','tutor','qa_coach','coach'
    ];

    const gradeOptions = Array.from(
        {length:12},
        (_,i)=>`<option value="${i+1}">${i+1}. Sınıf</option>`
    ).join('');

    const styles = `
      .ec-academic-fields {
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(170px,1fr));
        gap:12px;
        padding:15px;
        border-radius:14px;
        background:#EDE6F7;
      }
      .ec-academic-fields[hidden],
      .ec-academic-fields [hidden] {
        display:none!important;
      }
      .ec-academic-fields label {
        display:block;
        font-size:12px;
        font-weight:600;
        margin-bottom:6px;
        color:#302747;
      }
      .ec-academic-fields select,
      .ec-academic-fields input {
        width:100%;
        padding:11px;
        border:1px solid #D8CFE5;
        border-radius:10px;
        background:#fff;
        color:#20232D;
      }
      .ec-grade-checks {
        display:flex;
        flex-wrap:wrap;
        gap:10px;
      }
      .ec-grade-checks label {
        display:flex;
        align-items:center;
        gap:5px;
        background:#fff;
        border-radius:8px;
        padding:7px;
      }
      .ec-grade-checks input {
        width:auto;
      }
    `;

    const style = document.createElement('style');
    style.textContent = styles;
    document.head.append(style);

    const panel = document.createElement('div');
    panel.id = 'ecAcademicRegister';
    panel.hidden = true;

    panel.innerHTML = `
      <section id="ecStudentFields"
          class="ec-academic-fields" hidden>

        <div>
          <label for="ecGrade">Kaçıncı sınıftasın?</label>
          <select id="ecGrade">
            <option value="">Sınıf seç</option>
            ${gradeOptions}
            <option value="13">Mezun</option>
          </select>
        </div>

        <div>
          <label for="ecGoal">Eğitim hedefin</label>
          <select id="ecGoal"></select>
        </div>

        <div id="ecTrackWrap" hidden>
          <label for="ecTrack">YKS alanın</label>
          <select id="ecTrack">
            <option value="">Alan seç</option>
            <option value="SAY">Sayısal</option>
            <option value="EA">Eşit ağırlık</option>
            <option value="SOZ">Sözel</option>
            <option value="DIL">Dil</option>
            <option value="TYT">Yalnızca TYT</option>
          </select>
        </div>

        <div id="ecLanguageWrap" hidden>
          <label for="ecLanguage">YDT dili</label>
          <select id="ecLanguage">
            <option value="English">İngilizce</option>
            <option value="German">Almanca</option>
            <option value="French">Fransızca</option>
            <option value="Arabic">Arapça</option>
            <option value="Russian">Rusça</option>
          </select>
        </div>

      </section>

      <section id="ecTeacherFields"
          class="ec-academic-fields" hidden>

        <div>
          <label for="ecTeacherLevel">Eğitim kademesi</label>
          <select id="ecTeacherLevel">
            <option value="">Kademe seç</option>
            <option value="ilkokul">İlkokul</option>
            <option value="ortaokul">Ortaokul</option>
            <option value="lise">Lise</option>
          </select>
        </div>

        <div>
          <label for="ecBranch">Branşın</label>
          <input id="ecBranch" maxlength="300"
             placeholder="Örn: Matematik">
        </div>

        <div style="grid-column:1/-1">
          <label>Ders verdiğin sınıflar</label>
          <div id="ecTeachingGrades"
               class="ec-grade-checks"></div>
        </div>

      </section>
    `;

    $('registerFields').append(panel);

    function updateGoals() {
        const g = Number($('ecGrade').value);

        const options = !g ? [
            ['','Önce sınıf seç']
        ] : g===13 ? [
            ['YKS','YKS hazırlık']
        ] : [
            ['school','Okul dersleri'],
            ...(g===8?[['LGS','LGS hazırlık']]:[]),
            ...(g>=9?[['YKS','YKS hazırlık']]:[])
        ];

        $('ecGoal').innerHTML = options.map(
            ([v,l])=>`<option value="${v}">${l}</option>`
        ).join('');

        if(g===8) $('ecGoal').value='LGS';
        if(g===12) $('ecGoal').value='YKS';

        updateTrack();
    }

    function updateTrack() {
        const yks = $('ecGoal').value==='YKS';

        $('ecTrackWrap').hidden = !yks;
        $('ecLanguageWrap').hidden =
            !yks || $('ecTrack').value!=='DIL';
    }

    function teacherGrades() {
        const level = $('ecTeacherLevel');
        const box = $('ecTeachingGrades');

        level.parentElement.hidden = true;

        box.innerHTML = `
            <div class="ec-grade-checks">
                ${Array.from({length:12},(_,i)=>`
                    <label>
                      <input type="checkbox" value="${i+1}">
                      ${i+1}. Sınıf
                    </label>
                `).join('')}
            </div>

            <button type="button" class="btn btn-light"
                id="ecSelectAllGrades"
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

        $('ecSelectAllGrades').onclick = () => {
            const checks = [...box.querySelectorAll('input')];
            const all = checks.every(x=>x.checked);
            checks.forEach(x=>x.checked=!all);
            updateLevel();
        };

        $('ecBranch').placeholder =
            'Matematik, Geometri, İngilizce...';

        updateLevel();
    }

    function sync() {
        const role = $('authRole').value;

        panel.hidden =
            !isRegisterMode ||
            ![...studentRoles,...educatorRoles].includes(role);

        $('ecStudentFields').hidden =
            !studentRoles.includes(role);

        $('ecTeacherFields').hidden =
            !educatorRoles.includes(role);
    }

    $('ecGrade').addEventListener('change',updateGoals);
    $('ecGoal').addEventListener('change',updateTrack);
    $('ecTrack').addEventListener('change',updateTrack);
    $('ecTeacherLevel').addEventListener('change',teacherGrades);

    document.addEventListener('click',()=>{
        queueMicrotask(sync);
    });

    window.EduAcademic = {
        registrationData(role) {

            if(studentRoles.includes(role)) {

                const g = Number($('ecGrade').value);
                const goal = $('ecGoal').value;
                const track = $('ecTrack').value;

                if(!Number.isInteger(g)||g<1||g>13) {
                    throw new Error('Lütfen sınıfını seç.');
                }

                if(goal==='YKS'&&!track) {
                    throw new Error('Lütfen YKS alanını seç.');
                }

                return {
                    grade_number:g,
                    exam_goal:goal,
                    exam_track:goal==='YKS'?track:null,
                    foreign_language:
                        goal==='YKS'&&track==='DIL'
                        ?$('ecLanguage').value:null
                };
            }

            if(educatorRoles.includes(role)) {

                const level = $('ecTeacherLevel').value;
                const branch = $('ecBranch').value.trim();

                const grades = [
                    ...$('ecTeachingGrades')
                       .querySelectorAll('input:checked')
                ].map(x=>Number(x.value));

                if(!level||!branch||!grades.length) {
                    throw new Error(
                        'Kademe, branş ve sınıfları seçin.'
                    );
                }

                return {
                    grade_level:level,
                    branches:branch,
                    teaching_grades:grades
                };
            }

            return {};
        }
    };

    updateGoals();
    teacherGrades();
    sync();
})();

