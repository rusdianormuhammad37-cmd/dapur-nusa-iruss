const defaultSatuan = [
  { kode: 'gram', label: 'gram (g)' },
  { kode: 'ons', label: 'ons (100 gram)' },
  { kode: 'kg', label: 'kilogram (kg)' },
  { kode: 'ml', label: 'mililiter (ml)' },
  { kode: 'liter', label: 'liter (L)' },
  { kode: 'sdm', label: 'sendok makan (sdm)' },
  { kode: 'sdt', label: 'sendok teh (sdt)' },
  { kode: 'pcs', label: 'pcs (buah / potong)' },
  { kode: 'butir', label: 'butir (telur / dll)' },
  { kode: 'siung', label: 'siung (bawang)' },
  { kode: 'lembar', label: 'lembar (daun / keju)' },
  { kode: 'ikat', label: 'ikat (sayur)' },
  { kode: 'bungkus', label: 'bungkus / sachet' },
  { kode: 'kaleng', label: 'kaleng / botol' }
];

const defaultRoleCodesBase = {
  owner: '0000',
  akuntansi: '1111',
  operasional: '4444',
  dapur: '2222',
  kasir: '3333'
};

const defaultSettings = {
  namaUsaha: 'Warung Nusa Iruss',
  jenisUsaha: 'Kuliner & F&B',
  namaPemilik: '',
  alamatUsaha: 'Jl. Brigjen H. Hasan Basri, Banjarmasin',
  teleponUsaha: '0812-3456-7890',
  emailUsaha: '',
  sosmedUsaha: '',
  jamOperasional: '09.00 - 21.00 WITA',
  npwpUsaha: '',
  catatanStruk: 'Terima kasih telah berbelanja di Warung Nusa Iruss!',
  targetFoodCost: 35,
  defaultBtkl: 2000,
  defaultBop: 1500,
  roleCodes: { ...defaultRoleCodesBase }
};

const defaultAkunBeban = [
  { kode: '601', nama: 'Beban Gaji & Upah' },
  { kode: '602', nama: 'Beban Listrik, Air & Internet' },
  { kode: '603', nama: 'Beban Sewa Tempat' },
  { kode: '604', nama: 'Beban Pemasaran & Lainnya' }
];

const defaultData = {
  kas: 5000000,
  satuanList: JSON.parse(JSON.stringify(defaultSatuan)),
  settings: {
    ...defaultSettings,
    roleCodes: { ...defaultRoleCodesBase }
  },
  akunBebanList: JSON.parse(JSON.stringify(defaultAkunBeban)),
  bahan: [
    { id: 1, nama: 'Beras Nusantara', satuan: 'gram', stok: 10000, hargaSatuan: 15 },
    { id: 2, nama: 'Daging Ayam Fillet', satuan: 'gram', stok: 5000, hargaSatuan: 45 },
    { id: 3, nama: 'Bumbu Rempah & Kecap', satuan: 'gram', stok: 3000, hargaSatuan: 30 },
    { id: 4, nama: 'Telur Ayam', satuan: 'pcs', stok: 60, hargaSatuan: 2000 }
  ],
  menu: [
    {
      id: 101,
      nama: 'Nasi Goreng Warung Nusa',
      resep: [
        { bahanId: 1, jumlah: 200 },
        { bahanId: 2, jumlah: 80 },
        { bahanId: 3, jumlah: 30 },
        { bahanId: 4, jumlah: 1 }
      ],
      btkl: 2000,
      bop: 1500,
      jumlahProduksi: 1,
      hpp: 13000,
      hargaJual: 25000,
      stokJadi: 0,
      nilaiJadi: 0,
      statusBiaya: 'final',
      resepDiubahOps: false,
      resepDiubahGudang: false
    },
    {
      id: 102,
      nama: 'Ayam Bakar Bumbu Nusa',
      resep: [
        { bahanId: 1, jumlah: 200 },
        { bahanId: 2, jumlah: 150 },
        { bahanId: 3, jumlah: 40 }
      ],
      btkl: 2500,
      bop: 1500,
      jumlahProduksi: 1,
      hpp: 14950,
      hargaJual: 28000,
      stokJadi: 0,
      nilaiJadi: 0,
      statusBiaya: 'final',
      resepDiubahOps: false,
      resepDiubahGudang: false
    }
  ],
  penjualan: [],
  bebanOperasional: [],
  mutasiBahan: [],
  jurnal: [
    {
      noBukti: 'JV-001',
      waktu: new Date().toLocaleString('id-ID'),
      keterangan: 'Setoran Modal Awal Tunai dan Persediaan Bahan Baku',
      entries: [
        { akun: '101 - Kas', debit: 5000000, kredit: 0 },
        { akun: '102 - Persediaan Bahan Baku', debit: 585000, kredit: 0 },
        { akun: '301 - Modal Pemilik', debit: 0, kredit: 5585000 }
      ]
    }
  ]
};

const APP_ACCOUNTS_KEY = 'umkmApp_accounts';
const APP_COMPANIES_KEY = 'umkmApp_companies';
const APP_SESSION_KEY = 'umkmApp_session';

const defaultAppAccounts = [
  {
    username: 'admin',
    password: 'admin123',
    nama: 'Admin Utama UMKM'
  }
];

const defaultCompanies = [
  {
    id: 'co_default_wni',
    ownerUsername: 'admin',
    namaUsaha: 'Warung Nusa Iruss',
    jenisUsaha: 'Kuliner & F&B',
    alamatUsaha: 'Jl. Brigjen H. Hasan Basri, Banjarmasin',
    modalAwal: 5000000,
    dbKey: 'dapurNusaDB',
    isDefaultSeed: true,
    createdAt: new Date().toISOString()
  }
];

