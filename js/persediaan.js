let resepSementara = [];

function previewHargaSatuanBahan() {
  const stok = parseFloat(document.getElementById('bahan-stok').value) || 0;
  const satuan = document.getElementById('bahan-satuan').value || 'gram';
  const totalHarga = parseFloat(document.getElementById('bahan-total-harga').value) || 0;
  const elPreview = document.getElementById('preview-harga-bahan');
  if (!elPreview) return;

  if (stok > 0 && totalHarga > 0) {
    elPreview.textContent = `${formatRp(totalHarga / stok)} / ${satuan}`;
  } else {
    elPreview.textContent = `Rp\u00A00 / ${satuan}`;
  }
}

function tambahBahan(e) {
  e.preventDefault();
  const nama = document.getElementById('bahan-nama').value.trim();
  const satuan = document.getElementById('bahan-satuan').value;
  const stok = parseFloat(document.getElementById('bahan-stok').value);
  const totalHarga = parseFloat(document.getElementById('bahan-total-harga').value);

  if (!nama || !stok || stok <= 0 || !totalHarga || totalHarga <= 0) {
    showNotif('Pastikan nama bahan, jumlah beli, dan total harga valid.', 'warning', 'Data Belum Valid');
    return;
  }

  const existing = db.bahan.find(b => b.nama.toLowerCase() === nama.toLowerCase());
  if (existing && existing.satuan !== satuan) {
    showNotif(
      `Bahan "${existing.nama}" menggunakan satuan "${existing.satuan}". Gunakan satuan yang sama agar rata-rata tertimbang akurat.`,
      'warning',
      'Satuan Tidak Sesuai'
    );
    return;
  }

  if (db.kas < totalHarga) {
    showNotif('Saldo Kas tidak mencukupi untuk melakukan pembelian bahan baku ini.', 'error', 'Saldo Kas Kurang');
    return;
  }

  const hargaSatuan = totalHarga / stok;
  db.kas -= totalHarga;

  if (existing) {
    const nilaiLama = existing.stok * existing.hargaSatuan;
    existing.stok += stok;
    existing.hargaSatuan = (nilaiLama + totalHarga) / existing.stok;
  } else {
    db.bahan.push({ id: Date.now(), nama, satuan, stok, hargaSatuan });
  }

  hitungUlangSemuaHPP();
  catatJurnalPembelian(nama, stok, satuan, totalHarga);

  e.target.reset();
  previewHargaSatuanBahan();
  saveDB();
  showNotif('Stok bahan bertambah, HPP menu diperbarui otomatis, dan jurnal tercatat.', 'success', 'Pembelian Berhasil');
}

function bukaEditBahan(id) {
  const b = db.bahan.find(item => item.id === id);
  if (!b) return;

  renderDropdownSatuan();
  document.getElementById('edit-bahan-id').value = b.id;
  document.getElementById('edit-bahan-nama').value = b.nama;
  document.getElementById('edit-bahan-stok').value = b.stok;
  document.getElementById('edit-bahan-satuan').value = b.satuan;
  document.getElementById('edit-bahan-harga').value = b.hargaSatuan;
  document.getElementById('modal-edit-bahan').style.display = 'flex';
}

function tutupModalEditBahan() {
  document.getElementById('modal-edit-bahan').style.display = 'none';
}

