let financeChartInstance = null;
let calViewDate = new Date();
let calSelectedDate = new Date();
let periodeFilterMode = 'all'; // 'all' | 'month' | 'day'

function escAkunHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buatInisialRingkas(nama) {
  const kata = String(nama || '').trim().split(/\s+/).filter(Boolean);
  if (kata.length === 0) return 'UM';
  if (kata.length === 1) return kata[0].slice(0, 2).toUpperCase();
  return (kata[0][0] + kata[1][0]).toUpperCase();
}

function getTanggalKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseTanggalTransaksiID(waktuStr) {
  if (!waktuStr) return null;
  if (waktuStr instanceof Date) {
    return isNaN(waktuStr.getTime()) ? null : waktuStr;
  }

  const raw = String(waktuStr).trim();
  if (!raw) return null;

  const dmyMatch = raw.match(/\b(\d{1,2})[\/\.\-](\d{1,2})[\/\.\-](\d{4})\b/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]) - 1;
    const year = Number(dmyMatch[3]);
    const dt = new Date(year, month, day);
    if (
      !isNaN(dt.getTime()) &&
      dt.getFullYear() === year &&
      dt.getMonth() === month &&
      dt.getDate() === day
    ) {
      return dt;
    }
  }

  const ymdMatch = raw.match(/\b(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})\b/);
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]) - 1;
    const day = Number(ymdMatch[3]);
    const dt = new Date(year, month, day);
    if (
      !isNaN(dt.getTime()) &&
      dt.getFullYear() === year &&
      dt.getMonth() === month &&
      dt.getDate() === day
    ) {
      return dt;
    }
  }

  const bulanMap = {
    januari: 0, februari: 1, maret: 2, april: 3, mei: 4, juni: 5,
    juli: 6, agustus: 7, september: 8, oktober: 9, november: 10, desember: 11,
    jan: 0, feb: 1, mar: 2, apr: 3, jun: 5, jul: 6, agu: 7, sep: 8, okt: 9, nov: 10, des: 11
  };
  const idTextMatch = raw.toLowerCase().match(/\b(\d{1,2})\s+([a-z]+)\s+(\d{4})\b/);
  if (idTextMatch && bulanMap[idTextMatch[2]] !== undefined) {
    const day = Number(idTextMatch[1]);
    const month = bulanMap[idTextMatch[2]];
    const year = Number(idTextMatch[3]);
    const dt = new Date(year, month, day);
    if (
      !isNaN(dt.getTime()) &&
      dt.getFullYear() === year &&
      dt.getMonth() === month &&
      dt.getDate() === day
    ) {
      return dt;
    }
  }

  const fallback = new Date(raw);
  return isNaN(fallback.getTime()) ? null : fallback;
}

function cocokPeriodeAktif(waktuStr) {
  if (periodeFilterMode === 'all') return true;
  const dt = parseTanggalTransaksiID(waktuStr);
  if (!dt) return false;
  const key = getTanggalKey(dt);
  if (periodeFilterMode === 'day') {
    return key === getTanggalKey(calSelectedDate);
  }
  const targetYM = getTanggalKey(calViewDate).slice(0, 7);
  return key.startsWith(targetYM);
}

function isWaktuSebelumPeriode(waktuStr) {
  if (periodeFilterMode === 'all') return false;
  const dt = parseTanggalTransaksiID(waktuStr);
  if (!dt) return false;
  const key = getTanggalKey(dt);
  if (periodeFilterMode === 'day') {
    return key < getTanggalKey(calSelectedDate);
  }
  const targetYM = getTanggalKey(calViewDate).slice(0, 7);
  return key.slice(0, 7) < targetYM;
}

function resetPeriodeFilter() {
  const now = new Date();
  calSelectedDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  calViewDate = new Date(now.getFullYear(), now.getMonth(), 1);
  periodeFilterMode = 'all';
}

function getJurnalTersaring() {
  const list = Array.isArray(db.jurnal) ? db.jurnal : [];
  if (periodeFilterMode === 'all') return list;
  return list.filter(j => cocokPeriodeAktif(j.waktu));
}

function getPenjualanTersaring() {
  const list = Array.isArray(db.penjualan) ? db.penjualan : [];
  if (periodeFilterMode === 'all') return list;
  return list.filter(p => cocokPeriodeAktif(p.waktu));
}

function getBebanTersaring() {
  const list = Array.isArray(db.bebanOperasional) ? db.bebanOperasional : [];
  if (periodeFilterMode === 'all') return list;
  return list.filter(b => cocokPeriodeAktif(b.waktu));
}

function setPeriodeFilterMode(mode) {
  periodeFilterMode = ['all', 'month', 'day'].includes(mode) ? mode : 'all';
  renderAllModules();
}

function terapkanFilterKalender(mode) {
  const targetMode = mode === 'day' ? 'day' : 'month';
  periodeFilterMode = targetMode;
  tutupModalTanggalTrx();
  renderAllModules();
  const label = targetMode === 'day'
    ? calSelectedDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
    : calViewDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  if (typeof showNotif === 'function') {
    showNotif(`Periode akuntansi difilter ke ${label}.`, 'success', 'Periode Aktif');
  }
}

function geserBulanKalender(delta) {
  calViewDate = new Date(calViewDate.getFullYear(), calViewDate.getMonth() + delta, 1);
  if (periodeFilterMode === 'month') {
    renderAllModules();
  } else {
    renderSidebarCalendar();
  }
}

function pilihTanggalKalender(year, month, day) {
  calSelectedDate = new Date(year, month, day);
  calViewDate = new Date(year, month, 1);
  renderSidebarCalendar();
  bukaModalTanggalTrx(calSelectedDate);
}

function kembaliKeHariIniKalender() {
  resetPeriodeFilter();
  renderAllModules();
}

function bukaModalTanggalTrx(dateObj) {
  const modal = document.getElementById('modal-tanggal-trx');
  const titleEl = document.getElementById('cal-inspector-title');
  const sumEl = document.getElementById('cal-inspector-summary');
  const bodyEl = document.getElementById('cal-inspector-body');
  if (!modal || !bodyEl) return;

  const key = getTanggalKey(dateObj);
  const labelTgl = dateObj.toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });

  const jurnalHari = (db.jurnal || []).filter(j => {
    const dt = parseTanggalTransaksiID(j.waktu);
    return dt && getTanggalKey(dt) === key;
  });

  const penjualanHari = (db.penjualan || []).filter(p => {
    const dt = parseTanggalTransaksiID(p.waktu);
    return dt && getTanggalKey(dt) === key;
  });

  const omzetHari = penjualanHari.reduce((s, p) => s + (Number(p.omzet ?? p.total ?? p.totalPenjualan) || 0), 0);

  if (titleEl) titleEl.textContent = labelTgl;
  if (sumEl) {
    sumEl.textContent = `${jurnalHari.length} jurnal • ${penjualanHari.length} penjualan • Omzet ${formatRp(omzetHari)}`;
  }

  if (jurnalHari.length === 0 && penjualanHari.length === 0) {
    bodyEl.innerHTML = `<div class="cal-empty-msg">Tidak ada transaksi atau jurnal yang tercatat pada tanggal ini.</div>`;
  } else if (jurnalHari.length === 0) {
    bodyEl.innerHTML = penjualanHari.map((p, i) => `
      <div class="cal-trx-card">
        <div class="cal-trx-top">
          <span class="cal-trx-ref">${escAkunHtml(p.noBukti || `SI-${i + 1}`)}</span>
          <span class="cal-trx-amt">${formatRp(p.omzet ?? p.total ?? p.totalPenjualan ?? 0)}</span>
        </div>
        <div class="cal-trx-desc">${escAkunHtml(p.items || 'Penjualan POS')}</div>
        <div class="cal-trx-time">${escAkunHtml(p.waktu || '-')}</div>
      </div>
    `).join('');
  } else {
    bodyEl.innerHTML = jurnalHari.map(j => {
      const totalDebit = (j.entries || []).reduce((s, e) => s + (Number(e.debit) || 0), 0);
      const ref = j.noBukti || 'JV';
      return `
        <div class="cal-trx-card">
          <div class="cal-trx-top">
            <span class="cal-trx-ref">${escAkunHtml(ref)}</span>
            <span class="cal-trx-amt">${formatRp(totalDebit)}</span>
          </div>
          <div class="cal-trx-desc">${escAkunHtml(j.keterangan || '-')}</div>
          <div class="cal-trx-time">${escAkunHtml(j.waktu || '-')}</div>
        </div>
      `;
    }).join('');
  }

  modal.style.display = 'flex';
}

