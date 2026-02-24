// Supabase ulanish ma'lumotlari (Bu yerga loyihangiz ma'lumotlarini kiriting)
const SUPABASE_URL = 'https://wczijkqackrmzssfgdqm.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Indjemlqa3FhY2tybXpzc2ZnZHFtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE1OTk4MzksImV4cCI6MjA4NzE3NTgzOX0.ooRafiR7nR08d1f0_XEyX19AXPHRaOzjurNYw7SvZwI';
const _supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Global o'zgaruvchilar
let currentInstructorId = null;
let currentInstructorStatus = false;
let currentTicketId = null;
let html5QrcodeScanner = null;

function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
}

// Sahifa yuklanganda terni eslab qolish
function loadTheme() {
    if (localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark-mode');
    }
}

document.addEventListener("DOMContentLoaded", () => {
    loadTheme();
    checkAuth();
});

// Tizimga kirganlikni tekshirish (Endi localStorage orqali ishlaydi)
function checkAuth() {
    const savedId = localStorage.getItem('instructor_id');

    if (!savedId) {
        // Agar ID topilmasa, login sahifasiga qaytaradi
        window.location.href = 'login.html';
    } else {
        // Agar ID bo'lsa, o'zgaruvchiga olamiz va panelni ishga tushiramiz
        currentInstructorId = savedId;
        initInstructorInfo();
        initClientsTable();
        initReports();
    }
}

document.addEventListener("DOMContentLoaded", () => {
    checkAuth();
});

// DOM yuklanganda ishga tushuvchi funksiyalar
document.addEventListener("DOMContentLoaded", () => {
    initInstructorInfo();
    initClientsTable();
    initReports();
});

// 1. Insturktor ma'lumotlarini bazadan olish
async function initInstructorInfo() {
    const { data, error } = await _supabase
        .from('instructors')
        .select('full_name, status')
        .eq('id', currentInstructorId)
        .single();

    if (data) {
        document.getElementById('instructorName').innerText = data.full_name;
        currentInstructorStatus = data.status;

        const dot = document.getElementById('statusDot');
        const text = document.getElementById('statusText');

        if (data.status) {
            dot.classList.add('online');
            text.innerText = 'Online';
            initScanner(); // Agar status true bo'lsa skanerni ishga tushiramiz
        } else {
            dot.classList.remove('online');
            dot.style.backgroundColor = '#ef4444'; // Qizil rang (band)
            text.innerText = 'Band (Mashg\'ulotda)';
            showMessage('Siz hali bandsiz, iltimos dars mashg\'ulotingiz tugashini kuting.', 'error');
        }
    }
}

// 2. Tablarni almashtirish qismi
function switchTab(tabId, btnElement) {
    if(tabId === 'scannerSection' && !currentInstructorStatus) {
        // Status false bo'lganda Skaner oynasiga kirishga cheklov (ixtiyoriy, shartga asoslanib)
        showMessage('Siz hali bandsiz, dars mashg\'uloti vaqti tugashini kuting.', 'error');
    }

    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.footer-btn').forEach(btn => btn.classList.remove('active'));

    document.getElementById(tabId).classList.add('active');
    btnElement.classList.add('active');
}

// 3. QR Skanerni ishga tushirish
function initScanner() {
    if (!currentInstructorStatus) return; // Status false bo'lsa ishlamaydi

    html5QrcodeScanner = new Html5QrcodeScanner("reader", { fps: 10, qrbox: {width: 250, height: 250} }, false);
    html5QrcodeScanner.render(onScanSuccess, onScanFailure);
}