function simpanEditBahan(e) {
  e.preventDefault();
  const id = parseInt(document.getElementById('edit-bahan-id').value, 10);
  const b = db.bahan.find(item => item.id === id);
  if (!b) return;

  const namaBaru = document.getElementById('edit-bahan-nama').value.trim();
  const stokBaru = parseFloat(document.getElementById('edit-bahan-stok').value);
  const satuanBaru = document.getElementById('edit-bahan-satuan').value;
  const hargaBaru = parseFloat(document.getElementById('edit-bahan-harga').value);

  if (!namaBaru || isNaN(stokBaru) || stokBaru < 0 || isNaN(hargaBaru) || hargaBaru < 0) {
    showNotif('Periksa kembali nama, stok, dan harga satuan bahan baku.', 'warning', 'Data Tidak Valid');
    return;
  }

  if (satuanBaru !== b.satuan) {
    const menuPemakai = db.menu.filter(m => (m.resep || []).some(r => r.bahanId === id));
    if (menuPemakai.length > 0) {
      const daftarNama = menuPemakai.map(m => m.nama).join(', ');
      showNotif(
        `Satuan "${b.nama}" tidak dapat diubah karena masih dipakai pada menu: ${daftarNama}. Ubah resep terkait terlebih dahulu.`,
        'warning',
        'Satuan Sedang Digunakan'
      );
      return;
    }
  }

  const nilaiLama = b.stok * b.hargaSatuan;
  b.nama = namaBaru;
  b.stok = stokBaru;
  b.satuan = satuanBaru;
  b.hargaSatuan = hargaBaru;
  const nilaiBaru = b.stok * b.hargaSatuan;
  const selisih = nilaiBaru - nilaiLama;

  if (Math.abs(selisih) > 0.01 && typeof catatJurnalPenyesuaianPersediaan === 'function') {
    catatJurnalPenyesuaianPersediaan(b.nama, selisih, 'Koreksi Data Bahan Baku');
  }

  hitungUlangSemuaHPP();
  tutupModalEditBahan();
  saveDB();
  showNotif('Data bahan baku, jurnal penyesuaian, dan HPP menu terkait berhasil diperbarui.', 'success', 'Perubahan Disimpan');
}

function hapusBahan(id) {
  const target = db.bahan.find(b => b.id === id);
  if (!target) return;

  const menuPemakai = db.menu.filter(m => (m.resep || []).some(r => r.bahanId === id));
  if (menuPemakai.length > 0) {
    const daftarNama = menuPemakai.map(m => m.nama).join(', ');
    showNotif(
      `Bahan "${target.nama}" masih dipakai pada menu: ${daftarNama}. Ubah atau hapus resep terkait terlebih dahulu.`,
      'warning',
      'Bahan Sedang Digunakan'
    );
    return;
  }

  showConfirm('Hapus Bahan Baku?', `Bahan "${target.nama}" akan dihapus beserta penyesuaian jurnal persediaan.`, () => {
    const nilaiHapus = target.stok * target.hargaSatuan;
    db.bahan = db.bahan.filter(b => b.id !== id);
    if (nilaiHapus > 0.01 && typeof catatJurnalPenyesuaianPersediaan === 'function') {
      catatJurnalPenyesuaianPersediaan(target.nama, -nilaiHapus, 'Penghapusan Bahan Baku');
    }
    saveDB();
    showNotif('Bahan baku berhasil dihapus dan jurnal penyesuaian tercatat.', 'success', 'Bahan Dihapus');
  });
}

function updateLabelSatuanResep() {
  const select = document.getElementById('pilih-bahan-resep');
  const badge = document.getElementById('satuan-takaran-badge');
  if (!select || !badge) return;

  const bahanId = parseInt(select.value, 10);
  const bahan = db.bahan.find(b => b.id === bahanId);
  badge.textContent = bahan ? bahan.satuan : 'unit';
}

function pakaiHargaRekomendasi() {
  let totalBBB = 0;
  resepSementara.forEach(item => {
    const b = db.bahan.find(x => x.id === item.bahanId);
    if (b) totalBBB += b.hargaSatuan * item.jumlah;
  });
  const btkl = parseFloat(document.getElementById('menu-btkl').value) || 0;
  const bop = parseFloat(document.getElementById('menu-bop').value) || 0;
  const totalHPP = totalBBB + btkl + bop;

  if (totalHPP <= 0) {
    showNotif('Tambahkan bahan baku terlebih dahulu untuk menghitung saran harga.', 'warning', 'HPP Masih Rp\u00A00');
    return;
  }

  const targetFC = (db.settings?.targetFoodCost || 35) / 100;
  const saranHarga = Math.ceil((totalHPP / targetFC) / 500) * 500;
  document.getElementById('menu-harga-jual').value = saranHarga;
  renderResepSementara();
}

function tambahItemResep() {
  const bahanId = parseInt(document.getElementById('pilih-bahan-resep').value, 10);
  const jumlah = parseFloat(document.getElementById('takaran-resep').value);
  if (!bahanId || !jumlah || jumlah <= 0) {
    showNotif('Masukkan angka takaran bahan yang valid.', 'warning', 'Takaran Kosong');
    return;
  }

  const existing = resepSementara.find(r => r.bahanId === bahanId);
  if (existing) {
    existing.jumlah += jumlah;
  } else {
    resepSementara.push({ bahanId, jumlah });
  }

  document.getElementById('takaran-resep').value = '';
  renderResepSementara();
}

