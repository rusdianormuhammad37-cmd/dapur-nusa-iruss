let financeChartInstance = null;

function parseTransaksiPenjualan(p, idx) {
  const omzet = Number(p.omzet ?? p.total ?? p.totalPenjualan ?? p.pendapatan ?? p.harga) || 0;
  const hpp = Number(p.hpp ?? p.totalHPP ?? p.modal) || 0;

  let namaItem = p.items || p.item || p.menu || p.namaMenu || p.keterangan;
  if (Array.isArray(namaItem)) {
    namaItem = namaItem.map(x => `${x.nama || x.menu?.nama || 'Menu'} (${x.qty || 1}x)`).join(', ');
  }
  if (!namaItem || namaItem === 'undefined') {
    const jurnalTerkait = db.jurnal.find(j => j.waktu === p.waktu && j.keterangan.includes('Penjualan'));
    namaItem = jurnalTerkait
      ? jurnalTerkait.keterangan.replace('Penjualan POS: ', '')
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
  const noBukti = `PI-${String(db.jurnal.length + 1).padStart(3, '0')}`;
  db.jurnal.unshift({
    noBukti,
    waktu: new Date().toLocaleString('id-ID'),
    keterangan: `Pembelian Bahan Baku: ${nama} (${stok} ${satuan})`,
    entries: [
      { akun: '102 - Persediaan Bahan Baku', debit: totalHarga, kredit: 0 },
      { akun: '101 - Kas', debit: 0, kredit: totalHarga }
    ]
  });
}

function catatJurnalPenyesuaianPersediaan(namaBahan, selisih, alasan) {
  const nilai = Math.abs(selisih);
  if (nilai <= 0.01) return;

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
}

function catatBebanOperasional(e) {
  e.preventDefault();
  const kategori = document.getElementById('beban-kategori').value;
  const ket = document.getElementById('beban-keterangan').value.trim();
  const nominal = parseFloat(document.getElementById('beban-nominal').value);

  if (!ket || isNaN(nominal) || nominal <= 0) {
    showNotif('Masukkan keterangan dan nominal beban yang valid.', 'warning', 'Data Tidak Valid');
    return;
  }

  if (db.kas < nominal) {
    showNotif('Saldo Kas tidak mencukupi untuk membayar beban operasional ini.', 'error', 'Saldo Kas Kurang');
    return;
  }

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

  e.target.reset();
  saveDB();
  showNotif(`Beban operasional (${noBukti}) tercatat dan memotong saldo Kas.`, 'success', 'Jurnal Diposting');
}

function renderAkuntansi() {
  const tglEl = document.getElementById('current-date');
  if (tglEl) {
    const opsi = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    tglEl.textContent = new Date().toLocaleDateString('id-ID', opsi) + ' • Monitoring Keuangan & Akuntansi Biaya';
  }

  // 1. Render Jurnal Umum
  const jurnalTbody = document.getElementById('tabel-jurnal');
  const badgeJurnal = document.getElementById('jurnal-count-badge');
  if (badgeJurnal) badgeJurnal.textContent = `${db.jurnal.length} Transaksi Jurnal`;

  if (jurnalTbody) {
    jurnalTbody.innerHTML = '';
    db.jurnal.forEach((j, idx) => {
      const ref = j.noBukti || `JV-${String(db.jurnal.length - idx).padStart(3, '0')}`;
      j.entries.forEach((ent, eIdx) => {
        const isKredit = ent.kredit > 0;
        jurnalTbody.innerHTML += `
        <tr>
          <td style="font-family: 'JetBrains Mono', monospace; font-size: 0.8rem; white-space: nowrap;">
            ${eIdx === 0 ? `<strong style="color: var(--primary);">${ref}</strong>` : ''}
          </td>
          <td style="font-size: 0.78rem; color: var(--text-muted); white-space: nowrap;">
            ${eIdx === 0 ? j.waktu : ''}
          </td>
          <td style="padding-left: ${isKredit ? '30px' : '12px'};">
            <strong style="color: ${isKredit ? 'var(--text-secondary)' : 'var(--text-main)'};">${ent.akun}</strong>
            ${eIdx === 0 ? `<div style="font-size: 0.76rem; color: var(--primary); margin-top: 2px;">${j.keterangan}</div>` : ''}
          </td>
          <td class="text-right">${ent.debit > 0 ? formatRp(ent.debit) : '-'}</td>
          <td class="text-right">${ent.kredit > 0 ? formatRp(ent.kredit) : '-'}</td>
        </tr>
       `;
      });
    });
  }

  // 2. Hitung Total Akun
  const nilaiPersediaan = db.bahan.reduce((sum, b) => sum + (b.stok * b.hargaSatuan), 0);
  const daftarPenjualan = db.penjualan.map((p, idx) => parseTransaksiPenjualan(p, idx));
  const totalOmzet = daftarPenjualan.reduce((sum, p) => sum + p.omzet, 0);
  const totalHPP = daftarPenjualan.reduce((sum, p) => sum + p.hpp, 0);
  const labaKotor = totalOmzet - totalHPP;
  const totalBebanOps = db.bebanOperasional.reduce((sum, b) => sum + b.nominal, 0);
  const labaBersih = labaKotor - totalBebanOps;
  const marginPersen = totalOmzet > 0 ? ((labaKotor / totalOmzet) * 100).toFixed(1) : '0.0';

  let utangBTKL = 0;
  let akrualBOP = 0;
  let modalAwal = 0;
  db.jurnal.forEach(j => {
    j.entries.forEach(e => {
      if (e.akun.startsWith('201')) utangBTKL += (e.kredit - e.debit);
      if (e.akun.startsWith('202')) akrualBOP += (e.kredit - e.debit);
      if (e.akun.startsWith('301')) modalAwal += (e.kredit - e.debit);
    });
  });

  // 3. Update Dashboard KPI & Insights
  document.getElementById('dash-kas').textContent = formatRp(db.kas);
  document.getElementById('dash-persediaan').textContent = formatRp(nilaiPersediaan);
  document.getElementById('dash-item-count').textContent = `${db.bahan.length} jenis bahan baku`;
  document.getElementById('dash-omzet').textContent = formatRp(totalOmzet);
  document.getElementById('dash-trx-count').textContent = `${db.penjualan.length} transaksi selesai`;
  document.getElementById('dash-laba').textContent = formatRp(labaKotor);
  document.getElementById('dash-margin').textContent = `${marginPersen}%`;

  const insightsEl = document.getElementById('dash-insights');
  if (insightsEl) {
    const totalAset = db.kas + nilaiPersediaan;
    const foodCostRatio = totalOmzet > 0 ? Number(((totalHPP / totalOmzet) * 100).toFixed(1)) : 0;
    const targetFC = Number(db.settings?.targetFoodCost) || 35;
    insightsEl.innerHTML = `
      <div class="insight-item">
        <div>
          <div class="insight-title">Total Aset Lancar</div>
          <div class="insight-sub">Kas Tunai + Nilai Persediaan Bahan</div>
        </div>
        <strong class="text-primary">${formatRp(totalAset)}</strong>
      </div>
      <div class="insight-item">
        <div>
          <div class="insight-title">Rasio Food Cost (HPP)</div>
          <div class="insight-sub">Target ideal maksimal ${targetFC}% dari omzet</div>
        </div>
        <span class="badge ${foodCostRatio <= targetFC ? 'badge-green' : 'badge-warning'}">${foodCostRatio}%</span>
      </div>
      <div class="insight-item">
        <div>
          <div class="insight-title">Beban Operasional</div>
          <div class="insight-sub">${db.bebanOperasional.length} transaksi pengeluaran tercatat</div>
        </div>
        <strong class="text-danger">${formatRp(totalBebanOps)}</strong>
      </div>
      <div class="insight-item">
        <div>
          <div class="insight-title">Laba Bersih Usaha</div>
          <div class="insight-sub">Laba Kotor dikurangi Beban Operasional</div>
        </div>
        <strong class="${labaBersih >= 0 ? 'text-success' : 'text-danger'}">${formatRp(labaBersih)}</strong>
      </div>
    `;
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
            <td style="white-space: nowrap; font-family: 'JetBrains Mono', monospace; font-size: 0.82rem;">
              <strong style="color: var(--primary);">${p.noBukti}</strong>
            </td>
            <td style="font-size: 0.8rem; color: var(--text-muted); white-space: nowrap;">
              ${p.waktu}
            </td>
            <td><strong>${p.items}</strong></td>
            <td class="text-right">${formatRp(p.omzet)}</td>
            <td class="text-right text-warning">${formatRp(p.hpp)}</td>
            <td class="text-right text-success"><strong>${formatRp(p.laba)}</strong></td>
          </tr>
        `;
      });
    }
  }

  // 4. Render Grafik Dashboard
  renderFinanceChart();

  // 5. Render Buku Besar
  renderBukuBesar();

  // 6. Render Laporan Laba Rugi (Multi-Step SAK EMKM)
  const periodeEl = document.getElementById('lr-periode');
  if (periodeEl) {
    const tglPeriode = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    periodeEl.textContent = `Untuk Periode yang Berakhir ${tglPeriode}`;
  }

  const lrTable = document.getElementById('tabel-labarugi');
  if (lrTable) {
    const bebanPerAkun = {};
    db.bebanOperasional.forEach(b => {
      bebanPerAkun[b.kategori] = (bebanPerAkun[b.kategori] || 0) + b.nominal;
    });

    const daftarAkunBeban = Object.keys(bebanPerAkun).sort();
    const rincianBebanHTML = daftarAkunBeban.length > 0
      ? daftarAkunBeban.map(akun => `
          <tr class="is-row-item">
            <td class="is-indent">${akun}</td>
            <td class="text-right">${formatRp(bebanPerAkun[akun])}</td>
          </tr>
        `).join('')
      : `
          <tr class="is-row-item">
            <td class="is-indent" style="color: var(--text-muted); font-style: italic;">Belum ada beban operasional tercatat</td>
            <td class="text-right">Rp&nbsp;0</td>
          </tr>
        `;

    const bebanPajak = 0;
    const labaSebelumPajak = labaBersih;
    const labaSetelahPajak = labaSebelumPajak - bebanPajak;

    lrTable.innerHTML = `
      <tbody>
        <tr class="is-section-head">
          <td colspan="2">PENDAPATAN USAHA</td>
        </tr>
        <tr class="is-row-item">
          <td class="is-indent">401 - Pendapatan Penjualan Bersih (POS & Pesanan)</td>
          <td class="text-right">${formatRp(totalOmzet)}</td>
        </tr>
        <tr class="is-subtotal">
          <td>Total Pendapatan Usaha</td>
          <td class="text-right">${formatRp(totalOmzet)}</td>
        </tr>

        <tr class="is-section-head">
          <td colspan="2">BEBAN POKOK PENJUALAN (HPP)</td>
        </tr>
        <tr class="is-row-item">
          <td class="is-indent">501 - Harga Pokok Penjualan (Bahan, BTKL & BOP)</td>
          <td class="text-right text-danger">(${formatRp(totalHPP)})</td>
        </tr>
        <tr class="is-highlight-gross">
          <td>LABA KOTOR (GROSS PROFIT)</td>
          <td class="text-right">${formatRp(labaKotor)}</td>
        </tr>

        <tr class="is-section-head">
          <td colspan="2">BEBAN OPERASIONAL</td>
        </tr>
        ${rincianBebanHTML}
        <tr class="is-subtotal">
          <td>Total Beban Operasional</td>
          <td class="text-right text-danger">(${formatRp(totalBebanOps)})</td>
        </tr>

        <tr class="is-row-item" style="border-top: 1.5px solid #cbd5e1;">
          <td><strong>Laba (Rugi) Sebelum Pajak</strong></td>
          <td class="text-right"><strong>${formatRp(labaSebelumPajak)}</strong></td>
        </tr>
        <tr class="is-row-item">
          <td class="is-indent">Beban Pajak Penghasilan (PPh)</td>
          <td class="text-right">(${formatRp(bebanPajak)})</td>
        </tr>
        <tr class="is-net-profit ${labaSetelahPajak < 0 ? 'is-loss' : ''}">
          <td>${labaSetelahPajak >= 0 ? 'LABA BERSIH USAHA (NET PROFIT)' : 'RUGI BERSIH USAHA (NET LOSS)'}</td>
          <td class="text-right">${labaSetelahPajak >= 0 ? formatRp(labaSetelahPajak) : '(' + formatRp(Math.abs(labaSetelahPajak)) + ')'}</td>
        </tr>
      </tbody>
    `;
  }

  // 7. Render Laporan Neraca
  const totalAset = db.kas + nilaiPersediaan;
  const totalPasiva = utangBTKL + akrualBOP + modalAwal + labaBersih;

  const asetTable = document.getElementById('tabel-neraca-aset');
  const pasivaTable = document.getElementById('tabel-neraca-pasiva');
  if (asetTable && pasivaTable) {
    asetTable.innerHTML = `
      <thead><tr><th>Kode & Nama Akun Aset</th><th class="text-right">Saldo (Rp)</th></tr></thead>
      <tbody>
        <tr><td>101 - Kas & Setara Kas</td><td class="text-right">${formatRp(db.kas)}</td></tr>
        <tr><td>102 - Persediaan Bahan Baku</td><td class="text-right">${formatRp(nilaiPersediaan)}</td></tr>
        <tr class="highlight-row"><td><strong>TOTAL ASET (AKTIVA)</strong></td><td class="text-right"><strong>${formatRp(totalAset)}</strong></td></tr>
      </tbody>
    `;

    pasivaTable.innerHTML = `
      <thead><tr><th>Kode & Nama Akun Kewajiban & Modal</th><th class="text-right">Saldo (Rp)</th></tr></thead>
      <tbody>
        <tr><td>201 - Utang Gaji / Tenaga Produksi</td><td class="text-right">${formatRp(utangBTKL)}</td></tr>
        <tr><td>202 - Akrual Biaya Overhead (BOP)</td><td class="text-right">${formatRp(akrualBOP)}</td></tr>
        <tr><td>301 - Modal Disetor Pemilik</td><td class="text-right">${formatRp(modalAwal)}</td></tr>
        <tr><td>302 - Laba Tahun Berjalan</td><td class="text-right">${formatRp(labaBersih)}</td></tr>
        <tr class="highlight-row"><td><strong>TOTAL LIABILITAS & EKUITAS</strong></td><td class="text-right"><strong>${formatRp(totalPasiva)}</strong></td></tr>
      </tbody>
    `;

    const badgeBalance = document.getElementById('status-balance');
    if (badgeBalance) {
      const selisih = Math.abs(Math.round(totalAset) - Math.round(totalPasiva));
      if (selisih <= 1) {
        badgeBalance.textContent = '✔ SEIMBANG (BALANCED)';
        badgeBalance.className = 'badge badge-green';
      } else {
        badgeBalance.textContent = `⚠ SELISIH ${formatRp(selisih)}`;
        badgeBalance.className = 'badge badge-warning';
      }
    }
  }

  injectTemplateCetakKorporat();
}

function renderBukuBesar() {
  const akunSet = new Set([
    '101 - Kas',
    '102 - Persediaan Bahan Baku',
    '301 - Modal Pemilik',
    '401 - Pendapatan Penjualan',
    '501 - Harga Pokok Penjualan (HPP)'
  ]);
  db.jurnal.forEach(j => j.entries.forEach(e => akunSet.add(e.akun)));
  const daftarAkun = Array.from(akunSet).sort();

  const selectBB = document.getElementById('filter-akun-bb');
  if (selectBB) {
    const pilihanSebelumnya = selectBB.value || 'ALL';
    selectBB.innerHTML = `<option value="ALL">📑 Semua Akun (Tampilan Lengkap)</option>`;
    daftarAkun.forEach(akun => {
      selectBB.innerHTML += `<option value="${akun}">${akun}</option>`;
    });
    selectBB.value = (pilihanSebelumnya === 'ALL' || daftarAkun.includes(pilihanSebelumnya))
      ? pilihanSebelumnya
      : 'ALL';
  }

  const filterDipilih = selectBB ? selectBB.value : 'ALL';
  const akunDitampilkan = filterDipilih === 'ALL' ? daftarAkun : [filterDipilih];
  const jurnalKronologis = [...db.jurnal].reverse();

  const summaryContainer = document.getElementById('ledger-summary-cards');
  if (summaryContainer) {
    const nilaiPersediaan = db.bahan.reduce((sum, b) => sum + (b.stok * b.hargaSatuan), 0);
    const totalOmzet = db.penjualan.reduce((sum, p) => sum + (Number(p.omzet ?? p.total ?? p.totalPenjualan) || 0), 0);
    const totalHPP = db.penjualan.reduce((sum, p) => sum + (Number(p.hpp ?? p.totalHPP) || 0), 0);

    summaryContainer.innerHTML = `
      <div class="card kpi-card"><div class="stat-label">101 - Kas</div><div class="stat-value text-primary" style="font-size:1.3rem;">${formatRp(db.kas)}</div><div class="kpi-footer">Saldo Normal Debit</div></div>
      <div class="card kpi-card"><div class="stat-label">102 - Persediaan</div><div class="stat-value text-warning" style="font-size:1.3rem;">${formatRp(nilaiPersediaan)}</div><div class="kpi-footer">Saldo Normal Debit</div></div>
      <div class="card kpi-card"><div class="stat-label">401 - Pendapatan</div><div class="stat-value text-success" style="font-size:1.3rem;">${formatRp(totalOmzet)}</div><div class="kpi-footer">Saldo Normal Kredit</div></div>
      <div class="card kpi-card"><div class="stat-label">501 - Beban Pokok (HPP)</div><div class="stat-value" style="font-size:1.3rem;">${formatRp(totalHPP)}</div><div class="kpi-footer">Saldo Normal Debit</div></div>
    `;
  }

  const container = document.getElementById('ledger-accounts-container');
  if (!container) return;

  let html = '';
  akunDitampilkan.forEach(akun => {
    const [kodeAkun, ...namaParts] = akun.split(' - ');
    const namaAkun = namaParts.join(' - ') || akun;
    const isSaldoNormalDebit = kodeAkun.startsWith('1') || kodeAkun.startsWith('5') || kodeAkun.startsWith('6');

    let saldoBerjalan = 0;
    let totalDebit = 0;
    let totalKredit = 0;
    const barisMutasi = [];

    jurnalKronologis.forEach((j, idx) => {
      const ref = j.noBukti || `JV-${String(idx + 1).padStart(3, '0')}`;
      j.entries.forEach(ent => {
        if (ent.akun === akun) {
          totalDebit += ent.debit;
          totalKredit += ent.kredit;
          saldoBerjalan += isSaldoNormalDebit ? (ent.debit - ent.kredit) : (ent.kredit - ent.debit);
          barisMutasi.push({
            ref,
            waktu: j.waktu,
            keterangan: j.keterangan,
            debit: ent.debit,
            kredit: ent.kredit,
            saldo: saldoBerjalan
          });
        }
      });
    });

    if (filterDipilih === 'ALL' && barisMutasi.length === 0) return;

    const rowsHTML = barisMutasi.length > 0
      ? barisMutasi.map((m, i) => {
          const isLast = i === barisMutasi.length - 1;
          return `
            <tr class="${isLast ? 'ledger-last-row' : ''}">
              <td class="ledger-col-date"><span class="ledger-ref">${m.ref}</span></td>
              <td class="ledger-col-date"><span class="ledger-time">${m.waktu}</span></td>
              <td>${m.keterangan}</td>
              <td class="text-right">${m.debit > 0 ? formatRp(m.debit) : '-'}</td>
              <td class="text-right">${m.kredit > 0 ? formatRp(m.kredit) : '-'}</td>
              <td class="text-right ledger-saldo-cell">
                <strong>${formatRp(m.saldo)}</strong>
              </td>
            </tr>
          `;
        }).join('')
      : `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 18px;">Belum ada mutasi transaksi pada akun ini.</td></tr>`;

    html += `
      <div class="ledger-account-card">
        <div class="ledger-card-top">
          <div class="ledger-title-group">
            <span class="ledger-code-pill">Akun ${kodeAkun}</span>
            <h4>${namaAkun}</h4>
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
              <th>Tanggal & Waktu</th>
              <th>Keterangan Transaksi</th>
              <th class="text-right">Debit (Rp)</th>
              <th class="text-right">Kredit (Rp)</th>
              <th class="text-right">Saldo (Rp)</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHTML}
          </tbody>
          <tfoot>
            <tr class="ledger-footer-row">
              <td colspan="3">Total Mutasi & Saldo Akhir Akun ${kodeAkun}</td>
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
      Belum ada mutasi transaksi Buku Besar tercatat.
    </div>
  `;
}

function renderFinanceChart() {
  const ctx = document.getElementById('financeChart');
  if (!ctx || typeof Chart === 'undefined') return;

  const offset = Math.max(0, db.penjualan.length - 6);
  const recentSales = db.penjualan
    .slice(-6)
    .map((s, idx) => parseTransaksiPenjualan(s, offset + idx));
  const labels = recentSales.length > 0 ? recentSales.map(s => s.noBukti) : ['Belum Ada Transaksi'];
  const dataOmzet = recentSales.length > 0 ? recentSales.map(s => s.omzet) : [0];
  const dataHPP = recentSales.length > 0 ? recentSales.map(s => s.hpp) : [0];
  const dataLaba = recentSales.length > 0 ? recentSales.map(s => s.laba) : [0];
  
  if (financeChartInstance) financeChartInstance.destroy();

  financeChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Omzet Penjualan', data: dataOmzet, backgroundColor: '#2563eb', borderRadius: 6 },
        { label: 'Beban Pokok (HPP)', data: dataHPP, backgroundColor: '#f59e0b', borderRadius: 6 },
        { label: 'Laba Kotor', data: dataLaba, backgroundColor: '#10b981', borderRadius: 6 }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } },
      scales: {
        y: { beginAtZero: true, grid: { color: '#f1f5f9' } },
        x: { grid: { display: false } }
      }
    }
  });
}