function tutupModalTanggalTrx() {
  const modal = document.getElementById('modal-tanggal-trx');
  if (modal) modal.style.display = 'none';
}

function renderPeriodeFilterBars() {
  const labelTgl = calSelectedDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  const labelBln = calViewDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  const teksMode = periodeFilterMode === 'day'
    ? `Filter Tanggal: ${labelTgl}`
    : periodeFilterMode === 'month'
      ? `Periode Bulan: ${labelBln}`
      : 'Semua Periode';

  const html = `
    <div class="periode-badge-info">
      <span class="periode-dot"></span>
      <span><strong>${escAkunHtml(teksMode)}</strong></span>
    </div>
    <div class="periode-btn-group">
      <button type="button" class="periode-chip ${periodeFilterMode === 'all' ? 'active' : ''}" onclick="setPeriodeFilterMode('all')">Semua</button>
      <button type="button" class="periode-chip ${periodeFilterMode === 'month' ? 'active' : ''}" onclick="setPeriodeFilterMode('month')">Bulan</button>
      <button type="button" class="periode-chip ${periodeFilterMode === 'day' ? 'active' : ''}" onclick="setPeriodeFilterMode('day')">Tanggal</button>
    </div>
  `;

  ['periode-filter-bar-jurnal', 'periode-filter-bar-bb', 'periode-filter-bar-lr'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.display = 'flex';
    el.innerHTML = html;
  });
}

function renderSidebarCalendar() {
  const el = document.getElementById('sidebar-calendar');
  if (!el) return;

  const hariPendek = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const bulanPendek = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const bulanPanjang = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  const now = new Date();
  const viewYear = calViewDate.getFullYear();
  const viewMonth = calViewDate.getMonth();

  const trxCountByDay = {};
  (db.jurnal || []).forEach(j => {
    const dt = parseTanggalTransaksiID(j.waktu);
    if (!dt) return;
    const k = getTanggalKey(dt);
    trxCountByDay[k] = (trxCountByDay[k] || 0) + 1;
  });

  const headerLabel = `${hariPendek[calSelectedDate.getDay()]}, ${calSelectedDate.getDate()} ${bulanPendek[calSelectedDate.getMonth()]}`;
  const monthLabel = `${bulanPanjang[viewMonth]} ${viewYear}`;

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrev = new Date(viewYear, viewMonth, 0).getDate();

  const samaTanggal = (d1, y, m, d) =>
    d1.getFullYear() === y && d1.getMonth() === m && d1.getDate() === d;

  const cells = [];
  for (let i = firstDay - 1; i >= 0; i--) {
    const dt = new Date(viewYear, viewMonth - 1, daysInPrev - i);
    cells.push({ y: dt.getFullYear(), m: dt.getMonth(), d: dt.getDate(), other: true });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ y: viewYear, m: viewMonth, d, other: false });
  }
  let nextDay = 1;
  while (cells.length % 7 !== 0) {
    const dt = new Date(viewYear, viewMonth + 1, nextDay++);
    cells.push({ y: dt.getFullYear(), m: dt.getMonth(), d: dt.getDate(), other: true });
  }

  const daysHTML = cells.map(c => {
    const dtObj = new Date(c.y, c.m, c.d);
    const key = getTanggalKey(dtObj);
    const hasTrx = (trxCountByDay[key] || 0) > 0;

    const cls = ['cal-day'];
    if (c.other) cls.push('other-month');
    if (hasTrx) cls.push('has-trx');
    if (samaTanggal(now, c.y, c.m, c.d)) cls.push('is-today');
    if (samaTanggal(calSelectedDate, c.y, c.m, c.d)) cls.push('is-selected');

    return `<button type="button" class="${cls.join(' ')}" onclick="pilihTanggalKalender(${c.y}, ${c.m}, ${c.d})" title="${hasTrx ? trxCountByDay[key] + ' transaksi' : 'Tidak ada transaksi'}">${c.d}</button>`;
  }).join('');

  el.innerHTML = `
    <div class="cal-header">
      <div class="cal-header-meta">
        <span class="cal-eyebrow">PERIODE AKUNTANSI</span>
        <span class="cal-date-label">${headerLabel}</span>
      </div>
      <button type="button" class="cal-reset-btn" onclick="kembaliKeHariIniKalender()" title="Reset ke hari ini & semua periode">↺</button>
    </div>
    <div class="cal-month-row">
      <span class="cal-month-label">${monthLabel}</span>
      <div class="cal-arrows">
        <button type="button" class="cal-arrow-btn" onclick="geserBulanKalender(-1)" title="Bulan sebelumnya">‹</button>
        <button type="button" class="cal-arrow-btn" onclick="geserBulanKalender(1)" title="Bulan berikutnya">›</button>
      </div>
    </div>
    <div class="cal-weekdays">
      <span>M</span><span>S</span><span>S</span><span>R</span><span>K</span><span>J</span><span>S</span>
    </div>
    <div class="cal-days">
      ${daysHTML}
    </div>
    <div class="cal-mode-strip">
      <button type="button" class="cal-mode-pill ${periodeFilterMode === 'all' ? 'active' : ''}" onclick="setPeriodeFilterMode('all')">Semua</button>
      <button type="button" class="cal-mode-pill ${periodeFilterMode === 'month' ? 'active' : ''}" onclick="setPeriodeFilterMode('month')">Bulan</button>
      <button type="button" class="cal-mode-pill ${periodeFilterMode === 'day' ? 'active' : ''}" onclick="setPeriodeFilterMode('day')">Tanggal</button>
    </div>
  `;
}

function parseTransaksiPenjualan(p, idx) {
  const omzet = Number(p.omzet ?? p.total ?? p.totalPenjualan ?? p.pendapatan ?? p.harga) || 0;
  const hpp = Number(p.hpp ?? p.totalHPP ?? p.modal) || 0;

  let namaItem = p.items || p.item || p.menu || p.namaMenu || p.keterangan;
  if (Array.isArray(namaItem)) {
    namaItem = namaItem.map(x => `${x.nama || x.menu?.nama || 'Menu'} (${x.qty || 1}x)`).join(', ');
  }
  if (!namaItem || namaItem === 'undefined') {
    const jurnalTerkait = (db.jurnal || []).find(
      j => j.waktu === p.waktu && String(j.keterangan || '').includes('Penjualan')
    );
    namaItem = jurnalTerkait
      ? String(jurnalTerkait.keterangan).replace('Penjualan POS: ', '')
      : `Penjualan POS #${idx + 1}`;
  }

  return {
    noBukti: p.noBukti || `SI-${String(idx + 1).padStart(3, '0')}`,
    waktu: p.waktu || '-',
    items: namaItem,
    omzet,
    hpp,
    laba: omzet - hpp
  };
}

function catatJurnalPembelian(nama, stok, satuan, totalHarga) {
  if (!Array.isArray(db.jurnal)) db.jurnal = [];
  const nilai = Math.max(0, Number(totalHarga) || 0);
  if (nilai <= 0) return null;

  const noBukti = `PI-${String(db.jurnal.length + 1).padStart(3, '0')}`;
  db.jurnal.unshift({
    noBukti,
    waktu: new Date().toLocaleString('id-ID'),
    keterangan: `Pembelian Bahan Baku: ${nama} (${stok} ${satuan})`,
    entries: [
      { akun: '102 - Persediaan Bahan Baku', debit: nilai, kredit: 0 },
      { akun: '101 - Kas', debit: 0, kredit: nilai }
    ]
  });
  return noBukti;
}