function renderResepSementara() {
  const ul = document.getElementById('list-resep-sementara');
  if (!ul) return;
  ul.innerHTML = '';
  let totalBBB = 0;

  if (resepSementara.length === 0) {
    ul.innerHTML = '<li style="padding: 10px; background: var(--bg-subtle); border-radius: 8px; text-align: center; font-size: 0.8rem;">Belum ada bahan dipilih untuk menu ini</li>';
  } else {
    resepSementara.forEach((item, idx) => {
      const b = db.bahan.find(x => x.id === item.bahanId);
      if (b) {
        const biaya = b.hargaSatuan * item.jumlah;
        totalBBB += biaya;
        ul.innerHTML += `
          <li style="display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 8px 12px; background: var(--bg-subtle); border: 1px solid var(--border); border-radius: 8px; margin-bottom: 6px;">
            <span><strong>${b.nama}</strong> (${item.jumlah} ${b.satuan})</span>
            <span style="white-space: nowrap; flex-shrink: 0;">
              <strong style="color: var(--text-main); margin-right: 10px;">${formatRp(biaya)}</strong>
              <button type="button" onclick="hapusItemResep(${idx})" style="background: none; border: none; color: var(--danger); font-weight: 700; cursor: pointer;">✕</button>
            </span>
          </li>`;
      }
    });
  }

  const btkl = parseFloat(document.getElementById('menu-btkl').value) || 0;
  const bop = parseFloat(document.getElementById('menu-bop').value) || 0;
  const elJumlahProd = document.getElementById('menu-jumlah-produksi');
  const jumlahProduksi = Math.max(1, parseInt(elJumlahProd?.value, 10) || 1);

  const totalHPP = totalBBB + btkl + bop;
  const totalHPPBatch = totalHPP * jumlahProduksi;
  const targetFC = (db.settings?.targetFoodCost || 35) / 100;
  const saranHarga = totalHPP > 0 ? Math.ceil((totalHPP / targetFC) / 500) * 500 : 0;

  const elBbb = document.getElementById('preview-bbb');
  const elBtkl = document.getElementById('preview-btkl');
  const elBop = document.getElementById('preview-bop');
  const elLabelBatch = document.getElementById('label-batch-porsi');
  const elHppBatch = document.getElementById('preview-hpp-batch');

  if (elBbb) elBbb.textContent = formatRp(totalBBB);
  if (elBtkl) elBtkl.textContent = formatRp(btkl);
  if (elBop) elBop.textContent = formatRp(bop);
  if (elLabelBatch) elLabelBatch.textContent = jumlahProduksi;
  if (elHppBatch) elHppBatch.textContent = formatRp(totalHPPBatch);

  document.getElementById('preview-hpp').textContent = formatRp(totalHPP);
  document.getElementById('rekomendasi-harga').textContent = formatRp(saranHarga);

  const hargaJual = parseFloat(document.getElementById('menu-harga-jual').value) || 0;
  const elProfit = document.getElementById('preview-profit-menu');
  if (elProfit) {
    if (hargaJual > 0 && totalHPP > 0) {
      const laba = hargaJual - totalHPP;
      const labaBatch = laba * jumlahProduksi;
      const margin = ((laba / hargaJual) * 100).toFixed(1);
      elProfit.textContent = jumlahProduksi > 1
        ? `Estimasi Laba Kotor: ${formatRp(laba)}/porsi • ${formatRp(labaBatch)} (${jumlahProduksi} porsi, Margin ${margin}%)`
        : `Estimasi Laba Kotor: ${formatRp(laba)} (Margin ${margin}%)`;
      elProfit.style.color = laba >= 0 ? 'var(--success)' : 'var(--danger)';
    } else {
      elProfit.textContent = 'Estimasi Laba Kotor: Rp\u00A00 (Margin 0%)';
      elProfit.style.color = 'var(--text-muted)';
    }
  }
}

function hapusItemResep(idx) {
  resepSementara.splice(idx, 1);
  renderResepSementara();
}