// Cache daftar perusahaan Supabase (dideklarasikan di atas agar bebas TDZ)
let _appCompaniesCache = [];
let _sbSyncTimer = null;
let _sbSyncInFlight = false;
let _sbSyncPending = false;

function isSupabaseMode() {
  return typeof isSupabaseAktif === 'function' && isSupabaseAktif() && Boolean(window.sbClient);
}

function setCloudCompaniesCache(list) {
  _appCompaniesCache = Array.isArray(list) ? list : [];
}

function getCloudCompaniesCache() {
  return _appCompaniesCache;
}

function loadAppAccounts() {
  try {
    const raw = JSON.parse(localStorage.getItem(APP_ACCOUNTS_KEY));
    if (Array.isArray(raw) && raw.length > 0) return raw;
  } catch (err) {}
  localStorage.setItem(APP_ACCOUNTS_KEY, JSON.stringify(defaultAppAccounts));
  return JSON.parse(JSON.stringify(defaultAppAccounts));
}

function saveAppAccounts(list) {
  localStorage.setItem(APP_ACCOUNTS_KEY, JSON.stringify(list));
}

function loadAppCompanies() {
  try {
    const raw = JSON.parse(localStorage.getItem(APP_COMPANIES_KEY));
    if (Array.isArray(raw) && raw.length > 0) return raw;
  } catch (err) {}
  localStorage.setItem(APP_COMPANIES_KEY, JSON.stringify(defaultCompanies));
  return JSON.parse(JSON.stringify(defaultCompanies));
}

function saveAppCompanies(list) {
  localStorage.setItem(APP_COMPANIES_KEY, JSON.stringify(list));
}

function getCompanyById(companyId) {
  if (!companyId) return null;
  if (isSupabaseMode()) {
    return _appCompaniesCache.find(c => c.id === companyId) || null;
  }
  return loadAppCompanies().find(c => c.id === companyId) || null;
}

function normalisasiDB(parsed, fallbackNama = 'Warung Nusa Iruss', fallbackJenis = 'Kuliner & F&B', fallbackAlamat = '') {
  const data = parsed && typeof parsed === 'object' ? parsed : {};
  if (typeof data.kas !== 'number' || isNaN(data.kas)) data.kas = 0;
  if (!Array.isArray(data.bebanOperasional)) data.bebanOperasional = [];
  if (!Array.isArray(data.satuanList) || data.satuanList.length === 0) {
    data.satuanList = JSON.parse(JSON.stringify(defaultSatuan));
  }
  if (!Array.isArray(data.mutasiBahan)) data.mutasiBahan = [];
  if (!Array.isArray(data.akunBebanList) || data.akunBebanList.length === 0) {
    data.akunBebanList = JSON.parse(JSON.stringify(defaultAkunBeban));
  }
  if (!Array.isArray(data.bahan)) data.bahan = [];
  if (!Array.isArray(data.menu)) data.menu = [];
  if (!Array.isArray(data.penjualan)) data.penjualan = [];
  if (!Array.isArray(data.jurnal)) data.jurnal = [];
  if (!Array.isArray(data.auditLog)) data.auditLog = [];

  const rawSettings = (data.settings && typeof data.settings === 'object') ? data.settings : {};
  const rawRoleCodes = (rawSettings.roleCodes && typeof rawSettings.roleCodes === 'object') ? rawSettings.roleCodes : {};

  const mergedRoleCodes = { ...defaultRoleCodesBase };
  Object.keys(defaultRoleCodesBase).forEach(k => {
    const val = String(rawRoleCodes[k] ?? '').trim();
    if (val) mergedRoleCodes[k] = val;
  });

  data.settings = {
    ...defaultSettings,
    namaUsaha: fallbackNama,
    jenisUsaha: fallbackJenis,
    alamatUsaha: fallbackAlamat,
    catatanStruk: `Terima kasih telah berbelanja di ${fallbackNama}!`,
    ...rawSettings,
    roleCodes: mergedRoleCodes
  };

  data.menu = data.menu.map(m => {
    const hargaJual = Math.max(0, Number(m.hargaJual) || 0);
    return {
      ...m,
      resep: Array.isArray(m.resep) ? m.resep : [],
      btkl: Math.max(0, Number(m.btkl) || 0),
      bop: Math.max(0, Number(m.bop) || 0),
      jumlahProduksi: Math.max(1, parseInt(m.jumlahProduksi, 10) || 1),
      hargaJual,
      stokJadi: Math.max(0, Number(m.stokJadi) || 0),
      nilaiJadi: Math.max(0, Number(m.nilaiJadi) || 0),
      statusBiaya: m.statusBiaya || (hargaJual > 0 ? 'final' : 'belum_dinilai'),
      resepDiubahOps: Boolean(m.resepDiubahOps),
      resepDiubahGudang: Boolean(m.resepDiubahGudang),
      btklList: Array.isArray(m.btklList) ? m.btklList : [],
      bopList: Array.isArray(m.bopList) ? m.bopList : [],
      btklBopDiatur: Boolean(m.btklBopDiatur)
    };
  });

  return data;
}