function exportJurnalCSV() {
  const esc = str => `"${String(str ?? '').replace(/"/g, '""')}"`;
  let csv = 'No Bukti,Waktu,Keterangan,Akun,Debit,Kredit\n';
  db.jurnal.forEach(j => {
    j.entries.forEach(e => {
      csv += `${esc(j.noBukti || '')},${esc(j.waktu)},${esc(j.keterangan)},${esc(e.akun)},${e.debit},${e.kredit}\n`;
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

function injectTemplateCetakKorporat() {
  const escHtml = str => String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const s = db.settings || {};
  const namaUsaha = s.namaUsaha || 'Warung Nusa Iruss';
  const alamatUsaha = s.alamatUsaha || 'Jl. Brigjen H. Hasan Basri, Banjarmasin';
  const teleponUsaha = s.teleponUsaha || '';
  const namaPemilik = s.namaPemilik || '';

  const barisKontak1 = [alamatUsaha, teleponUsaha ? `Telp/WA: ${teleponUsaha}` : ''].filter(Boolean).join(' • ');
  const barisKontak2 = [
    s.emailUsaha ? `Email: ${s.emailUsaha}` : '',
    s.sosmedUsaha ? `Web/Sosmed: ${s.sosmedUsaha}` : '',
    s.npwpUsaha ? `NPWP/NIB: ${s.npwpUsaha}` : ''
  ].filter(Boolean).join(' • ');

  const tglCetak = new Date().toLocaleDateString('id-ID', {
    day: '2-digit', month: 'long', year: 'numeric'
  });

  const daftarLaporan = [
    { id: 'jurnal', judul: 'LAPORAN JURNAL UMUM (GENERAL JOURNAL)' },
    { id: 'bukubesar', judul: 'LAPORAN BUKU BESAR (GENERAL LEDGER)' },
    { id: 'labarugi', judul: 'LAPORAN LABA RUGI (INCOME STATEMENT)' },
    { id: 'neraca', judul: 'LAPORAN POSISI KEUANGAN (NERACA)' }
  ];

  daftarLaporan.forEach(lap => {
    const sec = document.getElementById(lap.id);
    if (!sec) return;

    let kop = sec.querySelector('.print-kop-surat');
    if (!kop) {
      kop = document.createElement('div');
      kop.className = 'print-kop-surat';
      sec.insertBefore(kop, sec.firstChild);
    }
    kop.innerHTML = `
      <div class="print-kop-kiri">
        <h1>${escHtml(namaUsaha)}</h1>
        <p>${escHtml(barisKontak1)}</p>
        ${barisKontak2 ? `<p>${escHtml(barisKontak2)}</p>` : ''}
        <p>${escHtml(s.jenisUsaha ? s.jenisUsaha + ' — ' : '')}Divisi Keuangan &amp; Akuntansi — Mata Uang: Rupiah (IDR)</p>
      </div>
      <div class="print-kop-kanan">
        <div class="doc-title">${escHtml(lap.judul)}</div>
        <div class="doc-meta">Tanggal Cetak: ${escHtml(tglCetak)}</div>
      </div>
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
        <div class="sig-name">${escHtml(namaPemilik || 'Pemilik / Pimpinan')}</div>
        ${namaPemilik ? '<div style="font-size: 8pt; color: #475569; margin-top: 2px;">Pemilik / Pimpinan</div>' : ''}
      </div>
    `;
  });
}

document.addEventListener('DOMContentLoaded', () => {
  renderAllModules();
});