function editMenu(menuId) {
  const m = db.menu.find(item => item.id === menuId);
  if (!m) return;

  document.getElementById('edit-menu-id').value = m.id;
  document.getElementById('menu-nama').value = m.nama;
  document.getElementById('menu-btkl').value = m.btkl;
  document.getElementById('menu-bop').value = m.bop;
  const elJumlahProd = document.getElementById('menu-jumlah-produksi');
  if (elJumlahProd) elJumlahProd.value = m.jumlahProduksi || 1;
  document.getElementById('menu-harga-jual').value = m.hargaJual;

  resepSementara = m.resep.map(r => ({ bahanId: r.bahanId, jumlah: r.jumlah }));

  document.getElementById('form-menu-title').textContent = `✏️ Edit Menu: ${m.nama}`;
  document.getElementById('btn-batal-edit-menu').style.display = 'inline-block';
  document.getElementById('btn-simpan-menu').textContent = 'Simpan Perubahan Menu';

  renderResepSementara();
  showNotif(`Silakan ubah resep, biaya, jumlah produksi, atau harga jual untuk ${m.nama}.`, 'success', 'Mode Edit Menu');
}

function batalEditMenu() {
  const editIdEl = document.getElementById('edit-menu-id');
  if (editIdEl) editIdEl.value = '';
  const namaEl = document.getElementById('menu-nama');
  if (namaEl) namaEl.value = '';
  const btklEl = document.getElementById('menu-btkl');
  if (btklEl) btklEl.value = db.settings?.defaultBtkl ?? 2000;
  const bopEl = document.getElementById('menu-bop');
  if (bopEl) bopEl.value = db.settings?.defaultBop ?? 1500;
  const elJumlahProd = document.getElementById('menu-jumlah-produksi');
  if (elJumlahProd) elJumlahProd.value = 1;
  const hargaEl = document.getElementById('menu-harga-jual');
  if (hargaEl) hargaEl.value = '';
  resepSementara = [];

  const titleEl = document.getElementById('form-menu-title');
  if (titleEl) titleEl.textContent = '1. Buat Menu Baru';
  const btnBatal = document.getElementById('btn-batal-edit-menu');
  if (btnBatal) btnBatal.style.display = 'none';
  const btnSimpan = document.getElementById('btn-simpan-menu');
  if (btnSimpan) btnSimpan.textContent = 'Simpan Menu & HPP';

  renderResepSementara();
}

function simpanMenuBaru() {
  const editId = document.getElementById('edit-menu-id').value;
  const nama = document.getElementById('menu-nama').value.trim();
  const btkl = parseFloat(document.getElementById('menu-btkl').value) || 0;
  const bop = parseFloat(document.getElementById('menu-bop').value) || 0;
  const jumlahProduksi = Math.max(1, parseInt(document.getElementById('menu-jumlah-produksi')?.value, 10) || 1);
  const hargaJual = parseFloat(document.getElementById('menu-harga-jual').value) || 0;

  if (!nama || resepSementara.length === 0 || hargaJual <= 0) {
    showNotif('Lengkapi nama menu, minimal 1 bahan baku, dan harga jual.', 'warning', 'Data Belum Lengkap');
    return;
  }

  let totalBBB = 0;
  resepSementara.forEach(item => {
    const b = db.bahan.find(x => x.id === item.bahanId);
    if (b) totalBBB += b.hargaSatuan * item.jumlah;
  });

  const hpp = totalBBB + btkl + bop;

  if (editId) {
    const idx = db.menu.findIndex(m => m.id === parseInt(editId, 10));
    if (idx !== -1) {
      db.menu[idx] = {
        ...db.menu[idx],
        nama,
        resep: [...resepSementara],
        btkl,
        bop,
        jumlahProduksi,
        hpp,
        hargaJual
      };
    }
    batalEditMenu();
    saveDB();
    showNotif('Perubahan resep, jumlah produksi, dan harga jual menu berhasil disimpan.', 'success', 'Menu Diperbarui');
  } else {
    db.menu.push({
      id: Date.now(),
      nama,
      resep: [...resepSementara],
      btkl,
      bop,
      jumlahProduksi,
      hpp,
      hargaJual
    });
    batalEditMenu();
    saveDB();
    showNotif('Menu baru dan struktur HPP berhasil disimpan ke daftar menu.', 'success', 'Menu Tersimpan');
  }
}

function hapusMenu(menuId) {
  showConfirm('Hapus Menu?', 'Menu ini akan dihapus dari daftar kasir dan struktur HPP.', () => {
    const editIdEl = document.getElementById('edit-menu-id');
    const sedangDiedit = editIdEl && parseInt(editIdEl.value, 10) === menuId;
    db.menu = db.menu.filter(m => m.id !== menuId);
    if (sedangDiedit) batalEditMenu();
    saveDB();
    showNotif('Menu berhasil dihapus dari daftar.', 'success', 'Menu Dihapus');
  });
}