function catatJurnalPenyesuaianPersediaan(namaBahan, selisih, alasan) {
  if (!Array.isArray(db.jurnal)) db.jurnal = [];
  const nilai = Math.abs(Number(selisih) || 0);
  if (nilai <= 0.01) return null;

  const noBukti = `ADJ-${String(db.jurnal.length + 1).padStart(3, '0')}`;
  const entries = selisih > 0
    ? [
        { akun: '102 - Persediaan Bahan Baku', debit: nilai, kredit: 0 },
        { akun: '301 - Modal Pemilik', debit: 0, kredit: nilai }
      ]
    : [
        { akun: '301 - Modal Pemilik', debit: nilai, kredit: 0 },
        { akun: '102 - Persediaan Bahan Baku', debit: 0, kredit: nilai }
      ];

  db.jurnal.unshift({
    noBukti,
    waktu: new Date().toLocaleString('id-ID'),
    keterangan: `${alasan}: ${namaBahan}`,
    entries
  });
  return noBukti;
}

function catatJurnalProduksi(namaMenu, qtyProd, totalBBB, totalBTKL, totalBOP) {
  const bbb = Math.max(0, Math.round(Number(totalBBB) || 0));
  const btkl = Math.max(0, Math.round(Number(totalBTKL) || 0));
  const bop = Math.max(0, Math.round(Number(totalBOP) || 0));
  const totalHPP = bbb + btkl + bop;

  if (totalHPP <= 0) return null;
  if (!Array.isArray(db.jurnal)) db.jurnal = [];

  const entries = [
    { akun: '103 - Persediaan Barang Jadi', debit: totalHPP, kredit: 0 }
  ];

  if (bbb > 0) {
    entries.push({ akun: '102 - Persediaan Bahan Baku', debit: 0, kredit: bbb });
  }
  if (btkl > 0) {
    entries.push({ akun: '201 - Utang Gaji / Tenaga Produksi', debit: 0, kredit: btkl });
  }
  if (bop > 0) {
    entries.push({ akun: '202 - Akrual Biaya Overhead (BOP)', debit: 0, kredit: bop });
  }

  const noBukti = `PRD-${String(db.jurnal.length + 1).padStart(3, '0')}`;
  db.jurnal.unshift({
    noBukti,
    waktu: new Date().toLocaleString('id-ID'),
    keterangan: `Produksi Batch: ${namaMenu} (${qtyProd} porsi)`,
    entries
  });

  return { noBukti, bbb, btkl, bop, totalHPP };
}

function catatBebanOperasional(e) {
  e.preventDefault();
  const kategori = document.getElementById('beban-kategori')?.value || '';
  const ket = document.getElementById('beban-keterangan')?.value.trim() || '';
  const nominal = parseFloat(document.getElementById('beban-nominal')?.value);

  if (!kategori || !ket || isNaN(nominal) || nominal <= 0) {
    showNotif('Masukkan kategori, keterangan, dan nominal beban yang valid.', 'warning', 'Data Tidak Valid');
    return;
  }

  if (db.kas < nominal) {
    showNotif('Saldo Kas tidak mencukupi untuk membayar beban operasional ini.', 'error', 'Saldo Kas Kurang');
    return;
  }

  if (!Array.isArray(db.bebanOperasional)) db.bebanOperasional = [];
  if (!Array.isArray(db.jurnal)) db.jurnal = [];

  db.kas -= nominal;
  const waktu = new Date().toLocaleString('id-ID');
  const noBukti = `JV-${String(db.jurnal.length + 1).padStart(3, '0')}`;

  db.bebanOperasional.push({ noBukti, waktu, kategori, keterangan: ket, nominal });

  db.jurnal.unshift({
    noBukti,
    waktu,
    keterangan: `${kategori.split(' - ')[1] || kategori}: ${ket}`,
    entries: [
      { akun: kategori, debit: nominal, kredit: 0 },
      { akun: '101 - Kas', debit: 0, kredit: nominal }
    ]
  });

  if (typeof catatAuditLog === 'function') {
    catatAuditLog(
      'Catat Beban',
      'Jurnal Umum',
      `Mencatat beban "${kategori}" (${ket}) senilai ${formatRp(nominal)} (${noBukti})`,
      'warning'
    );
  }
  
  e.target.reset();
  saveDB();
  showNotif(`Beban operasional (${noBukti}) tercatat dan memotong saldo Kas.`, 'success', 'Jurnal Diposting');
}

function renderDashboardObservations(daftarPenjualan) {
  const obsEl = document.getElementById('dash-observations-list');
  if (!obsEl) return;

  const recentObs = [...daftarPenjualan].reverse().slice(0, 4);
  if (recentObs.length === 0) {
    obsEl.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 26px 12px; font-size: 0.84rem;">Belum ada transaksi penjualan tercatat pada periode ini.</div>`;
    return;
  }

  const ringPalette = ['#242c42', '#6c5ba7', '#0c4d5f', '#c98a22'];
  obsEl.innerHTML = recentObs.map((p, idx) => {
    const rawMargin = p.omzet > 0 ? Math.round((p.laba / p.omzet) * 100) : 0;
    const ringPct = Math.max(0, Math.min(100, rawMargin));
    const ringColor = p.laba < 0 ? '#dc2626' : ringPalette[idx % ringPalette.length];

    return `
      <div class="obs-item">
        <div class="obs-left">
          <div class="obs-ring" style="--pct: ${ringPct}; --ring-color: ${ringColor};">
            <div class="obs-ring-inner">${rawMargin}%</div>
          </div>
          <div class="obs-info">
            <div class="obs-title">${escAkunHtml(p.items)}</div>
            <div class="obs-sub">${escAkunHtml(p.noBukti)} • ${escAkunHtml(p.waktu)}</div>
          </div>
        </div>
        <div class="obs-right">
          <div class="obs-amount">${formatRp(p.omzet)}</div>
          <span class="obs-pill ${p.laba >= 0 ? 'is-positive' : ''}">Laba ${formatRp(p.laba)}</span>
        </div>
      </div>
    `;
  }).join('');
}

function renderDashboardQuickList() {
  const el = document.getElementById('dash-quick-list');
  if (!el) return;

  const navVisible = navId => {
    const btn = document.getElementById(navId);
    return !btn || btn.style.display !== 'none';
  };

  const badgeColors = ['ql-blue', 'ql-pink', 'ql-green', 'ql-amber', 'ql-teal', 'ql-navy'];
  const items = [];

  const bisaKasir = navVisible('nav-kasir');
  const bisaHpp = navVisible('nav-resep');
  const bisaResepOps = navVisible('nav-resep-ops');
  const menus = Array.isArray(db.menu) ? db.menu.slice(0, 2) : [];

  let targetTab = 'jurnal';
  let targetNav = 'nav-jurnal';
  if (bisaKasir) {
    targetTab = 'kasir';
    targetNav = 'nav-kasir';
  } else if (bisaHpp) {
    targetTab = 'hpp';
    targetNav = 'nav-resep';
  } else if (bisaResepOps) {
    targetTab = 'resep';
    targetNav = 'nav-resep-ops';
  }

  menus.forEach((m, idx) => {
    items.push({
      cls: badgeColors[idx % badgeColors.length],
      code: buatInisialRingkas(m.nama),
      title: m.nama,
      sub: `HPP ${formatRp(m.hpp)}`,
      val: (m.statusBiaya === 'belum_dinilai' || (Number(m.hargaJual) || 0) <= 0) ? 'Perlu HPP' : formatRp(m.hargaJual),
      tab: targetTab,
      nav: targetNav
    });
  });

  const bahanCount = Array.isArray(db.bahan) ? db.bahan.length : 0;
  const jurnalCount = Array.isArray(db.jurnal) ? db.jurnal.length : 0;

  const pintasan = [
    { cls: 'ql-green', code: 'PB', title: 'Persediaan Bahan', sub: `${bahanCount} jenis bahan baku`, val: 'Buka →', tab: 'persediaan', nav: 'nav-persediaan' },
    { cls: 'ql-amber', code: 'LR', title: 'Laporan Laba Rugi', sub: 'Format SAK EMKM', val: 'Cek →', tab: 'labarugi', nav: 'nav-labarugi' },
    { cls: 'ql-teal', code: 'JU', title: 'Jurnal Umum', sub: `${jurnalCount} transaksi tercatat`, val: 'Lihat →', tab: 'jurnal', nav: 'nav-jurnal' },
    { cls: 'ql-navy', code: 'BB', title: 'Buku Besar', sub: 'Mutasi saldo berjalan', val: 'Lihat →', tab: 'bukubesar', nav: 'nav-bukubesar' }
  ];

  pintasan.forEach(p => {
    if (items.length < 4 && navVisible(p.nav)) items.push(p);
  });

  if (items.length === 0) {
    el.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 18px; font-size: 0.82rem;">Belum ada menu atau pintasan aktif.</div>`;
    return;
  }

  el.innerHTML = items.map(item => `
    <button type="button" class="quicklist-item" onclick="switchTab('${item.tab}', document.getElementById('${item.nav}'))">
      <span class="ql-badge ${item.cls}">${escAkunHtml(item.code)}</span>
      <span class="ql-text">
        <span class="ql-title" style="display:block;">${escAkunHtml(item.title)}</span>
        <span class="ql-sub" style="display:block;">${escAkunHtml(item.sub)}</span>
      </span>
      <span class="ql-val">${escAkunHtml(item.val)}</span>
    </button>
  `).join('');
}