// 4. QR Kod skanerlangandan keyin bajariladigan amallar
async function onScanSuccess(decodedText, decodedResult) {
    // 1-shart tekshirildi (status). Endi kamerani to'xtatamiz
    if(html5QrcodeScanner) { html5QrcodeScanner.clear(); }

    currentTicketId = decodedText; // faraz qilamiz decodedText bu ticket ID

    // 2-shart: Ticket bazadan chaqiriladi
    const { data: ticket, error } = await _supabase
        .from('tickets')
        .select('*, centers(name)')
        .eq('id', currentTicketId)
        .single();

    if (!ticket || error) {
        showMessage("Ma'lumot topilmadi yoki tarmoq xatosi", "error");
        initScanner();
        return;
    }

    if (!ticket.is_active) {
        showMessage("Ushbu chek yaroqsiz, oldin ishlatilgan.", "error");
        initScanner();
        return;
    }

    // Shartlar bajarilsa, UI'ga ma'lumotlarni chiqaramiz
    document.getElementById('t_id').innerText = ticket.id;
    document.getElementById('t_name').innerText = ticket.full_name;
    document.getElementById('t_center').innerText = ticket.centers.name; // Center nomini bog'langan jadvaldan oldik
    document.getElementById('t_category').innerText = ticket.direction_category;
    document.getElementById('t_group').innerText = ticket.group;
    document.getElementById('t_amount').innerText = ticket.payment_amount;
    document.getElementById('t_minute').innerText = ticket.minute;
    document.getElementById('t_date').innerText = new Date(ticket.created_at).toLocaleString('uz-UZ');

    document.getElementById('ticketDetails').classList.remove('hidden');
    document.getElementById('reader-container').classList.add('hidden');
}

function onScanFailure(error) {
    // Skanerlashdagi doimiy xatoliklarni bu yerda yozib boramiz, biroq konsol to'lib ketmasligi uchun jimgina o'tkazamiz
}

function showMessage(msg, type) {
    const box = document.getElementById('messageBox');
    box.innerText = msg;
    box.className = `message-box ${type}`;
    box.classList.remove('hidden');

    setTimeout(() => { box.classList.add('hidden'); }, 4000);
}

// 5. Mashg'ulotni boshlash tugmasi
async function startLesson() {
    // Vaqtni hisoblaymiz
    const startTime = new Date();
    const minuteStr = document.getElementById('t_minute').innerText;
    const addMinutes = parseInt(minuteStr);

    const stopTime = new Date(startTime.getTime() + addMinutes * 60000); // Server vaqti qilish uchun bazaga DB timezone ketadi

    // 1. Instructors jadvalini yangilash
    await _supabase.from('instructors')
        .update({ status: false })
        .eq('id', currentInstructorId);

    // 2. Tickets jadvalini yangilash
    await _supabase.from('tickets')
        .update({
            lesson_start_time: startTime.toISOString(),
            lesson_stop_time: stopTime.toISOString(),
            is_active: false, // Endi bu chekni yana ishlata olmasligi uchun false qilamiz
            instructor_id: currentInstructorId // Qaysi instruktor o'tganini belgilash uchun
        })
        .eq('id', currentTicketId);

    // Dars boshlandi. Endi status yangilanadi va panel qayta o'qiladi.
    alert("Mashg'ulot boshlandi!");
    window.location.reload();
}

// 6. Mijozlar Ro'yxatini olib kelish
async function initClientsTable() {
    const { data, error } = await _supabase
        .from('tickets')
        .select('full_name, lesson_start_time, actual_minute')
        .eq('instructor_id', currentInstructorId)
        .order('lesson_start_time', { ascending: false });

    if (data) {
        const tbody = document.getElementById('clientsTbody');
        data.forEach((client, index) => {
            let tr = document.createElement('tr');
            let date = new Date(client.lesson_start_time).toLocaleDateString('uz-UZ');

            tr.innerHTML = `
                <td>${index + 1}</td>
                <td>${client.full_name || 'Noma\'lum'}</td>
                <td>${date}</td>
                <td>${client.actual_minute || 0} min</td>
            `;
            tbody.appendChild(tr);
        });
    }
}

