const daftarPengguna = [
  {
    username: 'owner',
    password: 'owner123',
    nama: 'Pemilik Usaha',
    role: 'owner',
    roleLabel: 'Executive Monitoring',
    avatar: '👑'
  },
  {
    username: 'akuntansi',
    password: 'akun123',
    nama: 'Staf Akuntansi',
    role: 'akuntansi',
    roleLabel: 'Pembukuan & Pelaporan',
    avatar: '📒'
  },
  {
    username: 'kasir',
    password: 'kasir123',
    nama: 'Kasir Front-Office',
    role: 'kasir',
    roleLabel: 'Point of Sale (POS)',
    avatar: '🛒'
  },
  {
    username: 'dapur',
    password: 'gudang123',
    nama: 'Admin Gudang & Dapur',
    role: 'dapur',
    roleLabel: 'Inventory & Costing',
    avatar: '📦'
  }
];

function isiAkunDemo(username, password) {
  document.getElementById('login-username').value = username;
  document.getElementById('login-password').value = password;
}

function togglePasswordVisibility() {
  const input = document.getElementById('login-password');
  input.type = input.type === 'password' ? 'text' : 'password';
}

function prosesLogin(e) {
  e.preventDefault();
  const userInput = document.getElementById('login-username').value.trim().toLowerCase();
  const passInput = document.getElementById('login-password').value;

  const userCocok = daftarPengguna.find(
    u => u.username === userInput && u.password === passInput
  );

  if (!userCocok) {
    showNotif('Username atau kata sandi tidak sesuai. Silakan periksa kembali.', 'error', 'Autentikasi Gagal');
    return;
  }

  sessionStorage.setItem('dapurNusaSession', JSON.stringify(userCocok));
  terapkanSesiPengguna(userCocok);
  e.target.reset();
}

function terapkanSesiPengguna(user) {
  const loginScreen = document.getElementById('login-screen');
  if (loginScreen) loginScreen.style.display = 'none';

  const avatarEl = document.getElementById('user-avatar-badge');
  const nameEl = document.getElementById('active-user-name');
  const roleLabelEl = document.getElementById('active-user-role-label');

  if (avatarEl) avatarEl.textContent = user.avatar;
  if (nameEl) nameEl.textContent = user.nama;
  if (roleLabelEl) roleLabelEl.textContent = user.roleLabel;

  gantiPeran(user.role);
}

function prosesLogout() {
  showConfirm(
    'Keluar dari Sistem?',
    'Sesi Anda akan diakhiri dan Anda harus masuk kembali untuk mengakses aplikasi.',
    () => {
      sessionStorage.removeItem('dapurNusaSession');
      const loginScreen = document.getElementById('login-screen');
      if (loginScreen) loginScreen.style.display = 'flex';
      showNotif('Anda telah berhasil keluar dari sistem.', 'success', 'Logout Berhasil');
    }
  );
}

document.addEventListener('DOMContentLoaded', () => {
  const savedSession = sessionStorage.getItem('dapurNusaSession');
  if (savedSession) {
    try {
      const user = JSON.parse(savedSession);
      terapkanSesiPengguna(user);
    } catch (err) {
      sessionStorage.removeItem('dapurNusaSession');
    }
  } else {
    const loginScreen = document.getElementById('login-screen');
    if (loginScreen) loginScreen.style.display = 'flex';
  }
});