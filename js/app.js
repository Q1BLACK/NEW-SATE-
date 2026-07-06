const startBtn = document.getElementById('startBtn');
const loginCard = document.getElementById('loginCard');
const historyCard = document.getElementById('historyCard');
const interviewCard = document.getElementById('interviewCard');
const resultCard = document.getElementById('resultCard');

// عناصر الأسئلة والتايمر
const questionTitle = document.getElementById('questionTitle');
const normalAnswerBox = document.getElementById('normalAnswerBox');
const modelAnswer = document.getElementById('modelAnswer');
const checklistAnswerBox = document.getElementById('checklistAnswerBox');
const checklistItems = document.getElementById('checklistItems');
const normalRatingContainer = document.getElementById('normalRatingContainer');

const correctBtn = document.getElementById('correctBtn');
const wrongBtn = document.getElementById('wrongBtn');
const nextBtn = document.getElementById('nextBtn');
const questionCounter = document.getElementById('questionCounter');
const timerDisplay = document.getElementById('timer');

// عناصر التقرير والسجل
const finalScore = document.getElementById('finalScore');
const passStatus = document.getElementById('passStatus');
const reportTextarea = document.getElementById('reportTextarea');
const copyReportBtn = document.getElementById('copyReportBtn');
const backToMainBtn = document.getElementById('backToMainBtn');
const logList = document.getElementById('logList');
const logStatus = document.getElementById('logStatus');
const clearLogBtn = document.getElementById('clearLogBtn');

let selectedQuestions = [];
let currentQuestionIndex = 0;
let score = 0; 
let currentQuestionEvaluation = null; 
let interviewTimer = null;
let timeLeft = 15 * 60; // 15 دقيقة بالثواني

let currentChecklistEvaluations = {}; // لحفظ تقييم عناصر التشيك لست الحالية

let interviewData = {
    player: '',
    discord: '',
    age: '',
    notes: '',
    totalQuestions: 15,
    correctAnswers: 0,
    status: '',
    detailedAnswers: []
};

document.addEventListener('DOMContentLoaded', loadLogHistory);

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

startBtn.addEventListener('click', async () => {
    interviewData.player = document.getElementById('player').value;
    interviewData.discord = document.getElementById('discord').value;
    interviewData.age = document.getElementById('age').value;
    interviewData.notes = document.getElementById('adminNotes').value;

    if (!interviewData.player || !interviewData.discord || !interviewData.age) {
        alert('برجاء ملء البيانات الأساسية!');
        return;
    }

    try {
        const response = await fetch('data/questions.json');
        const data = await response.json();
        
        const shuffledTerms = shuffle([...data.terms]);
        const selectedTerms = shuffledTerms.slice(0, 7);
        
        const shuffledScenarios = shuffle([...data.scenarios]);
        const selectedScenarios = shuffledScenarios.slice(0, 8);
        
        selectedQuestions = [...selectedTerms, ...selectedScenarios];
        
        loginCard.style.display = 'none';
        historyCard.style.display = 'none';
        interviewCard.style.display = 'block';
        
        currentQuestionIndex = 0;
        score = 0;
        interviewData.detailedAnswers = [];
        timeLeft = 15 * 60; 
        
        startTimer();
        showQuestion();
    } catch (error) {
        console.error(error);
        alert('تأكد من إعداد ملف الأسئلة بالشكل الجديد.');
    }
});

function startTimer() {
    clearInterval(interviewTimer);
    interviewTimer = setInterval(() => {
        let minutes = Math.floor(timeLeft / 60);
        let seconds = timeLeft % 60;
        minutes = minutes < 10 ? '0' + minutes : minutes;
        seconds = seconds < 10 ? '0' + seconds : seconds;
        timerDisplay.innerText = `⏱️ ${minutes}:${seconds}`;
        
        if (timeLeft <= 60) {
            timerDisplay.style.color = '#e74c3c';
        } else {
            timerDisplay.style.color = '#00d2ff';
        }

        if (timeLeft <= 0) {
            clearInterval(interviewTimer);
            alert('انتهى الوقت المحدد للمقابلة!');
            showFinalResult();
        }
        timeLeft--;
    }, 1000);
}