// 7. Hisobot ma'lumotlarini olish
async function initReports() {
    const { data, error } = await _supabase
        .from('reports')
        .select('*')
        .eq('instructor_id', currentInstructorId)
        .single();

    if(data) {
        // Kunlik
        document.getElementById('r_d_min').innerText = `${data.daily_minute || 0} min`;
        document.getElementById('r_d_money').innerText = `${Math.round(data.daily_money || 0)} so'm`;
        // Haftalik
        document.getElementById('r_w_min').innerText = `${data.weekly_minute || 0} min`;
        document.getElementById('r_w_money').innerText = `${Math.round(data.weekly_money || 0)} so'm`;
        // Oylik
        document.getElementById('r_m_min').innerText = `${data.monthly_minute || 0} min`;
        document.getElementById('r_m_money').innerText = `${Math.round(data.monthly_money || 0)} so'm`;
        // Yillik
        document.getElementById('r_a_min').innerText = `${data.annual_minute || 0} min`;
        document.getElementById('r_a_money').innerText = `${Math.round(data.annual_money || 0)} so'm`;
        // Keshbek
        document.getElementById('r_cashback').innerText = `${Math.round(data.cashback_money || 0)} so'm`;
    }
}

// (MA'LUMOT UCHUN) Dars tugallanganda bazani hisoblash logikasi
// Bu logika backend yoki Edge Function'da bo'lishi kerak. Tushunish uchun JavaScript ko'rinishida yozib berdim.
async function calculateFinishedLesson(ticketId) {
    // 1. O'tilgan darsni olish
    const { data: ticket } = await _supabase.from('tickets').select('*').eq('id', ticketId).single();

    const start = new Date(ticket.lesson_start_time);
    const stop = new Date(ticket.lesson_stop_time); // yoki admin to'xtatgan vaqt (hozirgi)
    const actual_minute = Math.round((stop - start) / 60000);

    // actual_minutni update qilamiz
    await _supabase.from('tickets').update({ actual_minute: actual_minute }).eq('id', ticketId);

    // 2. Instructor hisobotini (reports) olamiz
    const { data: report } = await _supabase.from('reports').select('*').eq('instructor_id', ticket.instructor_id).single();

    // Minutlarni qo'shib borish
    let m_minute = (report.monthly_minute || 0) + actual_minute;

    // Delta (Oyiga 12000 daqiqadan oshsa 45000)
    let delta = (m_minute > 12000) ? 45000 : 40000;

    let d_minute = (report.daily_minute || 0) + actual_minute;
    let w_minute = (report.weekly_minute || 0) + actual_minute;
    let a_minute = (report.annual_minute || 0) + actual_minute;

    // Pullarni hisoblash
    let d_money = delta * (d_minute / 60);
    let w_money = delta * (w_minute / 60);
    let m_money = delta * (m_minute / 60);
    let a_money = delta * (a_minute / 60);

    // Cashback hisoblash
    let cb_money = (report.cashback_money || 0) + (ticket.payment_amount * 0.01);

    // Bazaga yangilangan qiymatni qayta yozamiz
    await _supabase.from('reports').update({
        daily_minute: d_minute, weekly_minute: w_minute, monthly_minute: m_minute, annual_minute: a_minute,
        daily_money: d_money, weekly_money: w_money, monthly_money: m_money, annual_money: a_money,
        cashback_money: cb_money
    }).eq('instructor_id', ticket.instructor_id);
}

// 8. DARS TUGAGANDA HISOB-KITOB QILISH (RPC ULANISHI)
// Bu funksiyani dars vaqti tugagach yoki admin "To'xtatish" bosganda ishlating.
async function stopLessonAndCalculate(ticketId) {
    try {
        const { error } = await _supabase.rpc('calculate_finished_lesson', {
            p_ticket_id: parseInt(ticketId)
        });
        if (error) throw error;
        await _supabase.from('instructors')
            .update({ status: true })
            .eq('id', currentInstructorId);
        alert("Mashg'ulot tugadi va hisobotlar yangilandi!");
        window.location.reload(); // Ma'lumotlar yangilanishi uchun sahifani yangilaymiz
    } catch (err) {
        console.error("Hisob-kitobda xatolik:", err);
        showMessage("Server xatosi yuz berdi!", "error");
    }
}

// Chiqish tugmasi uchun funksiyani ham yangilaymiz
function logout() {
    localStorage.removeItem('instructor_id'); // Xotiradan tozalaymiz
    window.location.href = 'login.html';
}