function renderDropdownSatuan() {
  const selectTambah = document.getElementById('bahan-satuan');
  const selectEdit = document.getElementById('edit-bahan-satuan');
  const daftarBadge = document.getElementById('daftar-badge-satuan');

  if (selectTambah) {
    const valLama = selectTambah.value;
    selectTambah.innerHTML = '';
    db.satuanList.forEach(s => {
      selectTambah.innerHTML += `<option value="${s.kode}">${s.label}</option>`;
    });
    if (valLama && db.satuanList.some(s => s.kode === valLama)) {
      selectTambah.value = valLama;
    }
  }

  if (selectEdit) {
    selectEdit.innerHTML = '';
    db.satuanList.forEach(s => {
      selectEdit.innerHTML += `<option value="${s.kode}">${s.label}</option>`;
    });
  }

  if (daftarBadge) {
    daftarBadge.innerHTML = '';
    db.satuanList.forEach((s, idx) => {
      daftarBadge.innerHTML += `
        <span style="display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; background: #fff; border: 1px solid var(--border); border-radius: 20px; font-size: 0.8rem;">
          <strong>${s.kode}</strong> <span style="color: var(--text-muted);">(${s.label})</span>
          <button type="button" onclick="hapusSatuan(${idx})" style="background: none; border: none; color: var(--danger); font-weight: 700; cursor: pointer; padding: 0 2px;" title="Hapus Satuan">✕</button>
        </span>
      `;
    });
  }
}

function tambahSatuanBaru(e) {
  e.preventDefault();
  const kode = document.getElementById('baru-satuan-kode').value.trim().toLowerCase();
  const label = document.getElementById('baru-satuan-label').value.trim();

  if (!kode || !label) return;
  if (db.satuanList.some(s => s.kode.toLowerCase() === kode)) {
    showNotif(`Satuan "${kode}" sudah ada dalam daftar.`, 'warning', 'Satuan Duplikat');
    return;
  }

  db.satuanList.push({ kode, label });
  e.target.reset();
  saveDB();
  showNotif(`Satuan baru "${label}" berhasil ditambahkan ke pilihan.`, 'success', 'Satuan Ditambahkan');
}

function hapusSatuan(idx) {
  if (db.satuanList.length <= 1) {
    showNotif('Minimal harus tersisa 1 satuan pemakaian.', 'warning', 'Tidak Dapat Menghapus');
    return;
  }
  const target = db.satuanList[idx];
  showConfirm('Hapus Satuan?', `Satuan "${target.label}" akan dihapus dari pilihan dropdown.`, () => {
    db.satuanList.splice(idx, 1);
    saveDB();
    showNotif('Satuan berhasil dihapus.', 'success', 'Satuan Dihapus');
  });
}

function renderDaftarAkun() {
  if (!Array.isArray(db.akunBebanList) || db.akunBebanList.length === 0) {
    db.akunBebanList = [
      { kode: '601', nama: 'Beban Gaji & Upah' },
      { kode: '602', nama: 'Beban Listrik, Air & Internet' },
      { kode: '603', nama: 'Beban Sewa Tempat' },
      { kode: '604', nama: 'Beban Pemasaran & Lainnya' }
    ];
  }

  const selectBeban = document.getElementById('beban-kategori');
  if (selectBeban) {
    const valLama = selectBeban.value;
    selectBeban.innerHTML = '';
    db.akunBebanList.forEach(a => {
      const fullLabel = `${a.kode} - ${a.nama}`;
      selectBeban.innerHTML += `<option value="${fullLabel}">${fullLabel}</option>`;
    });
    if (valLama && db.akunBebanList.some(a => `${a.kode} - ${a.nama}` === valLama)) {
      selectBeban.value = valLama;
    }
  }

  const daftarBadgeAkun = document.getElementById('daftar-badge-akun');
  if (daftarBadgeAkun) {
    daftarBadgeAkun.innerHTML = '';
    db.akunBebanList.forEach((a, idx) => {
      daftarBadgeAkun.innerHTML += `
        <span style="display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; background: #fff; border: 1px solid var(--border); border-radius: 20px; font-size: 0.8rem;">
          <strong>${a.kode}</strong> <span style="color: var(--text-secondary);">— ${a.nama}</span>
          <button type="button" onclick="hapusAkunBeban(${idx})" style="background: none; border: none; color: var(--danger); font-weight: 700; cursor: pointer; padding: 0 2px;" title="Hapus Akun">✕</button>
        </span>
      `;
    });
  }
}

