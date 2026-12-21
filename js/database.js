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

const defaultSettings = {
  namaUsaha: 'Warung Nusa Iruss',
  alamatUsaha: 'Jl. Brigjen H. Hasan Basri, Banjarmasin',
  teleponUsaha: '0812-3456-7890',
  catatanStruk: 'Terima kasih telah berbelanja di Warung Nusa Iruss!',
  targetFoodCost: 35,
  defaultBtkl: 2000,
  defaultBop: 1500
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
  settings: { ...defaultSettings },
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
      hargaJual: 25000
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
      hargaJual: 28000
    }
  ],
  penjualan: [],
  bebanOperasional: [],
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

let db = JSON.parse(localStorage.getItem('dapurNusaDB')) || JSON.parse(JSON.stringify(defaultData));
if (!Array.isArray(db.bebanOperasional)) db.bebanOperasional = [];
if (!Array.isArray(db.satuanList) || db.satuanList.length === 0) db.satuanList = JSON.parse(JSON.stringify(defaultSatuan));
if (!db.settings) db.settings = { ...defaultSettings };
if (!Array.isArray(db.akunBebanList) || db.akunBebanList.length === 0) db.akunBebanList = JSON.parse(JSON.stringify(defaultAkunBeban));
if (!Array.isArray(db.bahan)) db.bahan = [];
if (!Array.isArray(db.menu)) db.menu = [];
if (!Array.isArray(db.penjualan)) db.penjualan = [];
if (!Array.isArray(db.jurnal)) db.jurnal = [];

function hitungTotalBBBMenu(menu) {
  return (menu.resep || []).reduce((sum, r) => {
    const bahan = db.bahan.find(b => b.id === r.bahanId);
    return sum + (bahan ? bahan.hargaSatuan * r.jumlah : 0);
  }, 0);
}

function hitungUlangSemuaHPP() {
  db.menu.forEach(m => {
    const bbb = hitungTotalBBBMenu(m);
    m.hpp = bbb + (Number(m.btkl) || 0) + (Number(m.bop) || 0);
    if (!m.jumlahProduksi || m.jumlahProduksi < 1) m.jumlahProduksi = 1;
  });
}

hitungUlangSemuaHPP();

function formatRp(angka) {
  const nilai = Math.round(Number(angka) || 0);
  const abs = Math.abs(nilai).toLocaleString('id-ID');
  return nilai < 0 ? `-Rp\u00A0${abs}` : `Rp\u00A0${abs}`;
}

function saveDB() {
  localStorage.setItem('dapurNusaDB', JSON.stringify(db));
  renderAllModules();
}

function switchTab(tabId, btn) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('#main-nav button').forEach(b => b.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
  if (btn) btn.classList.add('active');
}

function gantiPeran(role) {
  const navButtons = document.querySelectorAll('#main-nav button');
  let firstAllowedBtn = null;

  navButtons.forEach(btn => {
    const allowedRoles = btn.getAttribute('data-roles').split(',');
    if (allowedRoles.includes(role)) {
      btn.style.display = 'flex';
      if (!firstAllowedBtn) firstAllowedBtn = btn;
    } else {
      btn.style.display = 'none';
    }
  });

  document.querySelectorAll('#main-nav .nav-group-label').forEach(lbl => {
    const allowedRoles = lbl.getAttribute('data-roles').split(',');
    lbl.style.display = allowedRoles.includes(role) ? 'block' : 'none';
  });

  const btnReset = document.getElementById('btn-reset');
  const backupTools = document.getElementById('owner-backup-tools');
  if (btnReset) btnReset.style.display = role === 'owner' ? 'block' : 'none';
  if (backupTools) backupTools.style.display = (role === 'owner' || role === 'akuntansi') ? 'flex' : 'none';

  const cardGudang = document.getElementById('set-card-gudang');
  const cardAkuntansi = document.getElementById('set-card-akuntansi');
  const cardOwner = document.getElementById('set-card-owner');

  if (cardGudang) cardGudang.style.display = (role === 'dapur') ? 'block' : 'none';
  if (cardAkuntansi) cardAkuntansi.style.display = (role === 'akuntansi') ? 'block' : 'none';
  if (cardOwner) cardOwner.style.display = (role === 'owner') ? 'block' : 'none';

  const banner = document.getElementById('role-banner');
  const bTitle = document.getElementById('role-banner-title');
  const bDesc = document.getElementById('role-banner-desc');
  const bTag = document.getElementById('role-banner-tag');

  const roleConfig = {
    owner: {
      cls: 'role-banner banner-owner',
      title: '👑 Mode Pemilik (Executive Monitoring)',
      desc: 'Memantau seluruh aktivitas Kasir, Persediaan Gudang, HPP, dan Laporan Keuangan secara menyeluruh.',
      tag: 'Monitoring Penuh',
      tagCls: 'badge badge-blue'
    },
    akuntansi: {
      cls: 'role-banner banner-akuntansi',
      title: '📒 Mode Bagian Akuntansi (Pembukuan & Pelaporan)',
      desc: 'Fokus pencatatan beban operasional, verifikasi Jurnal Umum, Buku Besar, Laba Rugi, dan Neraca.',
      tag: 'Staf Akuntansi',
      tagCls: 'badge badge-green'
    },
    kasir: {
      cls: 'role-banner banner-operasional',
      title: '🛒 Mode Staf Kasir (Point of Sale)',
      desc: 'Melayani transaksi penjualan pelanggan dan pencetakan struk pembayaran.',
      tag: 'Front-Office POS',
      tagCls: 'badge badge-warning'
    },
    dapur: {
      cls: 'role-banner banner-operasional',
      title: '📦 Mode Staf Gudang & Produksi',
      desc: 'Mengelola pembelian bahan baku, stok dapur, komposisi resep, dan perhitungan HPP.',
      tag: 'Inventory & Costing',
      tagCls: 'badge badge-warning'
    }
  }[role];

  if (banner && roleConfig) {
    banner.className = roleConfig.cls;
    bTitle.textContent = roleConfig.title;
    bDesc.textContent = roleConfig.desc;
    bTag.textContent = roleConfig.tag;
    bTag.className = roleConfig.tagCls;
  }

  const quickActions = document.getElementById('dash-quick-actions');
  if (quickActions) {
    if (role === 'akuntansi') {
      quickActions.innerHTML = `
        <button class="btn btn-outline" onclick="switchTab('bukubesar', document.getElementById('nav-bukubesar'))">📚 Buka Buku Besar</button>
        <button class="btn" onclick="switchTab('jurnal', document.getElementById('nav-jurnal'))">📒 Catat Beban & Jurnal</button>
      `;
    } else if (role === 'owner') {
      quickActions.innerHTML = `
        <button class="btn btn-outline" onclick="switchTab('neraca', document.getElementById('nav-neraca'))">⚖️ Cek Neraca</button>
        <button class="btn" onclick="switchTab('labarugi', document.getElementById('nav-labarugi'))">📈 Laporan Laba Rugi</button>
      `;
    }
  }

  if (role === 'akuntansi') {
    switchTab('jurnal', document.getElementById('nav-jurnal'));
  } else if (firstAllowedBtn) {
    const targetTab = firstAllowedBtn.id.replace('nav-', '');
    switchTab(targetTab, firstAllowedBtn);
  }

  if (typeof showNotif === 'function' && roleConfig) {
    showNotif(`Beralih ke ${roleConfig.title.replace(/^[^\s]+\s/, '')}.`, 'success', 'Peran Aktif Diperbarui');
  }
}