function showQuestion() {
    if (currentQuestionIndex < selectedQuestions.length) {
        const qData = selectedQuestions[currentQuestionIndex];
        questionCounter.innerText = `سؤال ${currentQuestionIndex + 1} من 15`;
        questionTitle.innerText = qData.question;
        
        nextBtn.disabled = true;

        if (qData.checklist && qData.checklist.length > 0) {
            normalAnswerBox.style.display = 'none';
            normalRatingContainer.style.display = 'none';
            checklistAnswerBox.style.display = 'block';
            
            checklistItems.innerHTML = '';
            currentChecklistEvaluations = {};

            qData.checklist.forEach((errorText, idx) => {
                currentChecklistEvaluations[idx] = null;
                
                const row = document.createElement('div');
                row.className = 'checklist-row';
                row.innerHTML = `
                    <span class="checklist-text">${errorText}</span>
                    <div class="checklist-btns">
                        <button class="btn-check-success" onclick="evaluateChecklistItem(${idx}, true, this)">صح</button>
                        <button class="btn-check-danger" onclick="evaluateChecklistItem(${idx}, false, this)">خطأ</button>
                    </div>
                `;
                checklistItems.appendChild(row);
            });
        } else {
            checklistAnswerBox.style.display = 'none';
            normalAnswerBox.style.display = 'block';
            normalRatingContainer.style.display = 'flex';
            
            modelAnswer.innerText = qData.answer;
            currentQuestionEvaluation = null;
            correctBtn.style.opacity = '1'; wrongBtn.style.opacity = '1';
            correctBtn.style.border = 'none'; wrongBtn.style.border = 'none';
        }
    } else {
        clearInterval(interviewTimer);
        showFinalResult();
    }
}

window.evaluateChecklistItem = function(idx, isCorrect, btnElement) {
    currentChecklistEvaluations[idx] = isCorrect;
    
    const parent = btnElement.parentElement;
    const buttons = parent.querySelectorAll('button');
    buttons.forEach(b => b.style.border = 'none');
    
    btnElement.style.border = '2px solid #ffffff';

    const allEvaluated = Object.values(currentChecklistEvaluations).every(v => v !== null);
    if (allEvaluated) {
        nextBtn.disabled = false;
    }
};

correctBtn.addEventListener('click', () => {
    currentQuestionEvaluation = 'correct';
    nextBtn.disabled = false;
    correctBtn.style.border = '2px solid #fff';
    wrongBtn.style.opacity = '0.3'; correctBtn.style.opacity = '1';
    wrongBtn.style.border = 'none';
});

wrongBtn.addEventListener('click', () => {
    currentQuestionEvaluation = 'wrong';
    nextBtn.disabled = false;
    wrongBtn.style.border = '2px solid #fff';
    correctBtn.style.opacity = '0.3'; wrongBtn.style.opacity = '1';
    correctBtn.style.border = 'none';
});

nextBtn.addEventListener('click', () => {
    const qData = selectedQuestions[currentQuestionIndex];
    
    if (qData.checklist && qData.checklist.length > 0) {
        let correctCount = 0;
        let detailsText = [];
        
        qData.checklist.forEach((errorText, idx) => {
            const status = currentChecklistEvaluations[idx];
            if (status === true) correctCount++;
            detailsText.push(`   - [${status ? '✓ عرفها' : '✗ نسيها'}] ${errorText}`);
        });

        const earnedPoint = correctCount >= (qData.checklist.length / 2);
        if (earnedPoint) score++;

        interviewData.detailedAnswers.push({
            question: qData.question,
            evaluation: earnedPoint ? 'صح (طلع معظم الأخطاء) ✅' : 'غلط (معرفش الأخطاء) ❌',
            extraDetails: detailsText.join('\n')
        });
    } else {
        const isCorrect = (currentQuestionEvaluation === 'correct');
        if (isCorrect) score++;

        interviewData.detailedAnswers.push({
            question: qData.question,
            evaluation: isCorrect ? 'صح ✅' : 'غلط ❌'
        });
    }

    currentQuestionIndex++;
    showQuestion();
});

