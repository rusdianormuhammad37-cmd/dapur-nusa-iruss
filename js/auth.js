const daftarBagian = {
  owner: {
    nama: 'Pemilik Usaha',
    role: 'owner',
    roleLabel: 'Executive Monitoring',
    avatar: '👑'
  },
  akuntansi: {
    nama: 'Staf Akuntansi',
    role: 'akuntansi',
    roleLabel: 'Kalkulasi Biaya & Pelaporan',
    avatar: '📒'
  },
  operasional: {
    nama: 'Staf Operasional',
    role: 'operasional',
    roleLabel: 'Menu & Resep Standar',
    avatar: '📋'
  },
  dapur: {
    nama: 'Bagian Persediaan',
    role: 'dapur',
    roleLabel: 'Gudang & Fisik Bahan',
    avatar: '📦'
  },
  kasir: {
    nama: 'Staf Kasir',
    role: 'kasir',
    roleLabel: 'Point of Sale (POS)',
    avatar: '🛒'
  }
};

function escAuthHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInisialPerusahaan(nama) {
  const kata = String(nama || '').trim().split(/\s+/).filter(Boolean);
  if (kata.length === 0) return 'UM';
  if (kata.length === 1) return kata[0].slice(0, 2).toUpperCase();
  return (kata[0][0] + kata[1][0]).toUpperCase();
}

function getSession() {
  try {
    return JSON.parse(sessionStorage.getItem(APP_SESSION_KEY));
  } catch (err) {
    return null;
  }
}

function saveSession(session) {
  sessionStorage.setItem(APP_SESSION_KEY, JSON.stringify(session));
}

function togglePasswordVisibility(inputId = 'login-password') {
  const input = document.getElementById(inputId);
  if (!input) return;
  input.type = input.type === 'password' ? 'text' : 'password';
}

function switchAuthTab(mode) {
  const formLogin = document.getElementById('form-app-login');
  const formReg = document.getElementById('form-app-register');
  const tabLogin = document.getElementById('tab-auth-login');
  const tabReg = document.getElementById('tab-auth-register');

  if (!formLogin || !formReg) return;
  const isLogin = mode === 'login';
  formLogin.style.display = isLogin ? 'block' : 'none';
  formReg.style.display = isLogin ? 'none' : 'block';
  tabLogin?.classList.toggle('active', isLogin);
  tabReg?.classList.toggle('active', !isLogin);
}

function isiAkunAppDemo() {
  switchAuthTab('login');
  const userEl = document.getElementById('login-username');
  const passEl = document.getElementById('login-password');
  if (userEl) userEl.value = 'admin';
  if (passEl) passEl.value = 'admin123';
}

function tampilkanStepLogin(step) {
  const loginScreen = document.getElementById('login-screen');
  if (loginScreen) loginScreen.style.display = 'flex';
  if (step !== 3) tutupModalKodeBagian();

  [1, 2, 3].forEach(num => {
    const panel = document.getElementById(`auth-step-${num}`);
    const ind = document.getElementById(`step-ind-${num}`);
    const isCurrent = num === step;
    if (panel) {
      panel.classList.toggle('active', isCurrent);
      panel.style.display = isCurrent ? 'block' : 'none';
    }
    if (ind) {
      ind.classList.toggle('active', isCurrent);
      ind.classList.toggle('done', num < step);
    }
  });

  const line1 = document.getElementById('step-line-1');
  const line2 = document.getElementById('step-line-2');
  if (line1) line1.classList.toggle('done', step > 1);
  if (line2) line2.classList.toggle('done', step > 2);

  const heroTitle = document.getElementById('gateway-hero-title');
  const heroDesc = document.getElementById('gateway-hero-desc');
  if (heroTitle && heroDesc) {
    heroTitle.innerHTML = 'Selamat Datang di <span class="hero-accent">NusaBiz UMKM</span>';
    if (step === 1) {
      heroDesc.textContent = 'Aplikasi terpadu untuk membantu pelaku UMKM mencatat transaksi kasir, mengatur stok dan HPP, sampai menyusun laporan keuangan otomatis sesuai standar SAK EMKM.';
    } else if (step === 2) {
      heroDesc.textContent = 'Pilih usaha yang mau dikelola atau tambahkan usaha baru. Setiap perusahaan punya kasir, stok, resep HPP, dan laporan keuangan yang terpisah aman.';
    } else {
      heroDesc.textContent = 'Pilih bagian Owner, Akuntansi, Operasional, Persediaan, atau Kasir supaya tampilan menu dan hak akses langsung menyesuaikan tugas harian masing-masing divisi.';
    }
  }
}