function getInsightIconSvg(key) {
  const icons = {
    foodCost: `<svg class="insight-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 11h18"></path>
      <path d="M5 11a7 7 0 0 1 14 0"></path>
      <path d="M12 4v1"></path>
      <path d="M6 15h12l-1 4H7l-1-4Z"></path>
    </svg>`,
    beban: `<svg class="insight-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="2" y="6" width="20" height="12" rx="2.2"></rect>
      <circle cx="12" cy="12" r="2.5"></circle>
      <path d="M6 12h.01M18 12h.01"></path>
    </svg>`,
    kas: `<svg class="insight-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"></path>
      <path d="M13 12h9"></path>
      <path d="m19 9 3 3-3 3"></path>
    </svg>`,
    persediaan: `<svg class="insight-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"></path>
      <path d="m3.3 7 8.7 5 8.7-5"></path>
      <path d="M12 22V12"></path>
    </svg>`,
    laba: `<svg class="insight-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 3v18h18"></path>
      <path d="m7 14 4-4 3 3 5-6"></path>
      <path d="M16 7h3v3"></path>
    </svg>`
  };
  return icons[key] || icons.laba;
}

function renderAkuntansi() {
  renderSidebarCalendar();
  renderPeriodeFilterBars();

  const tglEl = document.getElementById('current-date');
  if (tglEl) {
    const opsi = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    tglEl.textContent = new Date().toLocaleDateString('id-ID', opsi) + ' • Monitoring Keuangan & Akuntansi Biaya';
  }

  const semuaBahan = Array.isArray(db.bahan) ? db.bahan : [];
  const semuaJurnal = Array.isArray(db.jurnal) ? db.jurnal : [];
  const semuaPenjualanRaw = Array.isArray(db.penjualan) ? db.penjualan : [];
  const semuaBeban = Array.isArray(db.bebanOperasional) ? db.bebanOperasional : [];

  const jurnalAktif = getJurnalTersaring();
  const penjualanAktif = getPenjualanTersaring();
  const bebanAktif = getBebanTersaring();

  // 1. Render Jurnal Umum (mengikuti filter periode aktif)
  const jurnalTbody = document.getElementById('tabel-jurnal');
  const badgeJurnal = document.getElementById('jurnal-count-badge');
  if (badgeJurnal) {
    badgeJurnal.textContent = periodeFilterMode === 'all'
      ? `${semuaJurnal.length} Transaksi Jurnal`
      : `${jurnalAktif.length} / ${semuaJurnal.length} Jurnal`;
  }

  if (jurnalTbody) {
    jurnalTbody.innerHTML = '';
    if (jurnalAktif.length === 0) {
      jurnalTbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted); padding:18px;">Tidak ada jurnal pada periode yang dipilih.</td></tr>`;
    } else {
      jurnalAktif.forEach((j, idx) => {
        const ref = j.noBukti || `JV-${String(jurnalAktif.length - idx).padStart(3, '0')}`;
        (j.entries || []).forEach((ent, eIdx) => {
          const isKredit = (Number(ent.kredit) || 0) > 0;
          jurnalTbody.innerHTML += `
          <tr>
            <td style="font-family: 'JetBrains Mono', monospace; font-size: 0.8rem; white-space: nowrap;">
              ${eIdx === 0 ? `<strong style="color: var(--primary);">${escAkunHtml(ref)}</strong>` : ''}
            </td>
            <td style="font-size: 0.78rem; color: var(--text-muted); white-space: nowrap;">
              ${eIdx === 0 ? escAkunHtml(j.waktu) : ''}
            </td>
            <td style="padding-left: ${isKredit ? '30px' : '12px'};">
              <strong style="color: ${isKredit ? 'var(--text-secondary)' : 'var(--text-main)'};">${escAkunHtml(ent.akun)}</strong>
              ${eIdx === 0 ? `<div style="font-size: 0.76rem; color: var(--primary); margin-top: 2px;">${escAkunHtml(j.keterangan)}</div>` : ''}
            </td>
            <td class="text-right">${(Number(ent.debit) || 0) > 0 ? formatRp(ent.debit) : '-'}</td>
            <td class="text-right">${(Number(ent.kredit) || 0) > 0 ? formatRp(ent.kredit) : '-'}</td>
          </tr>
         `;
        });
      });
    }
  }

  // 2. Hitung Total Akun (periode untuk Laba Rugi, kumulatif untuk Neraca)
  const nilaiPersediaan = semuaBahan.reduce((sum, b) => sum + ((Number(b.stok) || 0) * (Number(b.hargaSatuan) || 0)), 0);
  const daftarPenjualan = penjualanAktif.map((p, idx) => parseTransaksiPenjualan(p, idx));
  const totalOmzet = daftarPenjualan.reduce((sum, p) => sum + p.omzet, 0);
  const totalHPP = daftarPenjualan.reduce((sum, p) => sum + p.hpp, 0);
  const labaKotor = totalOmzet - totalHPP;
  const totalBebanOps = bebanAktif.reduce((sum, b) => sum + (Number(b.nominal) || 0), 0);
  const labaBersih = labaKotor - totalBebanOps;
  const marginPersen = totalOmzet > 0 ? ((labaKotor / totalOmzet) * 100).toFixed(1) : '0.0';

  const semuaPenjualan = semuaPenjualanRaw.map((p, idx) => parseTransaksiPenjualan(p, idx));
  const omzetKumulatif = semuaPenjualan.reduce((sum, p) => sum + p.omzet, 0);
  const hppKumulatif = semuaPenjualan.reduce((sum, p) => sum + p.hpp, 0);
  const bebanKumulatif = semuaBeban.reduce((sum, b) => sum + (Number(b.nominal) || 0), 0);
  const labaBersihKumulatif = (omzetKumulatif - hppKumulatif) - bebanKumulatif;

  let persediaanBarangJadi = 0;
  let utangBTKL = 0;
  let akrualBOP = 0;
  let modalAwal = 0;
  semuaJurnal.forEach(j => {
    (j.entries || []).forEach(e => {
      const akun = String(e.akun || '');
      const deb = Number(e.debit) || 0;
      const kre = Number(e.kredit) || 0;
      if (akun.startsWith('103')) persediaanBarangJadi += (deb - kre);
      if (akun.startsWith('201')) utangBTKL += (kre - deb);
      if (akun.startsWith('202')) akrualBOP += (kre - deb);
      if (akun.startsWith('301')) modalAwal += (kre - deb);
    });
  });

  // 3. Update Dashboard KPI
  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setText('dash-kas', formatRp(db.kas));
  setText('dash-persediaan', formatRp(nilaiPersediaan));
  setText('dash-item-count', `${semuaBahan.length} jenis bahan baku`);
  setText('dash-omzet', formatRp(totalOmzet));
  setText('dash-trx-count', `${penjualanAktif.length} transaksi selesai`);
  setText('dash-laba', formatRp(labaKotor));
  setText('dash-margin', `${marginPersen}%`);

  renderDashboardObservations(daftarPenjualan);
  renderDashboardQuickList();

  const insightsEl = document.getElementById('dash-insights');
  if (insightsEl) {
    const totalAset = db.kas + nilaiPersediaan + persediaanBarangJadi;
    const foodCostRatio = totalOmzet > 0 ? Number(((totalHPP / totalOmzet) * 100).toFixed(1)) : 0;
    const targetFC = Number(db.settings?.targetFoodCost) || 35;
    const kasPct = totalAset > 0 ? Math.round((db.kas / totalAset) * 100) : 0;
    const stokPct = totalAset > 0 ? Math.round((nilaiPersediaan / totalAset) * 100) : 0;
    const bebanPct = totalOmzet > 0
      ? Math.min(100, (totalBebanOps / totalOmzet) * 100)
      : (totalBebanOps > 0 ? 100 : 0);
    const netMarginPct = totalOmzet > 0 ? ((labaBersih / totalOmzet) * 100).toFixed(1) : '0.0';
    const barW = val => (val <= 0 ? 0 : Math.min(100, Math.max(4, val)));

    const customIcons = db.settings?.insightIcons || {};
    const renderIcon = key => {
      const override = customIcons[key];
      if (typeof override === 'string' && override.trim()) {
        const trimmed = override.trim();
        if (trimmed.startsWith('<svg')) return trimmed;
        return `<span class="insight-custom-glyph">${escAkunHtml(trimmed.slice(0, 3))}</span>`;
      }
      return getInsightIconSvg(key);
    };

    const bars = [
      { key: 'foodCost', icoCls: foodCostRatio <= targetFC ? 'ico-green' : 'ico-amber', fillCls: foodCostRatio <= targetFC ? 'fill-green' : 'fill-amber', pct: barW(foodCostRatio), label: `Food Cost (Target ≤ ${targetFC}%)`, val: `${foodCostRatio}%` },
      { key: 'beban', icoCls: 'ico-amber', fillCls: 'fill-amber', pct: barW(bebanPct), label: `Beban Operasional (${bebanAktif.length} trx)`, val: formatRp(totalBebanOps) },
      { key: 'kas', icoCls: 'ico-navy', fillCls: 'fill-navy', pct: barW(kasPct), label: `Aset Lancar (Kas ${kasPct}%)`, val: formatRp(totalAset) },
      { key: 'persediaan', icoCls: 'ico-teal', fillCls: 'fill-teal', pct: barW(stokPct), label: `Persediaan (${semuaBahan.length} jenis)`, val: formatRp(nilaiPersediaan) },
      { key: 'laba', icoCls: labaBersih >= 0 ? 'ico-green' : 'ico-amber', fillCls: labaBersih >= 0 ? 'fill-green' : 'fill-amber', pct: barW(Math.max(0, Number(netMarginPct))), label: `Laba Bersih (${netMarginPct}%)`, val: formatRp(labaBersih) }
    ];

    insightsEl.innerHTML = bars.map(b => `
      <div class="insight-bar-item" data-insight-key="${b.key}">
        <div class="insight-ico-box ${b.icoCls}">${renderIcon(b.key)}</div>
        <div class="insight-bar-content">
          <div class="insight-bar-track">
            <div class="insight-bar-fill ${b.fillCls}" style="width: ${b.pct}%;"></div>
          </div>
          <div class="insight-bar-top">
            <span class="insight-bar-label">${escAkunHtml(b.label)}</span>
            <span class="insight-bar-val">${escAkunHtml(b.val)}</span>
          </div>
        </div>
      </div>
    `).join('');
  }

  const dashTrxTbody = document.getElementById('tabel-dash-transaksi');
  if (dashTrxTbody) {
    dashTrxTbody.innerHTML = '';
    const recentTrx = [...daftarPenjualan].reverse().slice(0, 8);
    if (recentTrx.length === 0) {
      dashTrxTbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 18px;">Belum ada transaksi penjualan tercatat.</td></tr>`;
    } else {
      recentTrx.forEach(p => {
        dashTrxTbody.innerHTML += `
          <tr>
            <td style="white-space: nowrap; font-family: 'JetBrains Mono', monospace; font-size: 0.82rem;"><strong style="color: var(--primary);">${escAkunHtml(p.noBukti)}</strong></td>
            <td style="font-size: 0.8rem; color: var(--text-muted); white-space: nowrap;">${escAkunHtml(p.waktu)}</td>
            <td><strong>${escAkunHtml(p.items)}</strong></td>
            <td class="text-right">${formatRp(p.omzet)}</td>
            <td class="text-right text-warning">${formatRp(p.hpp)}</td>
            <td class="text-right text-success"><strong>${formatRp(p.laba)}</strong></td>
          </tr>
        `;
      });
    }
  }

  renderFinanceChart();
  renderBukuBesar();

  // 6. Render Laporan Laba Rugi
  const periodeEl = document.getElementById('lr-periode');
  if (periodeEl) {
    if (periodeFilterMode === 'day') {
      periodeEl.textContent = `Untuk Tanggal ${calSelectedDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    } else if (periodeFilterMode === 'month') {
      periodeEl.textContent = `Untuk Bulan ${calViewDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}`;
    } else {
      periodeEl.textContent = `Untuk Periode yang Berakhir ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    }
  }

  const lrTable = document.getElementById('tabel-labarugi');
  if (lrTable) {
    const bebanPerAkun = {};
    bebanAktif.forEach(b => {
      bebanPerAkun[b.kategori] = (bebanPerAkun[b.kategori] || 0) + (Number(b.nominal) || 0);
    });

    const daftarAkunBeban = Object.keys(bebanPerAkun).sort();
    const rincianBebanHTML = daftarAkunBeban.length > 0
      ? daftarAkunBeban.map(akun => `
          <tr class="is-row-item">
            <td class="is-indent">${escAkunHtml(akun)}</td>
            <td class="text-right">${formatRp(bebanPerAkun[akun])}</td>
          </tr>
        `).join('')
      : `<tr class="is-row-item"><td class="is-indent" style="color: var(--text-muted); font-style: italic;">Belum ada beban operasional tercatat</td><td class="text-right">Rp&nbsp;0</td></tr>`;

    const bebanPajak = 0;
    const labaSebelumPajak = labaBersih;
    const labaSetelahPajak = labaSebelumPajak - bebanPajak;

    lrTable.innerHTML = `
      <tbody>
        <tr class="is-section-head"><td colspan="2">PENDAPATAN USAHA</td></tr>
        <tr class="is-row-item"><td class="is-indent">401 - Pendapatan Penjualan Bersih (POS &amp; Pesanan)</td><td class="text-right">${formatRp(totalOmzet)}</td></tr>
        <tr class="is-subtotal"><td>Total Pendapatan Usaha</td><td class="text-right">${formatRp(totalOmzet)}</td></tr>
        <tr class="is-section-head"><td colspan="2">BEBAN POKOK PENJUALAN (HPP)</td></tr>
        <tr class="is-row-item"><td class="is-indent">501 - Harga Pokok Penjualan (Bahan, BTKL &amp; BOP)</td><td class="text-right text-danger">(${formatRp(totalHPP)})</td></tr>
        <tr class="is-highlight-gross"><td>LABA KOTOR (GROSS PROFIT)</td><td class="text-right">${formatRp(labaKotor)}</td></tr>
        <tr class="is-section-head"><td colspan="2">BEBAN OPERASIONAL</td></tr>
        ${rincianBebanHTML}
        <tr class="is-subtotal"><td>Total Beban Operasional</td><td class="text-right text-danger">(${formatRp(totalBebanOps)})</td></tr>
        <tr class="is-row-item" style="border-top: 1.5px solid #cbd5e1;"><td><strong>Laba (Rugi) Sebelum Pajak</strong></td><td class="text-right"><strong>${formatRp(labaSebelumPajak)}</strong></td></tr>
        <tr class="is-row-item"><td class="is-indent">Beban Pajak Penghasilan (PPh)</td><td class="text-right">(${formatRp(bebanPajak)})</td></tr>
        <tr class="is-net-profit ${labaSetelahPajak < 0 ? 'is-loss' : ''}">
          <td>${labaSetelahPajak >= 0 ? 'LABA BERSIH USAHA (NET PROFIT)' : 'RUGI BERSIH USAHA (NET LOSS)'}</td>
          <td class="text-right">${labaSetelahPajak >= 0 ? formatRp(labaSetelahPajak) : '(' + formatRp(Math.abs(labaSetelahPajak)) + ')'}</td>
        </tr>
      </tbody>
    `;
  }

  // 7. Render Laporan Neraca (kumulatif agar seimbang)
  const totalAset = db.kas + nilaiPersediaan + persediaanBarangJadi;
  const totalPasiva = utangBTKL + akrualBOP + modalAwal + labaBersihKumulatif;

  const asetTable = document.getElementById('tabel-neraca-aset');
  const pasivaTable = document.getElementById('tabel-neraca-pasiva');
  if (asetTable && pasivaTable) {
    asetTable.innerHTML = `
      <thead><tr><th>Kode &amp; Nama Akun Aset</th><th class="text-right">Saldo (Rp)</th></tr></thead>
      <tbody>
        <tr><td>101 - Kas &amp; Setara Kas</td><td class="text-right">${formatRp(db.kas)}</td></tr>
        <tr><td>102 - Persediaan Bahan Baku</td><td class="text-right">${formatRp(nilaiPersediaan)}</td></tr>
        <tr><td>103 - Persediaan Barang Jadi</td><td class="text-right">${formatRp(persediaanBarangJadi)}</td></tr>
        <tr class="highlight-row"><td><strong>TOTAL ASET (AKTIVA)</strong></td><td class="text-right"><strong>${formatRp(totalAset)}</strong></td></tr>
      </tbody>
    `;

    pasivaTable.innerHTML = `
      <thead><tr><th>Kode &amp; Nama Akun Kewajiban &amp; Modal</th><th class="text-right">Saldo (Rp)</th></tr></thead>
      <tbody>
        <tr><td>201 - Utang Gaji / Tenaga Produksi</td><td class="text-right">${formatRp(utangBTKL)}</td></tr>
        <tr><td>202 - Akrual Biaya Overhead (BOP)</td><td class="text-right">${formatRp(akrualBOP)}</td></tr>
        <tr><td>301 - Modal Disetor Pemilik</td><td class="text-right">${formatRp(modalAwal)}</td></tr>
        <tr><td>302 - Laba Tahun Berjalan</td><td class="text-right">${formatRp(labaBersihKumulatif)}</td></tr>
        <tr class="highlight-row"><td><strong>TOTAL LIABILITAS &amp; EKUITAS</strong></td><td class="text-right"><strong>${formatRp(totalPasiva)}</strong></td></tr>
      </tbody>
    `;

    const badgeBalance = document.getElementById('status-balance');
    if (badgeBalance) {
      const selisih = Math.abs(Math.round(totalAset) - Math.round(totalPasiva));
      if (selisih <= 1) {
        badgeBalance.innerHTML = `<svg class="act-ico act-ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg><span>SEIMBANG (BALANCED)</span>`;
        badgeBalance.className = 'badge badge-green badge-with-ico';
      } else {
        badgeBalance.innerHTML = `<svg class="act-ico act-ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg><span>SELISIH ${formatRp(selisih)}</span>`;
        badgeBalance.className = 'badge badge-warning badge-with-ico';
      }
    }
  }

  injectTemplateCetakKorporat();
  renderAuditLog();
}