function tambahAkunBaru(e) {
  e.preventDefault();
  const kode = document.getElementById('baru-akun-kode').value.trim();
  const nama = document.getElementById('baru-akun-nama').value.trim();

  if (!kode || !nama) return;
  if (db.akunBebanList.some(a => a.kode === kode)) {
    showNotif(`Kode akun "${kode}" sudah terdaftar.`, 'warning', 'Kode Akun Duplikat');
    return;
  }

  db.akunBebanList.push({ kode, nama });
  db.akunBebanList.sort((a, b) => a.kode.localeCompare(b.kode));
  e.target.reset();
  saveDB();
  showNotif(`Akun "${kode} - ${nama}" berhasil ditambahkan ke Jurnal Umum.`, 'success', 'Akun Ditambahkan');
}

function hapusAkunBeban(idx) {
  if (db.akunBebanList.length <= 1) {
    showNotif('Minimal harus tersisa 1 akun beban operasional.', 'warning', 'Tidak Dapat Menghapus');
    return;
  }
  const target = db.akunBebanList[idx];
  showConfirm('Hapus Akun Jurnal?', `Akun "${target.kode} - ${target.nama}" akan dihapus dari pilihan input beban.`, () => {
    db.akunBebanList.splice(idx, 1);
    saveDB();
    showNotif('Akun berhasil dihapus.', 'success', 'Akun Dihapus');
  });
}

function buatInisialUsaha(nama) {
  const kata = String(nama || '').trim().split(/\s+/).filter(Boolean);
  if (kata.length === 0) return 'WN';
  if (kata.length === 1) return kata[0].slice(0, 2).toUpperCase();
  return (kata[0][0] + kata[1][0]).toUpperCase();
}

function bukaEditProfilUsaha() {
  renderPengaturan();
  const viewCard = document.getElementById('profil-view-card');
  const editCard = document.getElementById('profil-edit-card');
  if (viewCard) viewCard.style.display = 'none';
  if (editCard) editCard.style.display = 'block';
}

function tutupEditProfilUsaha() {
  renderPengaturan();
  const editCard = document.getElementById('profil-edit-card');
  const viewCard = document.getElementById('profil-view-card');
  if (editCard) editCard.style.display = 'none';
  if (viewCard) viewCard.style.display = 'block';
}