function prosesLoginApp(e) {
  e.preventDefault();
  const userInput = document.getElementById('login-username').value.trim().toLowerCase();
  const passInput = document.getElementById('login-password').value;

  const accounts = loadAppAccounts();
  const cocok = accounts.find(
    a => String(a.username || '').toLowerCase() === userInput && a.password === passInput
  );

  if (!cocok) {
    showNotif('Username atau kata sandi akun UMKM nggak sesuai.', 'error', 'Gagal Masuk');
    return;
  }

  saveSession({
    appUser: { username: cocok.username, nama: cocok.nama },
    companyId: null,
    role: null
  });

  e.target.reset();
  bukaStepPerusahaan(cocok);
  showNotif(`Selamat datang, ${cocok.nama}!`, 'success', 'Berhasil Masuk');
}

function prosesDaftarApp(e) {
  e.preventDefault();
  const nama = document.getElementById('reg-nama').value.trim();
  const username = document.getElementById('reg-username').value.trim().toLowerCase();
  const password = document.getElementById('reg-password').value;
  const confirmPass = document.getElementById('reg-password-confirm').value;

  if (username.length < 3 || /\s/.test(username)) {
    showNotif('Username minimal 3 karakter dan nggak boleh pakai spasi.', 'warning', 'Username Kurang Pas');
    return;
  }
  if (password.length < 4) {
    showNotif('Kata sandi minimal 4 karakter.', 'warning', 'Sandi Terlalu Pendek');
    return;
  }
  if (password !== confirmPass) {
    showNotif('Konfirmasi kata sandi nggak cocok.', 'warning', 'Sandi Berbeda');
    return;
  }

  const accounts = loadAppAccounts();
  if (accounts.some(a => String(a.username || '').toLowerCase() === username)) {
    showNotif(`Username "${username}" udah dipakai akun lain.`, 'warning', 'Username Duplikat');
    return;
  }

  const akunBaru = { username, password, nama };
  accounts.push(akunBaru);
  saveAppAccounts(accounts);

  saveSession({
    appUser: { username: akunBaru.username, nama: akunBaru.nama },
    companyId: null,
    role: null
  });

  e.target.reset();
  bukaStepPerusahaan(akunBaru);
  toggleFormPerusahaanBaru(true);
  showNotif('Akun UMKM berhasil dibuat. Tambahin perusahaan pertamamu yuk!', 'success', 'Pendaftaran Berhasil');
}

function getPerusahaanMilikUser(username) {
  return loadAppCompanies().filter(c => c.ownerUsername === username);
}

function bukaStepPerusahaan(appUser) {
  const greet = document.getElementById('step2-user-greeting');
  if (greet) {
    greet.textContent = `Halo ${appUser.nama}, pilih usaha yang mau dibuka atau bikin perusahaan baru`;
  }
  renderDaftarPerusahaan();
  const list = getPerusahaanMilikUser(appUser.username);
  toggleFormPerusahaanBaru(list.length === 0);
  tampilkanStepLogin(2);
}