function buatDataKosongPerusahaan(namaUsaha, jenisUsaha = 'UMKM', alamatUsaha = '', modalAwal = 0) {
  const modal = Math.max(0, Number(modalAwal) || 0);
  const jurnal = [];
  if (modal > 0) {
    jurnal.push({
      noBukti: 'JV-001',
      waktu: new Date().toLocaleString('id-ID'),
      keterangan: 'Setoran Modal Awal Tunai',
      entries: [
        { akun: '101 - Kas', debit: modal, kredit: 0 },
        { akun: '301 - Modal Pemilik', debit: 0, kredit: modal }
      ]
    });
  }

  return normalisasiDB({
    kas: modal,
    satuanList: JSON.parse(JSON.stringify(defaultSatuan)),
    settings: {
      ...defaultSettings,
      namaUsaha,
      jenisUsaha: jenisUsaha || 'UMKM',
      alamatUsaha: alamatUsaha || '',
      teleponUsaha: '',
      emailUsaha: '',
      sosmedUsaha: '',
      jamOperasional: '',
      npwpUsaha: '',
      namaPemilik: '',
      catatanStruk: `Terima kasih telah berbelanja di ${namaUsaha}!`,
      roleCodes: { ...defaultRoleCodesBase }
    },
    akunBebanList: JSON.parse(JSON.stringify(defaultAkunBeban)),
    bahan: [],
    menu: [],
    penjualan: [],
    bebanOperasional: [],
    mutasiBahan: [],
    jurnal
  }, namaUsaha, jenisUsaha, alamatUsaha);
}

let activeCompanyId = null;
let db = normalisasiDB(JSON.parse(JSON.stringify(defaultData)));

function getActiveDbKey() {
  const co = activeCompanyId ? getCompanyById(activeCompanyId) : null;
  if (co) return co.dbKey;
  return activeCompanyId ? `umkmDB_${activeCompanyId}` : 'dapurNusaDB';
}

function loadCompanyDB(companyId) {
  const co = getCompanyById(companyId);
  if (!co) return false;

  activeCompanyId = co.id;
  let stored = null;
  try {
    stored = JSON.parse(localStorage.getItem(co.dbKey));
  } catch (err) {}

  if (stored) {
    db = normalisasiDB(stored, co.namaUsaha, co.jenisUsaha, co.alamatUsaha);
  } else if (co.isDefaultSeed) {
    db = normalisasiDB(JSON.parse(JSON.stringify(defaultData)), co.namaUsaha, co.jenisUsaha, co.alamatUsaha);
    localStorage.setItem(co.dbKey, JSON.stringify(db));
  } else {
    db = buatDataKosongPerusahaan(co.namaUsaha, co.jenisUsaha, co.alamatUsaha, co.modalAwal || 0);
    localStorage.setItem(co.dbKey, JSON.stringify(db));
  }

  hitungUlangSemuaHPP();
  return true;
}

function sinkronMetadataPerusahaanAktif() {
  if (!activeCompanyId) return;

  if (isSupabaseMode()) {
    const idx = _appCompaniesCache.findIndex(c => c.id === activeCompanyId);
    if (idx !== -1) {
      _appCompaniesCache[idx].namaUsaha = db.settings?.namaUsaha || _appCompaniesCache[idx].namaUsaha;
      _appCompaniesCache[idx].jenisUsaha = db.settings?.jenisUsaha || _appCompaniesCache[idx].jenisUsaha;
      _appCompaniesCache[idx].alamatUsaha = db.settings?.alamatUsaha ?? _appCompaniesCache[idx].alamatUsaha;
      const labelEl = document.getElementById('active-company-label');
      if (labelEl) labelEl.textContent = _appCompaniesCache[idx].namaUsaha;
    }
    return;
  }

  const list = loadAppCompanies();
  const idx = list.findIndex(c => c.id === activeCompanyId);
  if (idx === -1) return;

  list[idx].namaUsaha = db.settings?.namaUsaha || list[idx].namaUsaha;
  list[idx].jenisUsaha = db.settings?.jenisUsaha || list[idx].jenisUsaha;
  list[idx].alamatUsaha = db.settings?.alamatUsaha ?? list[idx].alamatUsaha;
  saveAppCompanies(list);

  const labelEl = document.getElementById('active-company-label');
  if (labelEl) labelEl.textContent = list[idx].namaUsaha;
}

// Inisialisasi awal (saat mode Supabase aktif, data riil dimuat lewat DOMContentLoaded di auth.js)
(function initAwalDB() {
  loadAppAccounts();
  loadAppCompanies();
  if (isSupabaseMode()) return;
  try {
    const saved = JSON.parse(sessionStorage.getItem(APP_SESSION_KEY));
    if (saved?.companyId && loadCompanyDB(saved.companyId)) return;
  } catch (err) {}
  loadCompanyDB('co_default_wni');
})();

function hitungTotalBBBMenu(menu) {
  return (menu?.resep || []).reduce((sum, r) => {
    const bahan = db.bahan.find(b => b.id === r.bahanId);
    return sum + (bahan ? bahan.hargaSatuan * r.jumlah : 0);
  }, 0);
}

function hitungUlangSemuaHPP() {
  if (!Array.isArray(db.menu)) return;
  db.menu.forEach(m => {
    const qtyProd = Math.max(1, Number(m.jumlahProduksi || m.porsiProduksi || 1) || 1);
    m.jumlahProduksi = qtyProd;

    const totalBBBBatch = hitungTotalBBBMenu(m);
    m.btkl = Math.max(0, Number(m.btkl) || 0);
    m.bop = Math.max(0, Number(m.bop) || 0);

    const totalHPPBatch = totalBBBBatch + m.btkl + m.bop;
    m.hpp = totalHPPBatch / qtyProd;
  });
}

hitungUlangSemuaHPP();

function formatRp(angka) {
  const nilai = Math.round(Number(angka) || 0);
  const abs = Math.abs(nilai).toLocaleString('id-ID');
  return nilai < 0 ? `-Rp\u00A0${abs}` : `Rp\u00A0${abs}`;
}

