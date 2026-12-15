(() => {

    function enhance() {

        if(state.role !== 'teacher') return;

        const button = document.getElementById(
            'assignHomeworkBtn'
        );

        if(!button ||
           document.getElementById('ecHomeworkFields')) {
            return;
        }

        const p = DB.currentProfile || {};

        const panel = document.createElement('section');
        panel.id = 'ecHomeworkFields';

        panel.style.cssText = `
            background:#EDE6F7;
            padding:18px;
            border-radius:14px;
            margin:15px 0;
            display:grid;
            gap:12px;
        `;

        panel.innerHTML = `
            <div>
                <small style="color:#6A3FA0;
                    font-weight:700">
                    AKADEMİK ÖDEV
                </small>
                <h3>Ödev ayrıntıları</h3>
            </div>

            <div class="form-grid">

                <div class="field">
                    <label>Branş / Ders</label>
                    <input id="ecHwSubject"
                        maxlength="100"
                        placeholder="Örn. Matematik">
                </div>

                <div class="field">
                    <label>Konu</label>
                    <input id="ecHwTopic"
                        maxlength="150"
                        placeholder="Örn. Üslü sayılar">
                </div>

                <div class="field">
                    <label>Teslim tarihi</label>
                    <input type="date" id="ecHwDue">
                </div>

                <div class="field">
                    <label>Tahmini süre (dakika)</label>
                    <input type="number"
                        id="ecHwMinutes"
                        min="1" max="600" step="1"
                        placeholder="30">
                </div>

            </div>

            <div style="background:white;
                padding:12px;border-radius:10px">

                <small>Öğretmen eğitim profili</small>
                <strong id="ecTeacherInfo"
                    style="display:block;margin-top:5px">
                </strong>

                <button type="button"
                    class="btn"
                    id="ecTeacherSettings"
                    style="margin-top:10px">
                    Eğitim Profilimi Düzenle
                </button>

            </div>
        `;

        button.before(panel);

        const subject = document.getElementById(
            'ecHwSubject'
        );

        subject.value = p.branches || '';

        const grades = Array.isArray(p.teaching_grades)
            ? p.teaching_grades
            : [];

        document.getElementById(
            'ecTeacherInfo'
        ).textContent = [
            p.branches || 'Branş seçilmedi',
            grades.length
                ? grades.map(g=>g+'. sınıf').join(', ')
                : 'Sınıf bilgisi seçilmedi'
        ].join(' · ');

        document.getElementById(
            'ecTeacherSettings'
        ).onclick = () => {
            state.page = 'notifications';
            renderApp();
        };

        const now = new Date();

        const today = [
            now.getFullYear(),
            String(now.getMonth()+1).padStart(2,'0'),
            String(now.getDate()).padStart(2,'0')
        ].join('-');

        document.getElementById('ecHwDue').min = today;
    }

    function data() {

        const get = id =>
            document.getElementById(id)?.value.trim() || '';

        const subject = get('ecHwSubject');
        const topic = get('ecHwTopic');
        const due = get('ecHwDue');
        const rawMinutes = get('ecHwMinutes');
        const minutes = rawMinutes
            ? Number(rawMinutes) : null;

        if(!subject) {
            throw new Error('Ödevin dersini belirt.');
        }

        if(subject.length>100 || topic.length>150) {
            throw new Error('Ders veya konu adı çok uzun.');
        }

        if(minutes!==null && (
            !Number.isInteger(minutes) ||
            minutes<1 || minutes>600
        )) {
            throw new Error(
                'Çalışma süresi 1-600 dakika olmalı.'
            );
        }

        const dateInput =
            document.getElementById('ecHwDue');

        if(due && dateInput?.min &&
           due<dateInput.min) {
            throw new Error(
                'Teslim tarihi geçmişte olamaz.'
            );
        }

        return {
            subject,
            topic:topic || null,
            due_date:due || null,
            estimated_minutes:minutes
        };
    }

    window.EduTeacherAcademic = {data};

    const previous = renderApp;

    renderApp = function(...args) {
        const result = previous.apply(this,args);
        enhance();
        return result;
    };

    enhance();

})();