function renderDaftarPerusahaan() {
  const session = getSession();
  const container = document.getElementById('company-list-container');
  if (!session?.appUser || !container) return;

  const list = getPerusahaanMilikUser(session.appUser.username);
  if (list.length === 0) {
    container.innerHTML = `
      <div class="company-empty-state">
        Belum ada perusahaan di akun ini. Isi form di bawah untuk bikin usaha pertamamu.
      </div>
    `;
    return;
  }

  container.innerHTML = list.map(co => {
    let kas = Number(co.modalAwal) || 0;
    let totalTrx = 0;
    try {
      const savedDb = JSON.parse(localStorage.getItem(co.dbKey));
      if (savedDb) {
        kas = Number(savedDb.kas) || 0;
        totalTrx = Array.isArray(savedDb.penjualan) ? savedDb.penjualan.length : 0;
      }
    } catch (err) {}

    const bisaHapus = list.length > 1;
    const isAktif = session.companyId === co.id;

    return `
      <div class="company-card ${isAktif ? 'is-current' : ''}" onclick="pilihPerusahaan('${escAuthHtml(co.id)}')">
        <div class="company-card-logo">${escAuthHtml(getInisialPerusahaan(co.namaUsaha))}</div>
        <div class="company-card-info">
          <strong>${escAuthHtml(co.namaUsaha)}</strong>
          <span>${escAuthHtml(co.jenisUsaha || 'UMKM')}${co.alamatUsaha ? ' • ' + escAuthHtml(co.alamatUsaha) : ''}</span>
          <div class="company-card-meta">
            <span>Kas: <b>${formatRp(kas)}</b></span>
            <span>${totalTrx} transaksi</span>
          </div>
        </div>
        <div class="company-card-actions">
          ${bisaHapus ? `<button type="button" class="company-del-btn" onclick="hapusPerusahaan('${escAuthHtml(co.id)}', event)" title="Hapus Perusahaan">✕</button>` : ''}
          <span class="company-arrow">→</span>
        </div>
      </div>
    `;
  }).join('');
}

function toggleFormPerusahaanBaru(show) {
  const form = document.getElementById('form-add-company');
  const btn = document.getElementById('btn-toggle-add-company');
  if (!form || !btn) return;
  form.style.display = show ? 'block' : 'none';
  btn.style.display = show ? 'none' : 'block';
  if (show) {
    document.getElementById('new-co-nama')?.focus();
  } else {
    form.reset();
  }
}