function getDirtyDbKey(companyId = activeCompanyId) {
  return companyId ? `umkmDB_dirty_${companyId}` : 'umkmDB_dirty_default';
}

function tandaiDbDirty(companyId = activeCompanyId) {
  if (!companyId) return;
  localStorage.setItem(getDirtyDbKey(companyId), `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
}

function hapusDbDirty(companyId = activeCompanyId) {
  if (!companyId) return;
  localStorage.removeItem(getDirtyDbKey(companyId));
}

function isDbDirty(companyId = activeCompanyId) {
  if (!companyId) return false;
  return Boolean(localStorage.getItem(getDirtyDbKey(companyId)));
}

function saveDB() {
  localStorage.setItem(getActiveDbKey(), JSON.stringify(db));
  if (isSupabaseMode() && activeCompanyId) {
    tandaiDbDirty(activeCompanyId);
  }
  try {
    renderAllModules();
  } catch (err) {
    console.error('[UI] Error saat renderAllModules:', err);
  }
  if (typeof jadwalkanSyncSupabase === 'function') {
    jadwalkanSyncSupabase();
  }
}

function switchTab(tabId, btn) {
  const target = document.getElementById(tabId);
  if (!target) return;

  const sectionAktif = document.querySelector('.section.active');
  if (
    sectionAktif?.id === 'biayaproduksi' &&
    tabId !== 'biayaproduksi' &&
    typeof simpanRincianBtklBop === 'function' &&
    typeof hppRincianState !== 'undefined' &&
    hppRincianState.dirty === true
  ) {
    simpanRincianBtklBop(true);
  }

  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('#main-nav button').forEach(b => b.classList.remove('active'));
  target.classList.add('active');
  if (tabId === 'dashboard' && typeof renderGrafikOmzetPremium === 'function') {
    requestAnimationFrame(() => renderGrafikOmzetPremium());
  }
  if (tabId === 'hpp' && typeof renderKalkulasiHPP === 'function') {
    renderKalkulasiHPP();
  }
  if (tabId === 'biayaproduksi' && typeof renderHalamanBtklBop === 'function') {
    renderHalamanBtklBop();
  }
}

let activeRole = 'owner';

function getActiveRole() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(APP_SESSION_KEY));
    if (saved?.role) return saved.role;
  } catch (err) {}
  return activeRole;
}

function isPeranOwner() {
  return getActiveRole() === 'owner';
}

function isPeranOperasional() {
  return getActiveRole() === 'operasional';
}

function isPeranGudang() {
  return getActiveRole() === 'dapur';
}

function isPeranAkuntansi() {
  return getActiveRole() === 'akuntansi';
}

function gantiPeran(role) {
  activeRole = role;
  if (typeof updateBadgeNotifHpp === 'function') updateBadgeNotifHpp();
  if ((role === 'akuntansi' || role === 'owner') && typeof cekNotifikasiHppPending === 'function') {
    cekNotifikasiHppPending();
  }
  if (typeof batalEditMenu === 'function') batalEditMenu();
  if (typeof batalEditHpp === 'function') batalEditHpp();

  const navButtons = document.querySelectorAll('#main-nav button');
  let firstAllowedBtn = null;

  navButtons.forEach(btn => {
    const allowedRoles = (btn.getAttribute('data-roles') || '')
      .split(',')
      .map(r => r.trim())
      .filter(Boolean);
    if (allowedRoles.includes(role)) {
      btn.style.display = 'flex';
      if (!firstAllowedBtn) firstAllowedBtn = btn;
    } else {
      btn.style.display = 'none';
    }
  });

  document.querySelectorAll('#main-nav .nav-group-label').forEach(lbl => {
    const allowedRoles = (lbl.getAttribute('data-roles') || '')
      .split(',')
      .map(r => r.trim())
      .filter(Boolean);
    lbl.style.display = allowedRoles.includes(role) ? 'block' : 'none';
  });

  const btnReset = document.getElementById('btn-reset');
  const backupTools = document.getElementById('owner-backup-tools');
  if (btnReset) btnReset.style.display = role === 'owner' ? 'block' : 'none';
  if (backupTools) backupTools.style.display = (role === 'owner' || role === 'akuntansi') ? 'flex' : 'none';

  const cardGudang = document.getElementById('set-card-gudang');
  const cardAkuntansi = document.getElementById('set-card-akuntansi');
  const cardOwner = document.getElementById('set-card-owner');

  if (cardGudang) cardGudang.style.display = role === 'dapur' ? 'block' : 'none';
  if (cardAkuntansi) cardAkuntansi.style.display = role === 'akuntansi' ? 'block' : 'none';
  if (cardOwner) cardOwner.style.display = role === 'owner' ? 'block' : 'none';

  const banner = document.getElementById('role-banner');
  const bTitle = document.getElementById('role-banner-title');
  const bDesc = document.getElementById('role-banner-desc');
  const bTag = document.getElementById('role-banner-tag');

  const roleConfig = {
    owner: {
      cls: 'role-banner banner-owner',
      title: 'Mode Pemilik (Executive Monitoring)',
      desc: 'Memantau seluruh aktivitas Kasir, Persediaan Gudang, HPP, dan Laporan Keuangan secara menyeluruh.',
      tag: 'Monitoring Penuh',
      tagCls: 'badge badge-blue'
    },
    akuntansi: {
      cls: 'role-banner banner-akuntansi',
      title: 'Mode Bagian Akuntansi (Kalkulasi & Pelaporan)',
      desc: 'Menghitung BTKL, BOP, HPP, memverifikasi nilai mutasi gudang, menjurnal, dan menyusun laporan keuangan.',
      tag: 'Hitung & Jurnal',
      tagCls: 'badge badge-green'
    },
    operasional: {
      cls: 'role-banner banner-operasional',
      title: 'Mode Operasional (Menu & Resep Standar)',
      desc: 'Menentukan produk/menu jual serta menyusun komposisi dan takaran bahan baku tanpa akses nominal biaya.',
      tag: 'Menu & Resep',
      tagCls: 'badge badge-blue'
    },
    kasir: {
      cls: 'role-banner banner-operasional',
      title: 'Mode Staf Kasir (Point of Sale)',
      desc: 'Melayani transaksi penjualan pelanggan dan pencetakan struk pembayaran.',
      tag: 'Front-Office POS',
      tagCls: 'badge badge-warning'
    },
    dapur: {
      cls: 'role-banner banner-operasional',
      title: 'Mode Persediaan (Gudang & Fisik)',
      desc: 'Memantau stok fisik, mencatat barang masuk (LPB), dan mengajukan stok opname tanpa akses menu atau biaya.',
      tag: 'Gudang & Fisik',
      tagCls: 'badge badge-warning'
    }
  }[role];

  if (banner && roleConfig) {
    banner.className = roleConfig.cls;
    if (bTitle) {
      bTitle.innerHTML = `<span class="banner-role-ico is-${role}">${getRoleIconSvg(role, 'banner')}</span><span>${roleConfig.title}</span>`;
    }
    if (bDesc) bDesc.textContent = roleConfig.desc;
    if (bTag) {
      bTag.textContent = roleConfig.tag;
      bTag.className = roleConfig.tagCls;
    }
  }

  const quickActions = document.getElementById('dash-quick-actions');
  if (quickActions) {
    if (role === 'akuntansi') {
      quickActions.innerHTML = `
        <button class="btn btn-outline btn-sm btn-with-ico" onclick="switchTab('bukubesar', document.getElementById('nav-bukubesar'))">${getActionIconSvg('ledger')}<span>Buka Buku Besar</span></button>
        <button class="btn btn-sm btn-with-ico" onclick="switchTab('jurnal', document.getElementById('nav-jurnal'))">${getActionIconSvg('journal')}<span>Catat Beban &amp; Jurnal</span></button>
      `;
    } else if (role === 'owner') {
      quickActions.innerHTML = `
        <button class="btn btn-outline btn-sm btn-with-ico btn-ico-gold" onclick="switchTab('neraca', document.getElementById('nav-neraca'))">${getActionIconSvg('scale')}<span>Cek Neraca</span></button>
        <button class="btn btn-sm btn-with-ico btn-ico-amber" onclick="switchTab('labarugi', document.getElementById('nav-labarugi'))">${getActionIconSvg('chart')}<span>Laporan Laba Rugi</span></button>
      `;
    } else {
      quickActions.innerHTML = '';
    }
  }

  if (role === 'akuntansi') {
    switchTab('jurnal', document.getElementById('nav-jurnal'));
  } else if (role === 'operasional') {
    switchTab('resep', document.getElementById('nav-resep-ops'));
  } else if (firstAllowedBtn) {
    const targetTab = firstAllowedBtn.id === 'nav-resep'
      ? 'hpp'
      : (firstAllowedBtn.id === 'nav-resep-ops' ? 'resep' : firstAllowedBtn.id.replace('nav-', ''));
    switchTab(targetTab, firstAllowedBtn);
  }
}

function backupDatabaseJSON() {
  const dataStr = JSON.stringify(db, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const slugNama = (db.settings?.namaUsaha || 'Usaha_UMKM').replace(/\s+/g, '_');
  a.download = `Backup_${slugNama}_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showNotif('File cadangan database (JSON) berhasil diunduh.', 'success', 'Backup Berhasil');
}

function restoreDatabaseJSON(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const parsed = JSON.parse(e.target.result);
      if (parsed && typeof parsed.kas === 'number' && !isNaN(parsed.kas) && Array.isArray(parsed.jurnal)) {
        const co = activeCompanyId ? getCompanyById(activeCompanyId) : null;
        db = normalisasiDB(
          parsed,
          co ? co.namaUsaha : 'Warung Nusa Iruss',
          co ? co.jenisUsaha : 'UMKM',
          co ? co.alamatUsaha : ''
        );
        if (typeof resetStateWorkspace === 'function') {
          resetStateWorkspace();
        } else {
          if (typeof cart !== 'undefined') cart = [];
          if (typeof batalEditMenu === 'function') batalEditMenu();
          if (typeof batalEditHpp === 'function') batalEditHpp();
          if (typeof resetPeriodeFilter === 'function') resetPeriodeFilter();
        }
        hitungUlangSemuaHPP();
        sinkronMetadataPerusahaanAktif();
        saveDB();
        showNotif('Data pembukuan perusahaan aktif berhasil dipulihkan dari backup.', 'success', 'Restore Berhasil');
      } else {
        showNotif('Format file backup tidak valid atau rusak.', 'error', 'Gagal Restore');
      }
    } catch (err) {
      showNotif('Terjadi kesalahan saat membaca file JSON.', 'error', 'Gagal Restore');
    }
    event.target.value = '';
  };
  reader.readAsText(file);
}