function renderBukuBesar() {
  const semuaJurnal = Array.isArray(db.jurnal) ? db.jurnal : [];
  const akunSet = new Set([
    '101 - Kas',
    '102 - Persediaan Bahan Baku',
    '301 - Modal Pemilik',
    '401 - Pendapatan Penjualan',
    '501 - Harga Pokok Penjualan (HPP)'
  ]);
  semuaJurnal.forEach(j => (j.entries || []).forEach(e => {
    if (e.akun) akunSet.add(e.akun);
  }));
  const daftarAkun = Array.from(akunSet).sort();

  const selectBB = document.getElementById('filter-akun-bb');
  if (selectBB) {
    const pilihanSebelumnya = selectBB.value || 'ALL';
    selectBB.innerHTML = `<option value="ALL">Semua Akun (Tampilan Lengkap)</option>`;
    daftarAkun.forEach(akun => {
      selectBB.innerHTML += `<option value="${escAkunHtml(akun)}">${escAkunHtml(akun)}</option>`;
    });
    selectBB.value = (pilihanSebelumnya === 'ALL' || daftarAkun.includes(pilihanSebelumnya))
      ? pilihanSebelumnya
      : 'ALL';
  }

  const filterDipilih = selectBB ? selectBB.value : 'ALL';
  const akunDitampilkan = filterDipilih === 'ALL' ? daftarAkun : [filterDipilih];
  const jurnalKronologis = [...getJurnalTersaring()].reverse();
  const jurnalSebelumnya = periodeFilterMode === 'all'
    ? []
    : [...semuaJurnal].reverse().filter(j => isWaktuSebelumPeriode(j.waktu));

  const summaryContainer = document.getElementById('ledger-summary-cards');
  if (summaryContainer) {
    const nilaiPersediaan = (db.bahan || []).reduce(
      (sum, b) => sum + ((Number(b.stok) || 0) * (Number(b.hargaSatuan) || 0)),
      0
    );
    const penjualanAktif = getPenjualanTersaring();
    const totalOmzet = penjualanAktif.reduce((sum, p) => sum + (Number(p.omzet ?? p.total ?? p.totalPenjualan) || 0), 0);
    const totalHPP = penjualanAktif.reduce((sum, p) => sum + (Number(p.hpp ?? p.totalHPP) || 0), 0);
    const suffixPeriode = periodeFilterMode === 'all' ? '' : ' • Periode Aktif';

    summaryContainer.innerHTML = `
      <div class="card kpi-card"><div class="stat-label">101 - Kas</div><div class="stat-value text-primary" style="font-size:1.3rem;">${formatRp(db.kas)}</div><div class="kpi-footer">Saldo Saat Ini (Debit)</div></div>
      <div class="card kpi-card"><div class="stat-label">102 - Persediaan</div><div class="stat-value text-warning" style="font-size:1.3rem;">${formatRp(nilaiPersediaan)}</div><div class="kpi-footer">Saldo Saat Ini (Debit)</div></div>
      <div class="card kpi-card"><div class="stat-label">401 - Pendapatan</div><div class="stat-value text-success" style="font-size:1.3rem;">${formatRp(totalOmzet)}</div><div class="kpi-footer">Saldo Normal Kredit${suffixPeriode}</div></div>
      <div class="card kpi-card"><div class="stat-label">501 - Beban Pokok (HPP)</div><div class="stat-value" style="font-size:1.3rem;">${formatRp(totalHPP)}</div><div class="kpi-footer">Saldo Normal Debit${suffixPeriode}</div></div>
    `;
  }

  const container = document.getElementById('ledger-accounts-container');
  if (!container) return;

  let html = '';
  akunDitampilkan.forEach(akun => {
    const [kodeAkun, ...namaParts] = akun.split(' - ');
    const namaAkun = namaParts.join(' - ') || akun;
    const isSaldoNormalDebit = kodeAkun.startsWith('1') || kodeAkun.startsWith('5') || kodeAkun.startsWith('6');
    const isAkunRiil = kodeAkun.startsWith('1') || kodeAkun.startsWith('2') || kodeAkun.startsWith('3');

    let saldoAwal = 0;
    if (periodeFilterMode !== 'all' && isAkunRiil) {
      jurnalSebelumnya.forEach(j => {
        (j.entries || []).forEach(ent => {
          if (ent.akun === akun) {
            const deb = Number(ent.debit) || 0;
            const kre = Number(ent.kredit) || 0;
            saldoAwal += isSaldoNormalDebit ? (deb - kre) : (kre - deb);
          }
        });
      });
    }

    let saldoBerjalan = saldoAwal;
    let totalDebit = 0;
    let totalKredit = 0;
    const barisMutasi = [];

    jurnalKronologis.forEach((j, idx) => {
      const ref = j.noBukti || `JV-${String(idx + 1).padStart(3, '0')}`;
      (j.entries || []).forEach(ent => {
        if (ent.akun === akun) {
          const deb = Number(ent.debit) || 0;
          const kre = Number(ent.kredit) || 0;
          totalDebit += deb;
          totalKredit += kre;
          saldoBerjalan += isSaldoNormalDebit ? (deb - kre) : (kre - deb);
          barisMutasi.push({ ref, waktu: j.waktu, keterangan: j.keterangan, debit: deb, kredit: kre, saldo: saldoBerjalan });
        }
      });
    });

    const tampilSaldoAwal = periodeFilterMode !== 'all' && isAkunRiil && Math.abs(saldoAwal) >= 0.01;
    if (filterDipilih === 'ALL' && barisMutasi.length === 0 && !tampilSaldoAwal) return;

    const saldoAwalRowHTML = tampilSaldoAwal
      ? `<tr class="ledger-opening-row">
          <td class="ledger-col-date"><span class="ledger-ref">SA</span></td>
          <td class="ledger-col-date"><span class="ledger-time">Sebelum periode</span></td>
          <td><strong>Saldo Awal Periode</strong></td>
          <td class="text-right">-</td>
          <td class="text-right">-</td>
          <td class="text-right ledger-saldo-cell"><strong>${formatRp(saldoAwal)}</strong></td>
        </tr>`
      : '';

    const mutasiRowsHTML = barisMutasi.length > 0
      ? barisMutasi.map((m, i) => `
          <tr class="${i === barisMutasi.length - 1 ? 'ledger-last-row' : ''}">
            <td class="ledger-col-date"><span class="ledger-ref">${escAkunHtml(m.ref)}</span></td>
            <td class="ledger-col-date"><span class="ledger-time">${escAkunHtml(m.waktu)}</span></td>
            <td>${escAkunHtml(m.keterangan)}</td>
            <td class="text-right">${m.debit > 0 ? formatRp(m.debit) : '-'}</td>
            <td class="text-right">${m.kredit > 0 ? formatRp(m.kredit) : '-'}</td>
            <td class="text-right ledger-saldo-cell"><strong>${formatRp(m.saldo)}</strong></td>
          </tr>
        `).join('')
      : `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 18px;">${tampilSaldoAwal ? 'Tidak ada mutasi baru pada periode ini.' : 'Belum ada mutasi transaksi pada akun ini.'}</td></tr>`;

    html += `
      <div class="ledger-account-card">
        <div class="ledger-card-top">
          <div class="ledger-title-group">
            <span class="ledger-code-pill">Akun ${escAkunHtml(kodeAkun)}</span>
            <h4>${escAkunHtml(namaAkun)}</h4>
          </div>
          <div class="ledger-meta-group">
            <span class="ledger-normal-tag">Saldo Normal: ${isSaldoNormalDebit ? 'Debit' : 'Kredit'}</span>
            <span class="ledger-end-balance">Saldo Akhir: <strong>${formatRp(saldoBerjalan)}</strong></span>
          </div>
        </div>
        <table class="ledger-modern-table">
          <thead>
            <tr>
              <th>No. Bukti</th>
              <th>Tanggal &amp; Waktu</th>
              <th>Keterangan Transaksi</th>
              <th class="text-right">Debit (Rp)</th>
              <th class="text-right">Kredit (Rp)</th>
              <th class="text-right">Saldo (Rp)</th>
            </tr>
          </thead>
          <tbody>${saldoAwalRowHTML}${mutasiRowsHTML}</tbody>
          <tfoot>
            <tr class="ledger-footer-row">
              <td colspan="3">Total Mutasi${periodeFilterMode !== 'all' ? ' Periode' : ''} &amp; Saldo Akhir Akun ${escAkunHtml(kodeAkun)}</td>
              <td class="text-right">${formatRp(totalDebit)}</td>
              <td class="text-right">${formatRp(totalKredit)}</td>
              <td class="text-right ledger-final-pill">${formatRp(saldoBerjalan)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    `;
  });

  container.innerHTML = html || `
    <div class="card" style="text-align: center; color: var(--text-muted); padding: 28px;">
      Belum ada mutasi transaksi Buku Besar pada periode ini.
    </div>
  `;
}