function renderPengaturan() {
  if (!db.settings) return;

  const s = db.settings;
  const namaUsaha = s.namaUsaha || 'Warung Nusa Iruss';
  const inisial = buatInisialUsaha(namaUsaha);
  const targetFC = Number(s.targetFoodCost) || 35;
  const defaultBtkl = Number(s.defaultBtkl ?? 2000) || 0;
  const defaultBop = Number(s.defaultBop ?? 1500) || 0;

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  };


  document.title = `${namaUsaha} — Enterprise POS & Cost Accounting`;
  setText('brand-title', namaUsaha);
  setText('profil-logo-preview', inisial);
  document.querySelectorAll('.brand-logo, .login-logo-badge').forEach(el => {
    el.textContent = inisial;
  });
  document.querySelectorAll('.nama-usaha-display').forEach(el => {
    el.textContent = namaUsaha;
  });

  const alamatDanTelp = [s.alamatUsaha, s.teleponUsaha].filter(Boolean).join(' • ');
  setText('struk-alamat', alamatDanTelp);

  const infoKontakStruk = [
    s.emailUsaha,
    s.sosmedUsaha,
    s.jamOperasional ? `Buka: ${s.jamOperasional}` : ''
  ].filter(Boolean).join(' • ');
  const strukKontak = document.getElementById('struk-kontak');
  if (strukKontak) {
    strukKontak.textContent = infoKontakStruk;
    strukKontak.style.display = infoKontakStruk ? 'block' : 'none';
  }

  const strukCatatan = document.getElementById('struk-catatan');
  if (strukCatatan) {
    strukCatatan.innerHTML = '';
    if (s.catatanStruk) {
      strukCatatan.appendChild(document.createTextNode(s.catatanStruk));
      strukCatatan.appendChild(document.createElement('br'));
    }
    strukCatatan.appendChild(
      document.createTextNode('Transaksi telah terposting otomatis ke Jurnal Umum.')
    );
  }

  setText('view-nama-usaha', namaUsaha);
  setText('view-jenis-usaha', s.jenisUsaha || 'Belum diatur');
  setText('view-alamat-usaha', s.alamatUsaha || 'Alamat belum diisi');
  setText('view-pemilik-usaha', s.namaPemilik || 'Belum diisi');
  setText('view-telepon-usaha', s.teleponUsaha || 'Belum diisi');
  setText('view-email-usaha', s.emailUsaha || 'Belum diisi');
  setText('view-sosmed-usaha', s.sosmedUsaha || 'Belum diisi');
  setText('view-jam-usaha', s.jamOperasional || 'Belum diisi');
  setText('view-npwp-usaha', s.npwpUsaha || 'Belum diisi');
  setText('view-food-cost', `${targetFC}%`);
  setText('view-default-btkl', formatRp(defaultBtkl));
  setText('view-default-bop', formatRp(defaultBop));
  setText('view-catatan-struk', s.catatanStruk || '-');

  setVal('set-nama-usaha', namaUsaha);
  setVal('set-jenis-usaha', s.jenisUsaha || '');
  setVal('set-pemilik-usaha', s.namaPemilik || '');
  setVal('set-alamat-usaha', s.alamatUsaha || '');
  setVal('set-telepon-usaha', s.teleponUsaha || '');
  setVal('set-email-usaha', s.emailUsaha || '');
  setVal('set-sosmed-usaha', s.sosmedUsaha || '');
  setVal('set-jam-usaha', s.jamOperasional || '');
  setVal('set-npwp-usaha', s.npwpUsaha || '');
  setVal('set-food-cost', targetFC);
  setVal('set-default-btkl', defaultBtkl);
  setVal('set-default-bop', defaultBop);
  setVal('set-catatan-struk', s.catatanStruk || '');
  const rc = s.roleCodes || { owner: '0000', akuntansi: '1111', dapur: '2222', kasir: '3333' };
  setVal('code-owner', rc.owner ?? '0000');
  setVal('code-akuntansi', rc.akuntansi ?? '1111');
  setVal('code-dapur', rc.dapur ?? '2222');
  setVal('code-kasir', rc.kasir ?? '3333');
}

function simpanPengaturanUsaha(e) {
  e.preventDefault();
  const namaUsaha = document.getElementById('set-nama-usaha').value.trim() || 'Warung Nusa Iruss';
  const rawFC = parseFloat(document.getElementById('set-food-cost').value);
  const targetFoodCost = isNaN(rawFC) ? 35 : Math.min(90, Math.max(10, rawFC));
  const rawBtkl = parseFloat(document.getElementById('set-default-btkl').value);
  const rawBop = parseFloat(document.getElementById('set-default-bop').value);

  db.settings = {
    ...(db.settings || {}),
    namaUsaha,
    jenisUsaha: document.getElementById('set-jenis-usaha').value.trim(),
    namaPemilik: document.getElementById('set-pemilik-usaha').value.trim(),
    alamatUsaha: document.getElementById('set-alamat-usaha').value.trim(),
    teleponUsaha: document.getElementById('set-telepon-usaha').value.trim(),
    emailUsaha: document.getElementById('set-email-usaha').value.trim(),
    sosmedUsaha: document.getElementById('set-sosmed-usaha').value.trim(),
    jamOperasional: document.getElementById('set-jam-usaha').value.trim(),
    npwpUsaha: document.getElementById('set-npwp-usaha').value.trim(),
    targetFoodCost,
    defaultBtkl: isNaN(rawBtkl) ? 0 : Math.max(0, rawBtkl),
    defaultBop: isNaN(rawBop) ? 0 : Math.max(0, rawBop),
    catatanStruk: document.getElementById('set-catatan-struk').value.trim()
  };

  const editMenuIdEl = document.getElementById('edit-menu-id');
  if (editMenuIdEl && !editMenuIdEl.value) {
    const btklEl = document.getElementById('menu-btkl');
    const bopEl = document.getElementById('menu-bop');
    if (btklEl) btklEl.value = db.settings.defaultBtkl;
    if (bopEl) bopEl.value = db.settings.defaultBop;
  }

  saveDB();
  if (typeof sinkronMetadataPerusahaanAktif === 'function') sinkronMetadataPerusahaanAktif();
  tutupEditProfilUsaha();
  showNotif('Pengaturan usaha dan standar kalkulasi HPP berhasil disimpan.', 'success', 'Pengaturan Disimpan');
}