function renderAllModules() {
  if (typeof renderPersediaan === 'function') renderPersediaan();
  if (typeof renderKalkulasiHPP === 'function') renderKalkulasiHPP();
  if (typeof renderTabelBtklBop === 'function') renderTabelBtklBop();
  if (typeof renderMarginOtomatis === 'function') renderMarginOtomatis();
  if (typeof renderKasirMenu === 'function') renderKasirMenu();
  if (typeof renderAkuntansi === 'function') renderAkuntansi();
  if (typeof renderGrafikOmzetPremium === 'function') renderGrafikOmzetPremium();
}

function showNotif(pesan, tipe = 'success', judul = '') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const config = {
    success: { icon: '✔', defaultTitle: 'Berhasil', cls: 'toast-success' },
    warning: { icon: '!', defaultTitle: 'Perhatian', cls: 'toast-warning' },
    error: { icon: '✕', defaultTitle: 'Gagal', cls: 'toast-error' }
  }[tipe] || { icon: 'ℹ', defaultTitle: 'Informasi', cls: 'toast-success' };

  const toast = document.createElement('div');
  toast.className = `toast-item ${config.cls}`;

  const iconEl = document.createElement('div');
  iconEl.className = 'toast-icon';
  iconEl.textContent = config.icon;

  const contentEl = document.createElement('div');
  contentEl.className = 'toast-content';

  const titleEl = document.createElement('div');
  titleEl.className = 'toast-title';
  titleEl.textContent = judul || config.defaultTitle;

  const msgEl = document.createElement('div');
  msgEl.className = 'toast-msg';
  msgEl.textContent = String(pesan ?? '');

  contentEl.appendChild(titleEl);
  contentEl.appendChild(msgEl);
  toast.appendChild(iconEl);
  toast.appendChild(contentEl);
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('toast-hide');
    setTimeout(() => toast.remove(), 260);
  }, 3400);
}