function renderFinanceChart() {
  const ctx = document.getElementById('financeChart');
  if (!ctx || typeof Chart === 'undefined') return;

  const sumber = getPenjualanTersaring();
  const offset = Math.max(0, sumber.length - 8);
  const rawRecent = sumber.slice(-8).map((s, idx) => parseTransaksiPenjualan(s, offset + idx));

  const chartRows = rawRecent.length === 0
    ? [{ noBukti: 'Belum Ada', omzet: 0, hpp: 0, laba: 0 }]
    : rawRecent.length === 1
      ? [{ noBukti: 'Awal', omzet: 0, hpp: 0, laba: 0 }, ...rawRecent]
      : rawRecent;

  if (financeChartInstance) financeChartInstance.destroy();

  financeChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: chartRows.map(s => s.noBukti),
      datasets: [
        { label: 'Omzet Penjualan', data: chartRows.map(s => s.omzet), borderColor: '#182230', backgroundColor: '#182230', borderWidth: 2.6, tension: 0.44, fill: false, pointRadius: 4 },
        { label: 'Beban Pokok (HPP)', data: chartRows.map(s => s.hpp), borderColor: '#f4bf63', backgroundColor: '#f4bf63', borderWidth: 2.4, tension: 0.44, fill: false, pointRadius: 3.5 },
        { label: 'Laba Kotor', data: chartRows.map(s => s.laba), borderColor: '#0c4d5f', backgroundColor: '#0c4d5f', borderWidth: 2, borderDash: [5, 4], tension: 0.44, fill: false, pointRadius: 3 }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { position: 'bottom', labels: { usePointStyle: true, pointStyle: 'circle', boxWidth: 8, padding: 14, color: '#4c586d', font: { size: 11, weight: '600' } } },
        tooltip: { backgroundColor: '#182230', titleColor: '#f4bf63', bodyColor: '#ffffff', padding: 12, cornerRadius: 12, callbacks: { label: context => ` ${context.dataset.label}: ${formatRp(context.parsed.y)}` } }
      },
      scales: {
        y: { beginAtZero: true, border: { display: false }, grid: { color: '#edf2f6' }, ticks: { color: '#7b869a', font: { size: 11 }, callback: val => val === 0 ? '0' : (Math.abs(val) >= 1000000 ? `${(val / 1000000).toLocaleString('id-ID', { maximumFractionDigits: 1 })}jt` : (Math.abs(val) >= 1000 ? `${Math.round(val / 1000)}rb` : val)) } },
        x: { border: { display: false }, grid: { display: false }, ticks: { color: '#7b869a', maxRotation: 0, font: { size: 11, weight: '600' } } }
      }
    }
  });
}

