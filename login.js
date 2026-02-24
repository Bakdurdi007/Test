// Supabase ulanish ma'lumotlari (O'zingiznikini kiriting)
const SUPABASE_URL = 'https://wczijkqackrmzssfgdqm.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Indjemlqa3FhY2tybXpzc2ZnZHFtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE1OTk4MzksImV4cCI6MjA4NzE3NTgzOX0.ooRafiR7nR08d1f0_XEyX19AXPHRaOzjurNYw7SvZwI';
const _supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const loginForm = document.getElementById('loginForm');
const phoneInput = document.getElementById('phone');
const passwordInput = document.getElementById('password');
const errorMsgBox = document.getElementById('errorMsg');
const loginBtn = document.getElementById('loginBtn');

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Telefon raqamdagi bo'shliqlarni olib tashlaymiz (masalan kiritishda xato qilsa)
    const phoneVal = phoneInput.value.replace(/\s+/g, '');
    const passVal = passwordInput.value;

    loginBtn.disabled = true;
    loginBtn.innerText = "Tekshirilmoqda...";
    errorMsgBox.classList.add('hidden');

    // instructors jadvalidan login va parolni tekshirish
    const { data, error } = await _supabase
        .from('instructors')
        .select('id, login, password')
        .eq('login', phoneVal)
        .eq('password', passVal)
        .single(); // Faqat bitta mos keluvchini oladi

    if (error || !data) {
        // Agar ma'lumot topilmasa yoki xato bo'lsa
        errorMsgBox.innerText = "Telefon raqam yoki parol noto'g'ri!";
        errorMsgBox.classList.remove('hidden');
        loginBtn.disabled = false;
        loginBtn.innerText = "Kirish";
    } else {
        // Muvaffaqiyatli kirsa, instruktor ID'sini localStorage'ga saqlaymiz
        localStorage.setItem('instructor_id', data.id);
        window.location.href = 'instructor_panel.html';
    }
});

// Agar oldin kirgan bo'lsa, to'g'ridan-to'g'ri o'tkazish
window.onload = () => {
    const savedId = localStorage.getItem('instructor_id');
    if (savedId) {
        window.location.href = 'instructor_panel.html';
    }
}