function showConfirm(judul, pesan, onConfirmCallback) {
  const modal = document.getElementById('modal-confirm');
  const titleEl = document.getElementById('confirm-title');
  const msgEl = document.getElementById('confirm-message');
  const btnOk = document.getElementById('btn-confirm-ok');
  const btnCancel = document.getElementById('btn-confirm-cancel');
  if (!modal || !btnOk || !btnCancel) return;

  if (titleEl) titleEl.textContent = judul;
  if (msgEl) msgEl.textContent = pesan;
  modal.style.display = 'flex';

  btnOk.onclick = () => {
    modal.style.display = 'none';
    if (typeof onConfirmCallback === 'function') onConfirmCallback();
  };

  btnCancel.onclick = () => {
    modal.style.display = 'none';
  };
}

function resetData() {
  const co = activeCompanyId ? getCompanyById(activeCompanyId) : null;
  const namaLabel = co ? co.namaUsaha : 'usaha ini';

  showConfirm(
    `Reset Data ${namaLabel}?`,
    'Transaksi, jurnal, dan stok pada perusahaan ini aja yang direset. Data perusahaan lain tetap aman.',
    () => {
      if (co && !co.isDefaultSeed) {
        db = buatDataKosongPerusahaan(co.namaUsaha, co.jenisUsaha, co.alamatUsaha, co.modalAwal || 0);
      } else {
        db = normalisasiDB(JSON.parse(JSON.stringify(defaultData)));
      }

      if (typeof resetStateWorkspace === 'function') {
        resetStateWorkspace();
      } else {
        if (typeof cart !== 'undefined') cart = [];
        if (typeof batalEditMenu === 'function') batalEditMenu();
        else if (typeof resepSementara !== 'undefined') resepSementara = [];
        if (typeof batalEditHpp === 'function') batalEditHpp();
        if (typeof tutupModalStruk === 'function') tutupModalStruk();
        if (typeof tutupModalEditBahan === 'function') tutupModalEditBahan();
        if (typeof tutupModalTanggalTrx === 'function') tutupModalTanggalTrx();
        if (typeof tutupModalKodeBagian === 'function') tutupModalKodeBagian();
        if (typeof resetPeriodeFilter === 'function') resetPeriodeFilter();
      }

      sinkronMetadataPerusahaanAktif();
      saveDB();
      showNotif(`Data ${namaLabel} berhasil dikembalikan ke awal.`, 'success', 'Data Direset');
    }
  );
}

function getRoleIconSvg(role, idSuffix = 'main') {
  if (role === 'akuntansi') {
    return `<svg class="role-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
      <line x1="9" y1="8" x2="16" y2="8"></line>
      <line x1="9" y1="12" x2="14" y2="12"></line>
    </svg>`;
  }
  if (role === 'operasional') {
    return `<svg class="role-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
      <path d="M12 11h4"></path>
      <path d="M12 16h4"></path>
      <path d="M8 11h.01"></path>
      <path d="M8 16h.01"></path>
    </svg>`;
  }
  if (role === 'dapur') {
    return `<svg class="role-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"></path>
      <path d="m3.3 7 8.7 5 8.7-5"></path>
      <path d="M12 22V12"></path>
    </svg>`;
  }
  if (role === 'kasir') {
    return `<svg class="role-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="9" cy="21" r="1.2"></circle>
      <circle cx="20" cy="21" r="1.2"></circle>
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
    </svg>`;
  }
  return `<svg class="role-svg crown-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="cg-${idSuffix}" x1="4" y1="7" x2="28" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#fff8d6"></stop>
        <stop offset="45%" stop-color="#ffd275"></stop>
        <stop offset="100%" stop-color="#cf8618"></stop>
      </linearGradient>
    </defs>
    <path class="crown-body" d="M5 21.5L3.8 11.2c-.1-.8.9-1.2 1.4-.6l5.4 5.5c.4.4 1.1.3 1.4-.2l3.3-6.7c.3-.7 1.3-.7 1.6 0l3.3 6.7c.3.5 1 .6 1.4.2l5.4-5.5c.5-.6 1.5-.2 1.4.6L27 21.5a2 2 0 0 1-2 1.8H7a2 2 0 0 1-2-1.8Z" fill="url(#cg-${idSuffix})" stroke="rgba(255,248,214,0.45)" stroke-width="0.65" stroke-linejoin="round"></path>
    <rect x="6.5" y="23.9" width="19" height="3.1" rx="1.55" fill="url(#cg-${idSuffix})" stroke="rgba(255,248,214,0.35)" stroke-width="0.5"></rect>
    <circle cx="16" cy="18.2" r="1.45" fill="#0c4d5f"></circle>
    <circle cx="10.8" cy="19.3" r="0.95" fill="#fff8d6"></circle>
    <circle cx="21.2" cy="19.3" r="0.95" fill="#fff8d6"></circle>
    <circle cx="16" cy="7.3" r="1.35" fill="#fff8d6"></circle>
    <path class="crown-spark spark-1" d="M26 4l.6 1.8 1.8.6-1.8.6-.6 1.8-.6-1.8-1.8-.6 1.8-.6.6-1.8Z" fill="#fff8d6"></path>
    <path class="crown-spark spark-2" d="M6.2 6.4l.45 1.25 1.25.45-1.25.45-.45 1.25-.45-1.25-1.25-.45 1.25-.45.45-1.25Z" fill="#fff8d6"></path>
  </svg>`;
}

