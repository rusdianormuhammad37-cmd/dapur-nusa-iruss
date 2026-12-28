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

let _sedangSimpanPerusahaan = false;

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
  document.documentElement.classList.remove('has-active-session');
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

async function prosesLoginApp(e) {
  e.preventDefault();
  const userInput = document.getElementById('login-username').value.trim().toLowerCase();
  const passInput = document.getElementById('login-password').value;

  if (!isSupabaseMode()) {
    const accounts = loadAppAccounts();
    const cocok = accounts.find(a => String(a.username || '').toLowerCase() === userInput && a.password === passInput);
    if (!cocok) {
      showNotif('Username atau kata sandi akun UMKM nggak sesuai.', 'error', 'Gagal Masuk');
      return;
    }
    saveSession({ appUser: { username: cocok.username, nama: cocok.nama }, companyId: null, role: null });
    e.target.reset();
    bukaStepPerusahaan(cocok);
    return;
  }

  const { data, error } = await window.sbClient.auth.signInWithPassword({
    email: toSupabaseEmail(userInput),
    password: passInput
  });

  if (error || !data?.user) {
    showNotif(error?.message || 'Username/email atau kata sandi tidak sesuai.', 'error', 'Gagal Masuk');
    return;
  }

  let { data: prof } = await window.sbClient
    .from('profiles')
    .select('username, nama')
    .eq('id', data.user.id)
    .maybeSingle();

  const metaUsername = data.user.user_metadata?.username || userInput;
  const metaNama = data.user.user_metadata?.nama || userInput;

  // Lengkapi profil otomatis jika sebelumnya tertahan verifikasi email saat daftar
  if (!prof) {
    const { error: upsertProfErr } = await window.sbClient.from('profiles').upsert({
      id: data.user.id,
      username: metaUsername,
      nama: metaNama
    });
    if (upsertProfErr) {
      console.error('[Supabase] Gagal melengkapi profil:', upsertProfErr);
    }
    prof = { username: metaUsername, nama: metaNama };
  }

  const appUser = {
    id: data.user.id,
    username: prof.username || metaUsername,
    nama: prof.nama || metaNama
  };

  saveSession({ appUser, companyId: null, role: null });
  await muatCompaniesDariSupabase();
  e.target.reset();
  bukaStepPerusahaan(appUser);
  showNotif(`Selamat datang, ${appUser.nama}!`, 'success', 'Berhasil Masuk');
}

async function prosesDaftarApp(e) {
  e.preventDefault();
  const nama = document.getElementById('reg-nama').value.trim();
  const username = document.getElementById('reg-username').value.trim().toLowerCase();
  const password = document.getElementById('reg-password').value;
  const confirmPass = document.getElementById('reg-password-confirm').value;

  if (username.length < 3 || /\s/.test(username)) {
    showNotif('Username minimal 3 karakter dan tidak boleh pakai spasi.', 'warning', 'Username Kurang Pas');
    return;
  }
  if (password.length < 6) {
    showNotif('Kata sandi minimal 6 karakter.', 'warning', 'Sandi Terlalu Pendek');
    return;
  }
  if (password !== confirmPass) {
    showNotif('Konfirmasi kata sandi tidak cocok.', 'warning', 'Sandi Berbeda');
    return;
  }

  if (!isSupabaseMode()) {
    const accounts = loadAppAccounts();
    if (accounts.some(a => String(a.username || '').toLowerCase() === username)) {
      showNotif(`Username "${username}" sudah dipakai akun lain.`, 'warning', 'Username Duplikat');
      return;
    }
    const akunBaru = { username, password, nama };
    accounts.push(akunBaru);
    saveAppAccounts(accounts);
    saveSession({ appUser: { username, nama }, companyId: null, role: null });
    e.target.reset();
    bukaStepPerusahaan(akunBaru);
    toggleFormPerusahaanBaru(true);
    return;
  }

  const { data, error } = await window.sbClient.auth.signUp({
    email: toSupabaseEmail(username),
    password,
    options: {
      data: { username, nama }
    }
  });

  if (error || !data?.user) {
    showNotif(error?.message || 'Pendaftaran gagal.', 'error', 'Gagal Daftar');
    return;
  }

  // Jika konfirmasi email aktif di Supabase, session belum tersedia sampai user klik link email
  if (!data.session) {
    e.target.reset();
    switchAuthTab('login');
    showNotif(
      'Akun dibuat! Silakan konfirmasi email terlebih dahulu lalu masuk lewat tab Masuk.',
      'success',
      'Cek Email Konfirmasi'
    );
    return;
  }

  const { error: profErr } = await window.sbClient.from('profiles').upsert({
    id: data.user.id,
    username,
    nama
  });
  if (profErr) {
    console.error('[Supabase] Gagal menyimpan profil:', profErr);
  }

  const appUser = { id: data.user.id, username, nama };
  saveSession({ appUser, companyId: null, role: null });
  await muatCompaniesDariSupabase();
  e.target.reset();
  bukaStepPerusahaan(appUser);
  toggleFormPerusahaanBaru(true);
  showNotif('Akun berhasil dibuat di cloud. Silakan tambahkan usaha pertamamu.', 'success', 'Pendaftaran Berhasil');
}

