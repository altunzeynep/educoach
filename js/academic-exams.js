(() => {
    const definitions = {
        LGS: {
            divisor:3,
            subjects:[
                ['Türkçe',20],
                ['Matematik',20],
                ['Fen Bilimleri',20],
                ['İnkılap Tarihi',10],
                ['Din Kültürü',10],
                ['İngilizce',10]
            ]
        },
        TYT: {
            divisor:4,
            subjects:[
                ['Türkçe',40],
                ['Matematik',40],
                ['Tarih',5],
                ['Coğrafya',5],
                ['Felsefe',5],
                ['Din Kültürü / Ek Felsefe',5],
                ['Fizik',7],
                ['Kimya',7],
                ['Biyoloji',6]
            ]
        },
        'AYT-SAY': {
            divisor:4,
            subjects:[
                ['Matematik',40],
                ['Fizik',14],
                ['Kimya',13],
                ['Biyoloji',13]
            ]
        },
        'AYT-EA': {
            divisor:4,
            subjects:[
                ['Matematik',40],
                ['Edebiyat',24],
                ['Tarih-1',10],
                ['Coğrafya-1',6]
            ]
        },
        'AYT-SOZ': {
            divisor:4,
            subjects:[
                ['Edebiyat',24],
                ['Tarih-1',10],
                ['Coğrafya-1',6],
                ['Tarih-2',11],
                ['Coğrafya-2',11],
                ['Felsefe Grubu',12],
                ['Din Kültürü / Ek Felsefe',6]
            ]
        },
        YDT: {
            divisor:4,
            subjects:[['Yabancı Dil',80]]
        }
    };

    function available() {
        const p = DB.currentProfile || {};
        const tracks = window.EduAcademic?.tracks?.() || [];

        return tracks.map(t =>
            t === 'AYT' ? 'AYT-'+p.exam_track : t
        ).filter(t => definitions[t]);
    }

    function definition(type) {
        const d = definitions[type];

        if(type !== 'YDT') return d;

        const language = {
            English:'İngilizce',
            German:'Almanca',
            French:'Fransızca',
            Arabic:'Arapça',
            Russian:'Rusça'
        }[DB.currentProfile?.foreign_language];

        return {
            divisor:4,
            subjects:[[language || 'Yabancı Dil',80]]
        };
    }

    function open() {
        if(state.role !== 'student' || !DB.currentUser) {
            return;
        }

        const types = available();

        if(!types.length) {
            openModal(
                'Eğitim profilini kontrol et',
                'Sınav hedefini belirle',
                `<p>Sınav hazırlık hedefini profilinden seçebilirsin.</p>
                 <button class="btn btn-primary" id="ecExamProfile">
                 Eğitim Profilim</button>`
            );

            document.getElementById('ecExamProfile').onclick=()=>{
                closeModal();
                state.page='notifications';
                renderApp();
            };

            return;
        }

        const uid = DB.currentUser.id;

        openModal(
            'Deneme Sonucu Ekle',
            'Doğru ve yanlış sayılarından netini hesapla.',
            `
            <div class="form-grid">
                <div class="field">
                    <label>Sınav türü</label>
                    <select id="ecExamType">
                        ${types.map(t=>
                            `<option value="${t}">${t}</option>`
                        ).join('')}
                    </select>
                </div>

                <div class="field">
                    <label>Deneme adı</label>
                    <input id="ecExamName" maxlength="100"
                        placeholder="Örn. Aralık denemesi">
                </div>
            </div>

            <div id="ecExamRows"></div>

            <div style="padding:18px;background:#EDE6F7;
                        color:#483168;border-radius:12px;
                        margin-top:15px">
                <small>TOPLAM NET</small>
                <h2 id="ecExamTotal">0</h2>
                <small id="ecExamRule"></small>
            </div>

            <button class="btn btn-primary"
                style="width:100%;margin-top:15px"
                id="ecSaveExam">
                Hesapla ve Kaydet
            </button>
            `
        );

        const $ = id=>document.getElementById(id);

        function calculate() {
            const type=$('ecExamType').value;
            const d=definition(type);

            let results=[];

            for(let i=0;i<d.subjects.length;i++) {
                const [subject,max]=d.subjects[i];

                const c=Number($('ecCorrect'+i).value);
                const w=Number($('ecWrong'+i).value);

                if(!Number.isInteger(c) ||
                   !Number.isInteger(w) ||
                   c<0 || w<0 || c+w>max) {
                    return {
                        error:subject+
                            ': Doğru ve yanlış toplamı en fazla '+
                            max+' olabilir.'
                    };
                }

                results.push({
                    subject,
                    questions:max,
                    correct:c,
                    wrong:w,
                    blank:max-c-w,
                    net:+(c-w/d.divisor).toFixed(2)
                });
            }

            const total=+results.reduce(
                (n,r)=>n+r.correct-r.wrong/d.divisor,0
            ).toFixed(2);

            return {results,total};
        }

        function preview() {
            const r=calculate();

            $('ecExamTotal').textContent=
                r.error?'Geçersiz giriş':String(r.total);

            return r;
        }

        function rows() {
            const d=definition($('ecExamType').value);

            $('ecExamRule').textContent=
                d.divisor+' yanlış 1 doğruyu götürür.';

            $('ecExamRows').innerHTML=
                d.subjects.map(([subject,max],i)=>`
                <div style="padding:12px 0;
                    border-bottom:1px solid #e6e6ee">

                    <strong>${subject}</strong>
                    <small> · ${max} soru</small>

                    <div class="form-grid"
                         style="margin-top:8px">

                        <div class="field">
                            <label>Doğru</label>
                            <input type="number"
                                id="ecCorrect${i}"
                                min="0" max="${max}"
                                step="1" value="0">
                        </div>

                        <div class="field">
                            <label>Yanlış</label>
                            <input type="number"
                                id="ecWrong${i}"
                                min="0" max="${max}"
                                step="1" value="0">
                        </div>

                    </div>
                </div>
                `).join('');

            $('ecExamRows').oninput=preview;
            preview();
        }

        $('ecExamType').onchange=rows;

        $('ecSaveExam').onclick=async()=>{
            if(DB.currentUser?.id!==uid) return;

            const name=$('ecExamName').value.trim();
            const type=$('ecExamType').value;
            const result=calculate();

            if(!name) return showToast('Deneme adını yaz.');
            if(result.error) return showToast(result.error);
            if(!available().includes(type)) {
                return showToast('Sınav türü profiline uygun değil.');
            }

            const button=$('ecSaveExam');
            if(button.disabled) return;
            button.disabled=true;

            const sum=names=>+result.results
                .filter(r=>names.includes(r.subject))
                .reduce((n,r)=>n+r.correct-
                    r.wrong/definition(type).divisor,0)
                .toFixed(2);

            const previous=(db.exams||[]).find(
                e=>e.exam_type===type
            );

            const diff=previous
                ?+(result.total-Number(previous.total)).toFixed(2)
                :0;

            try {
                const {error}=await supabaseClient
                    .from('exam_results')
                    .insert({
                        student_id:uid,
                        exam_name:type+' - '+name,
                        exam_type:type,
                        subject_results:result.results,
                        tr:sum(['Türkçe']),
                        mat:sum(['Matematik']),
                        fen:sum([
                            'Fen Bilimleri',
                            'Fizik','Kimya','Biyoloji'
                        ]),
                        total:result.total,
                        score:0,
                        diff:(diff>=0?'+':'')+diff
                    });

                if(error) throw error;

                if(DB.currentUser?.id!==uid) return;

                closeModal();
                db=await DB.fetchCloudData();

                showToast(
                    'Deneme kaydedildi! Net: '+result.total
                );

                renderApp();

            } catch(error) {
                showToast('Kayıt hatası: '+error.message);
            } finally {
                button.disabled=false;
            }
        };

        rows();
    }

    window.EduExams={open,available,definitions};
})();