function getActionIconSvg(name) {
  const icons = {
    print: `<svg class="act-ico ico-print" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polyline points="6 9 6 2 18 2 18 9"></polyline>
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
      <rect class="ico-paper" x="6" y="14" width="12" height="8" rx="1"></rect>
    </svg>`,
    download: `<svg class="act-ico ico-download" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
      <g class="ico-arrow">
        <polyline points="7 10 12 15 17 10"></polyline>
        <line x1="12" y1="15" x2="12" y2="3"></line>
      </g>
    </svg>`,
    scale: `<svg class="act-ico ico-scale" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 3v18"></path>
      <path d="M8 21h8"></path>
      <g class="ico-beam">
        <path d="M5 7h14"></path>
        <path d="m19 7-3 7h6l-3-7Z"></path>
        <path d="m5 7-3 7h6L5 7Z"></path>
      </g>
    </svg>`,
    chart: `<svg class="act-ico ico-chart" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 3v18h18"></path>
      <g class="ico-line">
        <path d="m7 15 4-4 3 3 5-6"></path>
        <polyline points="15 8 19 8 19 12"></polyline>
      </g>
    </svg>`,
    journal: `<svg class="act-ico ico-journal" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
      <line x1="9" y1="8" x2="16" y2="8"></line>
      <line x1="9" y1="12" x2="14" y2="12"></line>
    </svg>`,
    ledger: `<svg class="act-ico ico-ledger" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"></path>
      <path class="ico-layer" d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"></path>
      <path class="ico-layer-b" d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"></path>
    </svg>`,
    card: `<svg class="act-ico ico-card" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="2" y="5" width="20" height="14" rx="2.2"></rect>
      <line x1="2" y1="10" x2="22" y2="10"></line>
    </svg>`,
    edit: `<svg class="act-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 20h9"></path>
      <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"></path>
    </svg>`,
    audit: `<svg class="act-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"></path>
      <path d="M12 8v4"></path>
      <path d="M12 16h.01"></path>
    </svg>`
  };
  return icons[name] || '';
}

function catatAuditLog(aksi, modul, detail = '', severity = 'info') {
  if (!Array.isArray(db.auditLog)) db.auditLog = [];

  const session = typeof getSession === 'function' ? getSession() : null;
  const role = getActiveRole();
  const roleLabelMap = {
    owner: 'Pemilik Usaha',
    akuntansi: 'Staf Akuntansi',
    operasional: 'Staf Operasional',
    dapur: 'Bagian Persediaan',
    kasir: 'Staf Kasir'
  };

  db.auditLog.unshift({
    id: `LOG-${Date.now()}-${Math.floor(Math.random() * 100)}`,
    waktu: new Date().toLocaleString('id-ID'),
    user: session?.appUser?.nama || 'Pengguna Lokal',
    role,
    roleLabel: roleLabelMap[role] || role,
    modul,
    aksi,
    detail,
    severity
  });

  if (db.auditLog.length > 300) {
    db.auditLog = db.auditLog.slice(0, 300);
  }
}

/* ===== ADAPTER SUPABASE (CLOUD POSTGRESQL) ===== */
async function muatCompaniesDariSupabase() {
  if (!isSupabaseMode()) return loadAppCompanies();
  const { data: { user } } = await window.sbClient.auth.getUser();
  if (!user) return [];

  const { data, error } = await window.sbClient
    .from('companies')
    .select('id, owner_user_id, nama_usaha, jenis_usaha, alamat_usaha, modal_awal, kas, is_default_seed, created_at')
    .eq('owner_user_id', user.id)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('[Supabase] Gagal memuat daftar perusahaan:', error);
    if (typeof showNotif === 'function') {
      showNotif(`Gagal memuat daftar perusahaan dari server: ${error.message}`, 'error', 'Gagal Memuat');
    }
    return [];
  }

  const mapped = (data || []).map(row => ({
    id: row.id,
    ownerUserId: row.owner_user_id,
    namaUsaha: row.nama_usaha,
    jenisUsaha: row.jenis_usaha,
    alamatUsaha: row.alamat_usaha,
    modalAwal: Number(row.modal_awal) || 0,
    kasCloud: Number(row.kas) || 0,
    dbKey: `umkmDB_${row.id}`,
    isDefaultSeed: Boolean(row.is_default_seed),
    createdAt: row.created_at
  }));

  setCloudCompaniesCache(mapped);
  return mapped;
}