function exportJurnalCSV() {
  const esc = str => `"${String(str ?? '').replace(/"/g, '""')}"`;
  let csv = '\uFEFFNo Bukti,Waktu,Keterangan,Akun,Debit,Kredit\n';
  getJurnalTersaring().forEach(j => {
    (j.entries || []).forEach(e => {
      csv += `${esc(j.noBukti || '')},${esc(j.waktu)},${esc(j.keterangan)},${esc(e.akun)},${Number(e.debit) || 0},${Number(e.kredit) || 0}\n`;
    });
  });

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Jurnal_Umum_${(db.settings?.namaUsaha || 'Warung_Nusa_Iruss').replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showNotif('File Jurnal Umum (.CSV) berhasil diunduh.', 'success', 'Ekspor Berhasil');
}

function buatLogoCetakSvg(inisial, suffix) {
  return `<svg class="print-kop-logo-svg" viewBox="0 0 56 56" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="pk-bg-${suffix}" x1="4" y1="4" x2="52" y2="52" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#0c4d5f"></stop>
        <stop offset="100%" stop-color="#1e293b"></stop>
      </linearGradient>
      <linearGradient id="pk-ring-${suffix}" x1="8" y1="4" x2="48" y2="52" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#ffe7a6"></stop>
        <stop offset="50%" stop-color="#f4bf63"></stop>
        <stop offset="100%" stop-color="#b87314"></stop>
      </linearGradient>
    </defs>
    <path d="M28 3L49.5 15.2V40.8L28 53L6.5 40.8V15.2L28 3Z" fill="url(#pk-bg-${suffix})" stroke="url(#pk-ring-${suffix})" stroke-width="2.4"></path>
    <path d="M28 8L45 17.6V38.4L28 48L11 38.4V17.6L28 8Z" stroke="rgba(255,255,255,0.22)" stroke-width="1"></path>
    <text x="28" y="33.5" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="800" font-size="18" fill="#ffffff" letter-spacing="0.5">${inisial}</text>
    <circle cx="28" cy="43.2" r="2.1" fill="#f4bf63"></circle>
  </svg>`;
}

function injectTemplateCetakKorporat() {
  const s = db.settings || {};
  const namaUsaha = s.namaUsaha || 'Warung Nusa Iruss';
  const inisial = buatInisialRingkas(namaUsaha);
  const alamatUsaha = s.alamatUsaha || 'Jl. Brigjen H. Hasan Basri, Banjarmasin';
  const teleponUsaha = s.teleponUsaha || '';
  const namaPemilik = s.namaPemilik || '';

  const barisKontak1 = [alamatUsaha, teleponUsaha ? `Telp/WA: ${teleponUsaha}` : ''].filter(Boolean).join(' • ');
  const barisKontak2 = [
    s.emailUsaha ? `Email: ${s.emailUsaha}` : '',
    s.sosmedUsaha ? `Web/Sosmed: ${s.sosmedUsaha}` : '',
    s.npwpUsaha ? `NPWP/NIB: ${s.npwpUsaha}` : ''
  ].filter(Boolean).join(' • ');

  const tglCetak = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });

  const daftarLaporan = [
    { id: 'jurnal', judul: 'LAPORAN JURNAL UMUM', sub: 'GENERAL JOURNAL', kode: 'DOC-JU', icon: 'journal' },
    { id: 'bukubesar', judul: 'LAPORAN BUKU BESAR', sub: 'GENERAL LEDGER', kode: 'DOC-BB', icon: 'ledger' },
    { id: 'labarugi', judul: 'LAPORAN LABA RUGI', sub: 'INCOME STATEMENT', kode: 'DOC-LR', icon: 'chart' },
    { id: 'neraca', judul: 'LAPORAN POSISI KEUANGAN', sub: 'BALANCE SHEET (NERACA)', kode: 'DOC-NR', icon: 'scale' }
  ];

  daftarLaporan.forEach(lap => {
    const sec = document.getElementById(lap.id);
    if (!sec) return;

    const iconSvg = typeof getActionIconSvg === 'function' ? getActionIconSvg(lap.icon) : '';

    let kop = sec.querySelector('.print-kop-surat');
    if (!kop) {
      kop = document.createElement('div');
      kop.className = 'print-kop-surat';
      sec.insertBefore(kop, sec.firstChild);
    }
    kop.innerHTML = `
      <div class="print-kop-brand">
        <div class="print-kop-logo">${buatLogoCetakSvg(escAkunHtml(inisial), lap.id)}</div>
        <div class="print-kop-kiri">
          <h1>${escAkunHtml(namaUsaha)}</h1>
          <p>${escAkunHtml(barisKontak1)}</p>
          ${barisKontak2 ? `<p>${escAkunHtml(barisKontak2)}</p>` : ''}
          <p>${escAkunHtml(s.jenisUsaha ? s.jenisUsaha + ' — ' : '')}Divisi Keuangan &amp; Akuntansi • IDR</p>
        </div>
      </div>
      <div class="print-kop-kanan">
        <div class="print-doc-pill">${iconSvg}<span>${escAkunHtml(lap.kode)} • SAK EMKM</span></div>
        <div class="doc-title">${escAkunHtml(lap.judul)}</div>
        <div class="doc-sub">${escAkunHtml(lap.sub)}</div>
        <div class="doc-meta">Dicetak: ${escAkunHtml(tglCetak)}</div>
      </div>
      <div class="print-accent-bar"></div>
    `;

    let sig = sec.querySelector('.print-signature-box');
    if (!sig) {
      sig = document.createElement('div');
      sig.className = 'print-signature-box';
      sec.appendChild(sig);
    }
    sig.innerHTML = `
      <div class="sig-col">
        <div>Disiapkan Oleh,</div>
        <div class="sig-space"></div>
        <div class="sig-name">Bagian Akuntansi</div>
      </div>
      <div class="sig-col">
        <div>Mengetahui &amp; Menyetujui,</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escAkunHtml(namaPemilik || 'Pemilik / Pimpinan')}</div>
        ${namaPemilik ? '<div style="font-size: 8pt; color: #475569; margin-top: 2px;">Pemilik / Pimpinan</div>' : ''}
      </div>
    `;
  });
}