function showFinalResult() {
    interviewCard.style.display = 'none';
    resultCard.style.display = 'block';

    interviewData.correctAnswers = score;
    const successPercentage = (score / 15) * 100;
    
    if (successPercentage >= 70) {
        interviewData.status = "مقبول ✅";
        passStatus.innerText = "اللاعب مقبول في السيرفر! 🎉";
        passStatus.style.color = "#2ecc71";
    } else {
        interviewData.status = "مرفوض ❌";
        passStatus.innerText = "اللاعب مرفوض.";
        passStatus.style.color = "#e74c3c";
    }

    finalScore.innerText = `النتيجة: ${score} من أصل 15 (${successPercentage.toFixed(0)}%)`;

    let report = `==================================\n`;
    report += `📝 تقرير مقابلة رول بلاي - NEW STATE RP\n`;
    report += `==================================\n`;
    report += `👤 اسم المتقدم: ${interviewData.player}\n`;
    report += `🎮 ديسكورد ID: ${interviewData.discord}\n`;
    report += `🎂 العمر: ${interviewData.age}\n`;
    report += `📊 النتيجة الإجمالية: ${interviewData.correctAnswers} / 15\n`;
    report += `📌 الحالة النهائية: ${interviewData.status}\n`;
    report += `📝 ملاحظات اللجنة الإدارية: ${interviewData.notes || 'لا يوجد'}\n`;
    report += `----------------------------------\n`;
    report += `📋 تفاصيل تقييم الأسئلة والسيناريوهات:\n`;
    
    interviewData.detailedAnswers.forEach((item, index) => {
        report += `${index + 1}) ${item.question}\n   التقييم ➡️ [ ${item.evaluation} ]\n`;
        if (item.extraDetails) {
            report += `${item.extraDetails}\n`;
        }
    });
    report += `==================================`;

    reportTextarea.value = report;
    saveToHistoryLog(interviewData.player, interviewData.status, score);
}

copyReportBtn.addEventListener('click', () => {
    reportTextarea.select();
    document.execCommand('copy');
    alert('🚀 تم نسخ التقرير كاملاً بنجاح مع تفاصيل الأخطاء!');
});

backToMainBtn.addEventListener('click', () => {
    document.getElementById('player').value = '';
    document.getElementById('discord').value = '';
    document.getElementById('age').value = '';
    document.getElementById('adminNotes').value = '';
    resultCard.style.display = 'none';
    loginCard.style.display = 'block';
    historyCard.style.display = 'block';
    loadLogHistory();
});

function saveToHistoryLog(name, status, score) {
    let history = JSON.parse(localStorage.getItem('ns_interview_history')) || [];
    history.push({ name, status, score, date: new Date().toLocaleString('ar-EG') });
    localStorage.setItem('ns_interview_history', JSON.stringify(history));
}

function loadLogHistory() {
    let history = JSON.parse(localStorage.getItem('ns_interview_history')) || [];
    if (history.length === 0) {
        logStatus.style.display = 'block';
        logList.innerHTML = '';
    } else {
        logStatus.style.display = 'none';
        logList.innerHTML = history.map(item => `
            <li>
                <span>👤 ${item.name} (${item.score}/15)</span>
                <span style="font-weight:bold;">الحالة: ${item.status}</span>
                <small style="color: #667594; display:block;">⏰ ${item.date}</small>
            </li>
        `).join('');
    }
}

clearLogBtn.addEventListener('click', () => {
    if(confirm('هل أنت متأكد من تصفير سجل العمليات بالكامل؟')) {
        localStorage.removeItem('ns_interview_history');
        loadLogHistory();
    }
});