function getPerusahaanMilikUser(appUserOrUsername) {
  if (isSupabaseMode()) {
    const list = getCloudCompaniesCache();
    const userId = typeof appUserOrUsername === 'object' ? appUserOrUsername?.id : null;
    if (!userId) return list;
    return list.filter(c => !c.ownerUserId || c.ownerUserId === userId);
  }
  const username = typeof appUserOrUsername === 'object'
    ? appUserOrUsername?.username
    : appUserOrUsername;
  return loadAppCompanies().filter(c => c.ownerUsername === username);
}

function bukaStepPerusahaan(appUser) {
  const greet = document.getElementById('step2-user-greeting');
  if (greet) {
    greet.textContent = `Halo ${appUser.nama}, pilih usaha yang mau dibuka atau bikin perusahaan baru`;
  }
  renderDaftarPerusahaan();
  const list = getPerusahaanMilikUser(appUser);
  toggleFormPerusahaanBaru(list.length === 0);
  tampilkanStepLogin(2);
}

function renderDaftarPerusahaan() {
  const session = getSession();
  const container = document.getElementById('company-list-container');
  if (!session?.appUser || !container) return;

  const list = getPerusahaanMilikUser(session.appUser);
  if (list.length === 0) {
    container.innerHTML = `
      <div class="company-empty-state">
        Belum ada perusahaan di akun ini. Isi form di bawah untuk bikin usaha pertamamu.
      </div>
    `;
    return;
  }

  container.innerHTML = list.map(co => {
    let kas = typeof co.kasCloud === 'number' ? co.kasCloud : (Number(co.modalAwal) || 0);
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

async function simpanPerusahaanBaru(e) {
  e.preventDefault();
  if (_sedangSimpanPerusahaan) return;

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

  const submitBtn = e.submitter || e.target.querySelector('button[type="submit"]');
  const originalLabel = submitBtn ? submitBtn.textContent : '';
  _sedangSimpanPerusahaan = true;
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Menyimpan...';
  }

  try {
    const id = `co_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const dataBaru = buatDataKosongPerusahaan(namaUsaha, jenisUsaha, alamatUsaha, modalAwal);

    if (isSupabaseMode()) {
      const { data: authData, error: authErr } = await window.sbClient.auth.getUser();
      const user = authData?.user;
      if (authErr || !user) {
        showNotif(
          authErr?.message || 'Sesi login server tidak ditemukan. Silakan masuk ulang.',
          'error',
          'Sesi Berakhir'
        );
        return;
      }

      const { error } = await window.sbClient.from('companies').insert({
        id,
        owner_user_id: user.id,
        nama_usaha: namaUsaha,
        jenis_usaha: jenisUsaha,
        alamat_usaha: alamatUsaha,
        modal_awal: modalAwal,
        kas: modalAwal,
        catatan_struk: `Terima kasih telah berbelanja di ${namaUsaha}!`,
        is_default_seed: false
      });

      if (error) {
        showNotif(`Gagal membuat usaha: ${error.message}`, 'error', 'Gagal');
        return;
      }

      // Salin settings agar dataBaru.settings.roleCodes tidak ikut terhapus
      const payload = {
        ...dataBaru,
        settings: { ...dataBaru.settings }
      };
      delete payload.settings.roleCodes;

      const { error: errSaveDb } = await window.sbClient.rpc('save_company_db', {
        p_company_id: id,
        p_payload: payload
      });
      if (errSaveDb) {
        console.error('[Supabase] Gagal save_company_db awal:', errSaveDb);
      }

      const { error: errSetPin } = await window.sbClient.rpc('set_company_role_codes', {
        p_company_id: id,
        p_codes: defaultRoleCodesBase
      });
      if (errSetPin) {
        console.error('[Supabase] Gagal set_company_role_codes awal:', errSetPin);
      }

      localStorage.setItem(`umkmDB_${id}`, JSON.stringify(dataBaru));
      const loadedList = await muatCompaniesDariSupabase();

      toggleFormPerusahaanBaru(false);
      renderDaftarPerusahaan();

      if (!loadedList.some(c => c.id === id)) {
        showNotif(
          'Data usaha sudah terkirim, tetapi belum terbaca kembali. Cek policy SELECT (RLS) tabel companies di Supabase.',
          'warning',
          'Perlu Cek RLS'
        );
      } else if (errSaveDb || errSetPin) {
        const detailErr = [
          errSaveDb ? `save_company_db: ${errSaveDb.message}` : '',
          errSetPin ? `set_company_role_codes: ${errSetPin.message}` : ''
        ].filter(Boolean).join(' | ');
        showNotif(
          `Usaha "${namaUsaha}" dibuat, tetapi sinkronisasi awal gagal (${detailErr}).`,
          'warning',
          'Sinkronisasi Awal Gagal'
        );
      } else {
        showNotif(`Perusahaan "${namaUsaha}" berhasil dibuat di server.`, 'success', 'Perusahaan Baru Siap');
      }
    } else {
      const allCompanies = loadAppCompanies();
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
      localStorage.setItem(coBaru.dbKey, JSON.stringify(dataBaru));
      allCompanies.push(coBaru);
      saveAppCompanies(allCompanies);

      toggleFormPerusahaanBaru(false);
      renderDaftarPerusahaan();
      showNotif(`Perusahaan "${namaUsaha}" berhasil ditambahkan.`, 'success', 'Perusahaan Baru Siap');
    }
    
  } catch (err) {
    console.error('[Supabase] Gagal simpanPerusahaanBaru:', err);
    showNotif(err?.message || 'Terjadi gangguan jaringan saat membuat usaha baru.', 'error', 'Gagal Menyimpan');
  } finally {
    _sedangSimpanPerusahaan = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  }
}

function hapusPerusahaan(companyId, event) {
  event.stopPropagation();
  const session = getSession();
  if (!session?.appUser) return;

  const milikUser = getPerusahaanMilikUser(session.appUser);
  if (milikUser.length <= 1) {
    showNotif('Minimal harus tersisa 1 perusahaan di akun ini.', 'warning', 'Nggak Bisa Dihapus');
    return;
  }

  const target = getCompanyById(companyId);
  if (!target) return;

  showConfirm(
    `Hapus "${target.namaUsaha}"?`,
    'Semua data stok, menu, jurnal, dan transaksi perusahaan ini bakal ikut terhapus.',
    async () => {
      if (isSupabaseMode()) {
        const { error } = await window.sbClient
          .from('companies')
          .delete()
          .eq('id', companyId);
        if (error) {
          showNotif(`Gagal menghapus di server: ${error.message}`, 'error', 'Gagal Menghapus');
          return;
        }
        localStorage.removeItem(target.dbKey);
        await muatCompaniesDariSupabase();
      } else {
        localStorage.removeItem(target.dbKey);
        const sisa = loadAppCompanies().filter(c => c.id !== companyId);
        saveAppCompanies(sisa);
      }

      if (activeCompanyId === companyId) {
        activeCompanyId = null;
      }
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

async function pilihPerusahaan(companyId) {
  const session = getSession();
  const co = getCompanyById(companyId);
  if (!session?.appUser || !co) {
    showNotif('Data perusahaan belum ditemukan. Muat ulang daftar usaha terlebih dahulu.', 'warning', 'Gagal Membuka Usaha');
    return;
  }

  resetStateWorkspace();
  if (isSupabaseMode()) {
    await loadCompanyDBFromSupabase(companyId);
  } else {
    loadCompanyDB(companyId);
  }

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

async function submitKodeBagian(e) {
  e.preventDefault();
  const role = pendingRoleSelection;
  const session = getSession();
  if (!role || !session?.appUser || !session?.companyId) return;

  const inputCode = (document.getElementById('input-role-code')?.value || '').trim();

  if (isSupabaseMode()) {
    const cocok = await verifikasiKodeBagianSupabase(session.companyId, role, inputCode);
    if (!cocok) {
      showNotif('Kode akses bagian tidak sesuai dengan pengaturan Owner.', 'error', 'Kode Salah');
      return;
    }
  } else {
    const codes = getRoleCodesForActiveCompany();
    const expectedCode = String(codes[role] || '').trim();
    if (inputCode !== expectedCode) {
      showNotif('Kode akses bagian tidak sesuai dengan pengaturan Owner.', 'error', 'Kode Salah');
      return;
    }
  }

  tutupModalKodeBagian();
  session.role = role;
  saveSession(session);
  await terapkanSesiLengkap(session, activeCompanyId === session.companyId);
}

async function terapkanSesiLengkap(session, skipCloudReload = false) {
  const co = getCompanyById(session.companyId);
  const bagian = daftarBagian[session.role];
  if (!co || !bagian) {
    tampilkanStepLogin(1);
    return;
  }

  if (isSupabaseMode()) {
    if (!skipCloudReload) {
      await loadCompanyDBFromSupabase(co.id);
    }
  } else {
    loadCompanyDB(co.id);
  }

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
  document.documentElement.classList.remove('has-active-session');
}

async function kembaliKePilihPerusahaan() {
  const session = getSession();
  if (!session?.appUser) {
    tampilkanStepLogin(1);
    return;
  }
  try {
    if (isSupabaseMode()) {
      await flushSyncSupabase();
      await muatCompaniesDariSupabase();
    }
    bukaStepPerusahaan(session.appUser);
  } catch (err) {
    console.error('[Supabase] Gagal kembaliKePilihPerusahaan:', err);
    showNotif('Gagal menyinkronkan data sebelum pindah halaman.', 'error', 'Koneksi Bermasalah');
  }
}

async function bukaGantiPerusahaan() {
  const session = getSession();
  if (!session?.appUser) return;
  try {
    if (isSupabaseMode()) {
      await flushSyncSupabase();
      await muatCompaniesDariSupabase();
    }
    bukaStepPerusahaan(session.appUser);
  } catch (err) {
    console.error('[Supabase] Gagal bukaGantiPerusahaan:', err);
    showNotif('Gagal memuat daftar perusahaan dari server.', 'error', 'Koneksi Bermasalah');
  }
}

async function bukaGantiBagian() {
  const session = getSession();
  if (!session?.appUser || !session?.companyId) {
    tampilkanStepLogin(1);
    return;
  }
  try {
    if (isSupabaseMode()) {
      await flushSyncSupabase();
      if (!getCompanyById(session.companyId)) {
        await muatCompaniesDariSupabase();
      }
    }
    await pilihPerusahaan(session.companyId);
  } catch (err) {
    console.error('[Supabase] Gagal bukaGantiBagian:', err);
    showNotif('Gagal membuka pilihan bagian.', 'error', 'Koneksi Bermasalah');
  }
}

async function bersihkanSesiDanKeluar() {
  if (isSupabaseMode()) {
    try {
      await flushSyncSupabase();
      await window.sbClient.auth.signOut();
    } catch (err) {
      console.error('[Supabase] Gagal signOut:', err);
    }
    setCloudCompaniesCache([]);
  }
  activeCompanyId = null;
  sessionStorage.removeItem(APP_SESSION_KEY);
  sessionStorage.removeItem('dapurNusaSession');
  resetStateWorkspace();
  switchAuthTab('login');
  tampilkanStepLogin(1);
}

async function kembaliKeLoginApp() {
  await bersihkanSesiDanKeluar();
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
    async () => {
      await bersihkanSesiDanKeluar();
      showNotif('Kamu udah berhasil keluar dari akun UMKM.', 'success', 'Logout Berhasil');
    }
  );
}

document.addEventListener('DOMContentLoaded', async () => {
  try {
    const session = getSession();
    if (!session?.appUser) {
      tampilkanStepLogin(1);
      return;
    }

    if (isSupabaseMode()) {
      const { data: { user }, error } = await window.sbClient.auth.getUser();
      if (error || !user) {
        sessionStorage.removeItem(APP_SESSION_KEY);
        tampilkanStepLogin(1);
        return;
      }
      if (session.appUser.id !== user.id) {
        session.appUser.id = user.id;
        saveSession(session);
      }
      await muatCompaniesDariSupabase();
    }

    if (!session.companyId || !getCompanyById(session.companyId)) {
      bukaStepPerusahaan(session.appUser);
      return;
    }

    if (!session.role || !daftarBagian[session.role]) {
      await pilihPerusahaan(session.companyId);
      return;
    }

    await terapkanSesiLengkap(session);
  } catch (err) {
    console.error('[Auth] Gagal memulihkan sesi:', err);
    tampilkanStepLogin(1);
  }
});