document.addEventListener('DOMContentLoaded', () => {
  if (typeof renderAllModules === 'function') renderAllModules();
});

function renderAuditLog() {
  const tbody = document.getElementById('tabel-auditlog');
  if (!tbody) return;

  const filterRole = document.getElementById('filter-audit-role')?.value || 'ALL';
  const list = (db.auditLog || []).filter(l => filterRole === 'ALL' || l.role === filterRole);

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted); padding:18px;">Belum ada aktivitas tercatat.</td></tr>`;
    return;
  }

 tbody.innerHTML = list.map(l => {
    const badgeCls = l.severity === 'danger'
      ? 'badge-danger'
      : l.severity === 'warning'
        ? 'badge-warning'
        : l.severity === 'success'
          ? 'badge-green'
          : 'badge-blue';
    return `
      <tr>
        <td style="white-space:nowrap; font-size:0.78rem; color:var(--text-muted);">${escAkunHtml(l.waktu)}</td>
        <td><strong>${escAkunHtml(l.roleLabel)}</strong><div style="font-size:0.74rem; color:var(--text-muted);">${escAkunHtml(l.user)}</div></td>
        <td>${escAkunHtml(l.modul)}</td>
        <td><span class="badge ${badgeCls}">${escAkunHtml(l.aksi)}</span></td>
        <td style="font-size:0.82rem;">${escAkunHtml(l.detail)}</td>
      </tr>
    `;
  }).join('');
}

function exportAuditLogCSV() {
  const esc = str => `"${String(str ?? '').replace(/"/g, '""')}"`;
  let csv = '\uFEFFWaktu,Divisi,User,Modul,Aksi,Detail\n';
  (db.auditLog || []).forEach(l => {
    csv += `${esc(l.waktu)},${esc(l.roleLabel)},${esc(l.user)},${esc(l.modul)},${esc(l.aksi)},${esc(l.detail)}\n`;
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Audit_Log_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}