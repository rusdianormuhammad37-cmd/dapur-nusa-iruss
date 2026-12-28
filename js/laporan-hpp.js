function getDataLaporanHPP() {
  const query = (document.getElementById('lhpp-search')?.value || '').trim().toLowerCase();
  const statusFilter = document.getElementById('lhpp-filter-status')?.value || 'semua';
  const menus = Array.isArray(db.menu) ? db.menu : [];

  return menus
    .map(m => {
      const qtyProd = Math.max(1, Number(m.jumlahProduksi || m.porsiProduksi || 1) || 1);
      const bbbBatch = Math.round(typeof hitungTotalBBBMenu === 'function' ? hitungTotalBBBMenu(m) : 0);
      const btklBatch = Math.max(0, Math.round(Number(m.btkl) || 0));
      const bopBatch = Math.max(0, Math.round(Number(m.bop) || 0));
      const totalBatch = bbbBatch + btklBatch + bopBatch;
      const hppPerPorsi = totalBatch / qtyProd;
      const hargaJual = Math.max(0, Number(m.hargaJual) || 0);
      const stokJadi = Math.max(0, Number(m.stokJadi) || 0);
      const nilaiJadi = Math.max(0, Number(m.nilaiJadi) || (stokJadi * hppPerPorsi));
      const isPending =
        m.statusBiaya === 'belum_dinilai' ||
        hargaJual <= 0 ||
        m.resepDiubahOps === true ||
        m.resepDiubahGudang === true;
      const marginPct = hargaJual > 0 ? ((hargaJual - hppPerPorsi) / hargaJual) * 100 : null;

      return {
        id: m.id,
        nama: m.nama || '-',
        qtyProd,
        bbbBatch,
        btklBatch,
        bopBatch,
        totalBatch,
        hppPerPorsi,
        hargaJual,
        marginPct,
        stokJadi,
        nilaiJadi,
        isPending
      };
    })
    .filter(item => {
      if (query && !item.nama.toLowerCase().includes(query)) return false;
      if (statusFilter === 'final' && item.isPending) return false;
      if (statusFilter === 'pending' && !item.isPending) return false;
      return true;
    });
}

function renderLaporanHPP() {
  const tbody = document.getElementById('tabel-laporan-hpp');
  const tfoot = document.getElementById('tfoot-laporan-hpp');
  if (!tbody) return;

  const rows = getDataLaporanHPP();

  let sumBBB = 0;
  let sumBTKL = 0;
  let sumBOP = 0;
  let sumBatch = 0;
  let sumStokJadi = 0;
  let sumNilaiJadi = 0;

  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="10" style="text-align:center; color:var(--text-muted); padding:18px;">Tidak ada data HPP sesuai filter.</td></tr>`;
    if (tfoot) tfoot.innerHTML = '';
  } else {
    tbody.innerHTML = rows.map(r => {
      sumBBB += r.bbbBatch;
      sumBTKL += r.btklBatch;
      sumBOP += r.bopBatch;
      sumBatch += r.totalBatch;
      sumStokJadi += r.stokJadi;
      sumNilaiJadi += r.nilaiJadi;

      const statusBadge = r.isPending
        ? '<span class="badge badge-warning" style="margin-left:6px;">Perlu Review</span>'
        : '<span class="badge badge-green" style="margin-left:6px;">Final</span>';

      const marginText = r.marginPct === null
        ? '<span class="badge badge-warning">-</span>'
        : `<span class="badge ${r.marginPct >= 0 ? 'badge-green' : 'badge-danger'}">${r.marginPct.toFixed(1)}%</span>`;

      return `
        <tr>
          <td><strong>${escPersHtml(r.nama)}</strong>${statusBadge}</td>
          <td class="text-right">${r.qtyProd}</td>
          <td class="text-right">${formatRp(r.bbbBatch)}</td>
          <td class="text-right">${formatRp(r.btklBatch)}</td>
          <td class="text-right">${formatRp(r.bopBatch)}</td>
          <td class="text-right"><strong>${formatRp(r.totalBatch)}</strong></td>
          <td class="text-right">${formatRp(r.hppPerPorsi)}</td>
          <td class="text-right">${r.hargaJual > 0 ? formatRp(r.hargaJual) : '<span class="text-warning">Belum Diatur</span>'}</td>
          <td class="text-right">${marginText}</td>
          <td class="text-right">${r.stokJadi.toLocaleString('id-ID')}</td>
        </tr>
      `;
    }).join('');

    if (tfoot) {
      tfoot.innerHTML = `
        <tr class="persediaan-tfoot-row">
          <td><strong>TOTAL</strong></td>
          <td class="text-right">-</td>
          <td class="text-right">${formatRp(sumBBB)}</td>
          <td class="text-right">${formatRp(sumBTKL)}</td>
          <td class="text-right">${formatRp(sumBOP)}</td>
          <td class="text-right"><strong>${formatRp(sumBatch)}</strong></td>
          <td class="text-right">-</td>
          <td class="text-right">-</td>
          <td class="text-right">-</td>
          <td class="text-right">${sumStokJadi.toLocaleString('id-ID')}</td>
        </tr>
      `;
    }
  }

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setText('lhpp-total-bbb', formatRp(sumBBB));
  setText('lhpp-total-konversi', formatRp(sumBTKL + sumBOP));
  setText('lhpp-total-batch', formatRp(sumBatch));
  setText('lhpp-nilai-jadi', formatRp(sumNilaiJadi));
}

function exportLaporanHppCSV() {
  const rows = getDataLaporanHPP();
  if (rows.length === 0) {
    showNotif('Tidak ada data laporan HPP untuk diekspor.', 'warning', 'Data Kosong');
    return;
  }

  const header = [
    'No', 'Menu', 'Jumlah Batch', 'BBB Batch (Rp)', 'BTKL Batch (Rp)',
    'BOP Batch (Rp)', 'Total HPP Batch (Rp)', 'HPP/Porsi (Rp)',
    'Harga Jual (Rp)', 'Margin (%)', 'Stok Jadi', 'Nilai Stok Jadi (Rp)'
  ];

  const dataRows = rows.map((r, idx) => [
    idx + 1,
    r.nama,
    r.qtyProd,
    r.bbbBatch,
    r.btklBatch,
    r.bopBatch,
    r.totalBatch,
    Math.round(r.hppPerPorsi),
    r.hargaJual,
    r.marginPct === null ? '' : r.marginPct.toFixed(1).replace('.', ','),
    r.stokJadi,
    Math.round(r.nilaiJadi)
  ]);

  const tgl = new Date().toISOString().slice(0, 10);
  const slug = typeof getSlugUsahaCsv === 'function' ? getSlugUsahaCsv() : 'NusaBiz_UMKM';

  if (typeof unduhFileCsv === 'function') {
    unduhFileCsv(`Laporan_HPP_${slug}_${tgl}.csv`, [header, ...dataRows], ';');
  }

  if (typeof catatAuditLog === 'function') {
    catatAuditLog('Ekspor Laporan HPP', 'Laporan HPP', `Mengekspor ${rows.length} baris laporan HPP ke CSV`, 'info');
  }
  showNotif('Laporan HPP berhasil diekspor ke CSV.', 'success', 'Ekspor Berhasil');
}

function cetakLaporanHpp() {
  renderLaporanHPP();
  const elDate = document.getElementById('lhpp-print-date');
  if (elDate) {
    elDate.textContent = new Date().toLocaleString('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short'
    });
  }
  window.print();
}