function simpanKodeBagian(e) {
  e.preventDefault();
  const owner = (document.getElementById('code-owner')?.value || '').trim();
  const akuntansi = (document.getElementById('code-akuntansi')?.value || '').trim();
  const dapur = (document.getElementById('code-dapur')?.value || '').trim();
  const kasir = (document.getElementById('code-kasir')?.value || '').trim();

  if (!owner || !akuntansi || !dapur || !kasir) {
    showNotif('Semua kode bagian wajib diisi.', 'warning', 'Kode Belum Lengkap');
    return;
  }

  db.settings = {
    ...(db.settings || {}),
    roleCodes: { owner, akuntansi, dapur, kasir }
  };
  saveDB();
  showNotif('Kode akses untuk Owner, Akuntansi, Persediaan, dan Kasir berhasil disimpan.', 'success', 'Kode Diperbarui');
}

function renderPersediaan() {
  renderDropdownSatuan();
  renderDaftarAkun();
  renderPengaturan();

  const bahanTbody = document.getElementById('tabel-bahan');
  const selectBahan = document.getElementById('pilih-bahan-resep');
  if (!bahanTbody || !selectBahan) return;

  bahanTbody.innerHTML = '';
  selectBahan.innerHTML = '';

  db.bahan.forEach(b => {
    bahanTbody.innerHTML += `
      <tr>
        <td><strong>${b.nama}</strong></td>
        <td class="text-right">${b.stok.toLocaleString('id-ID')}&nbsp;${b.satuan}</td>
        <td class="text-right">${formatRp(b.hargaSatuan)}</td>
        <td class="text-right">${formatRp(b.stok * b.hargaSatuan)}</td>
        <td class="text-right" style="white-space: nowrap;">
          <button type="button" onclick="bukaEditBahan(${b.id})" style="background:none; border:none; color:var(--primary); cursor:pointer; font-weight:700; margin-right:6px;" title="Edit Bahan">✏️</button>
          <button type="button" onclick="hapusBahan(${b.id})" style="background:none; border:none; color:var(--danger); cursor:pointer; font-weight:700;" title="Hapus Bahan">✕</button>
        </td>
      </tr>
    `;
    selectBahan.innerHTML += `<option value="${b.id}">${b.nama} — ${formatRp(b.hargaSatuan)} / ${b.satuan}</option>`;
  });

  const menuTbody = document.getElementById('tabel-menu');
  if (menuTbody) {
    menuTbody.innerHTML = '';
    db.menu.forEach(m => {
      const bbb = hitungTotalBBBMenu(m);
      const qtyProd = m.jumlahProduksi || 1;
      const totalHppBatch = m.hpp * qtyProd;
      const margin = m.hargaJual > 0 ? ((m.hargaJual - m.hpp) / m.hargaJual * 100).toFixed(1) : '0.0';

      menuTbody.innerHTML += `
        <tr>
          <td>
            <strong class="menu-row-title">${m.nama}</strong>
            <div class="menu-cost-meta">
              <span class="cost-chip">BBB ${formatRp(bbb)}</span>
              <span class="cost-chip">BTKL ${formatRp(m.btkl)}</span>
              <span class="cost-chip">BOP ${formatRp(m.bop)}</span>
            </div>
            <div class="menu-batch-meta">Batch ${qtyProd} porsi: <strong>${formatRp(totalHppBatch)}</strong></div>
          </td>
          <td class="text-right">${formatRp(m.hpp)}</td>
          <td class="text-right">${formatRp(m.hargaJual)}</td>
          <td class="text-right"><span class="badge badge-green">${margin}%</span></td>
          <td class="text-right">
            <button type="button" onclick="editMenu(${m.id})" style="background:none; border:none; color:var(--primary); cursor:pointer; font-weight:700; margin-right:6px;" title="Edit Menu & Resep">✏️</button>
            <button type="button" onclick="hapusMenu(${m.id})" style="background:none; border:none; color:var(--danger); cursor:pointer; font-weight:700;" title="Hapus Menu">✕</button>
          </td>
        </tr>
      `;
    });
  }

  updateLabelSatuanResep();
  previewHargaSatuanBahan();
  renderResepSementara();
}