function backupDatabaseJSON() {
  const dataStr = JSON.stringify(db, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Backup_Warung_Nusa_Iruss_${new Date().toISOString().slice(0, 10)}.json`;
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
      if (parsed && typeof parsed.kas === 'number' && Array.isArray(parsed.jurnal)) {
        db = parsed;
        if (!Array.isArray(db.bebanOperasional)) db.bebanOperasional = [];
        if (!Array.isArray(db.satuanList) || db.satuanList.length === 0) db.satuanList = JSON.parse(JSON.stringify(defaultSatuan));
        if (!db.settings) db.settings = { ...defaultSettings };
        if (!Array.isArray(db.akunBebanList) || db.akunBebanList.length === 0) db.akunBebanList = JSON.parse(JSON.stringify(defaultAkunBeban));
        if (!Array.isArray(db.bahan)) db.bahan = [];
        if (!Array.isArray(db.menu)) db.menu = [];
        if (!Array.isArray(db.penjualan)) db.penjualan = [];
        hitungUlangSemuaHPP();
        saveDB();
        showNotif('Data pembukuan berhasil dipulihkan dari file backup.', 'success', 'Restore Berhasil');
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
  if (typeof renderKasirMenu === 'function') renderKasirMenu();
  if (typeof renderAkuntansi === 'function') renderAkuntansi();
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
  toast.innerHTML = `
    <div class="toast-icon">${config.icon}</div>
    <div class="toast-content">
      <div class="toast-title">${judul || config.defaultTitle}</div>
      <div class="toast-msg">${pesan}</div>
    </div>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('toast-hide');
    setTimeout(() => toast.remove(), 260);
  }, 3400);
}

function showConfirm(judul, pesan, onConfirmCallback) {
  const modal = document.getElementById('modal-confirm');
  document.getElementById('confirm-title').textContent = judul;
  document.getElementById('confirm-message').textContent = pesan;
  modal.style.display = 'flex';

  const btnOk = document.getElementById('btn-confirm-ok');
  const btnCancel = document.getElementById('btn-confirm-cancel');

  btnOk.onclick = () => {
    modal.style.display = 'none';
    if (typeof onConfirmCallback === 'function') onConfirmCallback();
  };

  btnCancel.onclick = () => {
    modal.style.display = 'none';
  };
}

function resetData() {
  showConfirm(
    'Reset Data Simulasi?',
    'Seluruh transaksi penjualan, jurnal, dan perubahan stok akan dikembalikan ke data awal.',
    () => {
      localStorage.removeItem('dapurNusaDB');
      db = JSON.parse(JSON.stringify(defaultData));
      if (typeof cart !== 'undefined') cart = [];
      if (typeof batalEditMenu === 'function') batalEditMenu();
      else if (typeof resepSementara !== 'undefined') resepSementara = [];
      saveDB();
      showNotif('Seluruh data berhasil dikembalikan ke simulasi awal.', 'success', 'Data Direset');
    }
  );
}