function simpanPerusahaanBaru(e) {
  e.preventDefault();
  const session = getSession();
  if (!session?.appUser) return;

  const namaUsaha = document.getElementById('new-co-nama').value.trim();
  const jenisUsaha = document.getElementById('new-co-jenis').value.trim() || 'UMKM';
  const alamatUsaha = document.getElementById('new-co-alamat').value.trim();
  const modalAwal = Math.max(0, parseFloat(document.getElementById('new-co-modal').value) || 0);

  if (!namaUsaha) {
    showNotif('Nama perusahaan wajib diisi.', 'warning', 'Data Belum Lengkap');
    return;
  }

  const allCompanies = loadAppCompanies();
  const duplikat = allCompanies.some(
    c => c.ownerUsername === session.appUser.username && c.namaUsaha.toLowerCase() === namaUsaha.toLowerCase()
  );
  if (duplikat) {
    showNotif(`Perusahaan "${namaUsaha}" udah ada di daftar kamu.`, 'warning', 'Nama Sudah Dipakai');
    return;
  }

  const id = `co_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const coBaru = {
    id,
    ownerUsername: session.appUser.username,
    namaUsaha,
    jenisUsaha,
    alamatUsaha,
    modalAwal,
    dbKey: `umkmDB_${id}`,
    isDefaultSeed: false,
    createdAt: new Date().toISOString()
  };

  const dataBaru = buatDataKosongPerusahaan(namaUsaha, jenisUsaha, alamatUsaha, modalAwal);
  localStorage.setItem(coBaru.dbKey, JSON.stringify(dataBaru));

  allCompanies.push(coBaru);
  saveAppCompanies(allCompanies);

  toggleFormPerusahaanBaru(false);
  renderDaftarPerusahaan();
  showNotif(`Perusahaan "${namaUsaha}" berhasil ditambahin.`, 'success', 'Perusahaan Baru Siap');
}

function hapusPerusahaan(companyId, event) {
  event.stopPropagation();
  const session = getSession();
  if (!session?.appUser) return;

  const milikUser = getPerusahaanMilikUser(session.appUser.username);
  if (milikUser.length <= 1) {
    showNotif('Minimal harus tersisa 1 perusahaan di akun ini.', 'warning', 'Nggak Bisa Dihapus');
    return;
  }

  const target = getCompanyById(companyId);
  if (!target) return;

  showConfirm(
    `Hapus "${target.namaUsaha}"?`,
    'Semua data stok, menu, jurnal, dan transaksi perusahaan ini bakal ikut terhapus.',
    () => {
      localStorage.removeItem(target.dbKey);
      const sisa = loadAppCompanies().filter(c => c.id !== companyId);
      saveAppCompanies(sisa);

      if (session.companyId === companyId) {
        session.companyId = null;
        session.role = null;
        saveSession(session);
      }
      renderDaftarPerusahaan();
      showNotif(`Perusahaan "${target.namaUsaha}" udah dihapus.`, 'success', 'Perusahaan Dihapus');
    }
  );
}

function resetStateWorkspace() {
  if (typeof cart !== 'undefined') cart = [];
  if (typeof batalEditMenu === 'function') batalEditMenu();
  if (typeof batalEditHpp === 'function') batalEditHpp();
  const posBayar = document.getElementById('pos-bayar');
  if (posBayar) posBayar.value = '';
  const filterBB = document.getElementById('filter-akun-bb');
  if (filterBB) filterBB.value = 'ALL';
  if (typeof tutupModalStruk === 'function') tutupModalStruk();
  if (typeof tutupModalEditBahan === 'function') tutupModalEditBahan();
  if (typeof tutupModalTanggalTrx === 'function') tutupModalTanggalTrx();
  if (typeof tutupModalKodeBagian === 'function') tutupModalKodeBagian();
  if (typeof resetPeriodeFilter === 'function') resetPeriodeFilter();
}

function pilihPerusahaan(companyId) {
  const session = getSession();
  const co = getCompanyById(companyId);
  if (!session?.appUser || !co) return;

  resetStateWorkspace();
  loadCompanyDB(companyId);

  session.companyId = companyId;
  session.role = null;
  saveSession(session);

  const logoEl = document.getElementById('step3-company-logo');
  const nameEl = document.getElementById('step3-company-name');
  const typeEl = document.getElementById('step3-company-type');
  if (logoEl) logoEl.textContent = getInisialPerusahaan(db.settings?.namaUsaha || co.namaUsaha);
  if (nameEl) nameEl.textContent = db.settings?.namaUsaha || co.namaUsaha;
  if (typeEl) typeEl.textContent = db.settings?.jenisUsaha || co.jenisUsaha || 'UMKM';

  tampilkanStepLogin(3);
}

let pendingRoleSelection = null;

function getRoleCodesForActiveCompany() {
  const fallback = typeof defaultRoleCodesBase !== 'undefined'
    ? { ...defaultRoleCodesBase }
    : { owner: '0000', akuntansi: '1111', operasional: '4444', dapur: '2222', kasir: '3333' };
  const session = getSession();
  if (!session?.companyId) return fallback;

  const co = getCompanyById(session.companyId);
  if (!co) return fallback;

  try {
    const saved = JSON.parse(localStorage.getItem(co.dbKey));
    const rc = saved?.settings?.roleCodes || {};
    const merged = { ...fallback };
    Object.keys(fallback).forEach(k => {
      const val = String(rc[k] ?? '').trim();
      if (val) merged[k] = val;
    });
    return merged;
  } catch (err) {
    return fallback;
  }
}

function pilihBagian(role) {
  const session = getSession();
  if (!session?.appUser || !session?.companyId || !daftarBagian[role]) return;

  pendingRoleSelection = role;
  const bagian = daftarBagian[role];
  const titleEl = document.getElementById('role-code-title');
  const descEl = document.getElementById('role-code-desc');
  const inputEl = document.getElementById('input-role-code');
  const modalEl = document.getElementById('modal-role-code');

  if (titleEl) titleEl.textContent = `Kode Masuk: ${bagian.nama}`;
  if (descEl) descEl.textContent = 'Masukkan kode khusus yang telah ditetapkan Owner untuk bagian ini.';
  if (inputEl) {
    inputEl.value = '';
    setTimeout(() => inputEl.focus(), 50);
  }
  if (modalEl) modalEl.style.display = 'flex';
}

function tutupModalKodeBagian() {
  pendingRoleSelection = null;
  const inputEl = document.getElementById('input-role-code');
  if (inputEl) inputEl.value = '';
  const modalEl = document.getElementById('modal-role-code');
  if (modalEl) modalEl.style.display = 'none';
}

function submitKodeBagian(e) {
  e.preventDefault();
  const role = pendingRoleSelection;
  const session = getSession();
  if (!role || !session?.appUser || !session?.companyId) return;

  const inputCode = (document.getElementById('input-role-code')?.value || '').trim();
  const codes = getRoleCodesForActiveCompany();
  const expectedCode = String(codes[role] || '').trim();

  if (inputCode !== expectedCode) {
    showNotif('Kode akses bagian tidak sesuai dengan pengaturan Owner.', 'error', 'Kode Salah');
    return;
  }

  tutupModalKodeBagian();
  session.role = role;
  saveSession(session);
  terapkanSesiLengkap(session);
}

function terapkanSesiLengkap(session) {
  const co = getCompanyById(session.companyId);
  const bagian = daftarBagian[session.role];
  if (!co || !bagian) return;

  loadCompanyDB(co.id);

  const loginScreen = document.getElementById('login-screen');
  if (loginScreen) loginScreen.style.display = 'none';

  const avatarEl = document.getElementById('user-avatar-badge');
  const nameEl = document.getElementById('active-user-name');
  const roleLabelEl = document.getElementById('active-user-role-label');
  const companyLabelEl = document.getElementById('active-company-label');

  if (avatarEl) {
    avatarEl.className = `user-avatar-pin is-${bagian.role}`;
    avatarEl.innerHTML = typeof getRoleIconSvg === 'function'
      ? getRoleIconSvg(bagian.role, 'pin')
      : bagian.avatar;
  }
  if (nameEl) nameEl.textContent = bagian.nama;
  if (roleLabelEl) roleLabelEl.textContent = bagian.roleLabel;
  if (companyLabelEl) companyLabelEl.textContent = db.settings?.namaUsaha || co.namaUsaha;

  gantiPeran(bagian.role);
  renderAllModules();
}

function kembaliKePilihPerusahaan() {
  const session = getSession();
  if (!session?.appUser) {
    tampilkanStepLogin(1);
    return;
  }
  bukaStepPerusahaan(session.appUser);
}

function bukaGantiPerusahaan() {
  const session = getSession();
  if (!session?.appUser) return;
  bukaStepPerusahaan(session.appUser);
}

function bukaGantiBagian() {
  const session = getSession();
  if (!session?.appUser || !session?.companyId) {
    tampilkanStepLogin(1);
    return;
  }
  pilihPerusahaan(session.companyId);
}

function kembaliKeLoginApp() {
  sessionStorage.removeItem(APP_SESSION_KEY);
  sessionStorage.removeItem('dapurNusaSession');
  resetStateWorkspace();
  switchAuthTab('login');
  tampilkanStepLogin(1);
  showNotif('Kamu udah kembali ke halaman login akun UMKM.', 'success', 'Keluar Akun');
}

function prosesLogout() {
  const session = getSession();
  if (!session) {
    tampilkanStepLogin(1);
    return;
  }

  showConfirm(
    'Keluar dari Akun UMKM?',
    'Sesi aplikasi bakal diakhiri dan kamu bakal balik ke halaman login awal.',
    () => {
      sessionStorage.removeItem(APP_SESSION_KEY);
      sessionStorage.removeItem('dapurNusaSession');
      resetStateWorkspace();
      switchAuthTab('login');
      tampilkanStepLogin(1);
      showNotif('Kamu udah berhasil keluar dari akun UMKM.', 'success', 'Logout Berhasil');
    }
  );
}

document.addEventListener('DOMContentLoaded', () => {
  const session = getSession();
  if (!session?.appUser) {
    tampilkanStepLogin(1);
    return;
  }

  if (!session.companyId || !getCompanyById(session.companyId)) {
    bukaStepPerusahaan(session.appUser);
    return;
  }

  if (!session.role || !daftarBagian[session.role]) {
    pilihPerusahaan(session.companyId);
    return;
  }

  terapkanSesiLengkap(session);
});