async function loadCompanyDBFromSupabase(companyId) {
  if (!isSupabaseMode()) return loadCompanyDB(companyId);

  const co = getCloudCompaniesCache().find(c => c.id === companyId) || getCompanyById(companyId);
  if (!co) return false;

  activeCompanyId = co.id;

  // Jika masih ada perubahan lokal yang belum sukses tersinkron ke server,
  // pertahankan cache lokal dan kirim ulang ke Supabase.
  if (isDbDirty(co.id) && localStorage.getItem(co.dbKey)) {
    const ok = loadCompanyDB(co.id);
    if (typeof showNotif === 'function') {
      showNotif('Perubahan lokal yang belum tersinkron dipulihkan dan sedang dikirim ulang ke server.', 'warning', 'Sinkronisasi Ulang');
    }
    syncCompanyDBToSupabase();
    return ok;
  }

  const { data, error } = await window.sbClient.rpc('load_company_db', {
    p_company_id: co.id
  });

  if (error) {
    console.error('[Supabase] Gagal memuat DB perusahaan:', error);
    showNotif('Gagal mengambil data terbaru dari server. Menampilkan cache lokal.', 'warning', 'Sinkronisasi Tertunda');
    return loadCompanyDB(companyId);
  }

  if (!data || typeof data !== 'object') {
    console.warn('[Supabase] load_company_db kosong, memakai cache lokal.');
    return loadCompanyDB(companyId);
  }

  db = normalisasiDB(data, co.namaUsaha, co.jenisUsaha, co.alamatUsaha);
  hitungUlangSemuaHPP();
  localStorage.setItem(getActiveDbKey(), JSON.stringify(db));
  return true;
}

async function syncCompanyDBToSupabase() {
  if (!isSupabaseMode() || !activeCompanyId) return;
  const targetCompanyId = activeCompanyId;
  const { data: { session }, error: sessErr } = await window.sbClient.auth.getSession();
  if (sessErr || !session) {
    console.warn('[Supabase] Sync dilewati karena sesi auth tidak aktif:', sessErr);
    if (typeof showNotif === 'function') {
      showNotif('Sesi server tidak aktif, data hanya tersimpan di browser ini. Silakan login ulang.', 'warning', 'Sesi Cloud Berakhir');
    }
    return;
  }

  if (_sbSyncInFlight) {
    _sbSyncPending = true;
    return;
  }

  _sbSyncInFlight = true;
  const dirtySebelumKirim = localStorage.getItem(getDirtyDbKey(targetCompanyId));
  try {
    const payload = { ...db };
    if (payload.settings) {
      payload.settings = { ...payload.settings };
      delete payload.settings.roleCodes;
    }

    const { error } = await window.sbClient.rpc('save_company_db', {
      p_company_id: targetCompanyId,
      p_payload: payload
    });
    if (error) {
      console.error('[Supabase] Gagal sync DB:', error);
      showNotif(`Data lokal aman, tetapi gagal sinkron ke server: ${error.message}`, 'warning', 'Sync Cloud Gagal');
    } else if (
      !_sbSyncPending &&
      localStorage.getItem(getDirtyDbKey(targetCompanyId)) === dirtySebelumKirim
    ) {
      hapusDbDirty(targetCompanyId);
    }
  } catch (err) {
    console.error('[Supabase] Error jaringan saat sync DB:', err);
    showNotif('Koneksi ke server terputus. Perubahan tetap diamankan di browser ini.', 'warning', 'Sync Cloud Tertunda');
  } finally {
    _sbSyncInFlight = false;
    if (_sbSyncPending) {
      _sbSyncPending = false;
      syncCompanyDBToSupabase();
    }
  }
}

async function flushSyncSupabase() {
  if (_sbSyncTimer) {
    clearTimeout(_sbSyncTimer);
    _sbSyncTimer = null;
  }
  await syncCompanyDBToSupabase();
}

function jadwalkanSyncSupabase() {
  if (!isSupabaseMode() || !activeCompanyId) return;
  if (_sbSyncTimer) {
    clearTimeout(_sbSyncTimer);
    _sbSyncTimer = null;
  }
  syncCompanyDBToSupabase();
}

window.addEventListener('beforeunload', () => {
  if (_sbSyncTimer) {
    clearTimeout(_sbSyncTimer);
    _sbSyncTimer = null;
  }
  if (isDbDirty(activeCompanyId)) {
    syncCompanyDBToSupabase();
  }
});

async function simpanKodeBagianKeSupabase(companyId, roleCodes) {
  if (!isSupabaseMode() || !companyId) return true;
  const { error } = await window.sbClient.rpc('set_company_role_codes', {
    p_company_id: companyId,
    p_codes: roleCodes
  });
  if (error) {
    console.error('[Supabase] Gagal update kode bagian:', error);
    showNotif('Gagal menyimpan kode akses bagian ke server.', 'error', 'Gagal Menyimpan');
    return false;
  }
  return true;
}

async function verifikasiKodeBagianSupabase(companyId, role, inputCode) {
  if (!isSupabaseMode() || !companyId) return false;
  const { data, error } = await window.sbClient.rpc('verify_role_code', {
    p_company_id: companyId,
    p_role: role,
    p_code: inputCode
  });
  if (error) {
    console.error('[Supabase] Gagal verifikasi kode bagian:', error);
    return false;
  }
  return Boolean(data);
}