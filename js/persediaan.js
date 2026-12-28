let resepSementara = [];

function escPersHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function tandaiMenuTerdampakHargaBahan(bahanId) {
  if (!Array.isArray(db.menu)) return;
  db.menu.forEach(m => {
    if ((m.resep || []).some(r => r.bahanId === bahanId)) {
      m.resepDiubahGudang = true;
    }
  });
}

function terapkanTampilanPerRole() {
  const gudang = isPeranGudang();
  const ops = isPeranOperasional();
  const akun = isPeranAkuntansi();
  const editMenuId = document.getElementById('edit-menu-id')?.value || '';

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  const setDisplay = (id, show, displayType = 'block') => {
    const el = document.getElementById(id);
    if (el) el.style.display = show ? displayType : 'none';
  };
  const setLocked = (id, locked) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.readOnly = locked;
    el.classList.toggle('input-locked', locked);
  };

  setText(
    'persediaan-subtitle',
    gudang
      ? 'Pencatatan fisik barang masuk (LPB) dan stok opname. Penilaian rupiah serta jurnal diproses oleh Bagian Akuntansi.'
      : akun
        ? 'Verifikasi nilai mutasi gudang, koreksi harga satuan bahan baku, dan pemantauan saldo persediaan.'
        : 'Pencatatan pembelian bahan baku (Moving Average), verifikasi mutasi gudang, dan penjurnalan otomatis.'
  );
  setText('form-bahan-title', gudang ? 'Catat Barang Masuk (LPB Fisik)' : 'Beli / Tambah Stok Bahan');
  setText('btn-submit-bahan', gudang ? 'Ajukan Bukti Barang Masuk' : 'Simpan Pembelian & Potong Kas');

  setDisplay('card-form-bahan', !akun);
  setDisplay('card-persediaan-akun-note', akun);
  const persGrid = document.getElementById('persediaan-main-grid');
  if (persGrid) persGrid.classList.toggle('grid-single', akun);

  setDisplay('wrap-bahan-harga', !gudang);
  setDisplay('wrap-preview-harga-bahan', !gudang);
  setDisplay('wrap-bahan-catatan', gudang);

  const inputHarga = document.getElementById('bahan-total-harga');
  if (inputHarga) inputHarga.required = !gudang && !akun;

  const theadBahan = document.getElementById('thead-tabel-bahan')
    || document.getElementById('tabel-bahan')?.closest('table')?.querySelector('thead');
  if (theadBahan) {
    theadBahan.innerHTML = gudang
      ? `<tr>
          <th>Bahan Baku</th>
          <th class="text-right">Stok Fisik</th>
          <th class="text-right">Status Pengajuan</th>
          <th class="text-right">Aksi</th>
        </tr>`
      : `<tr>
          <th>Bahan Baku</th>
          <th class="text-right">Stok</th>
          <th class="text-right">Harga/Unit</th>
          <th class="text-right">Total Nilai</th>
          <th class="text-right">Aksi</th>
        </tr>`;
  }

  setText(
    'resep-title',
    ops
      ? 'Menu Jual & Resep Standar (Operasional)'
      : 'Menu Jual & Resep Standar'
  );
  setText(
    'resep-subtitle',
    ops
      ? 'Tentukan menu yang dijual serta susun takaran bahan baku per porsi. Perhitungan biaya dan HPP dilakukan oleh Bagian Akuntansi.'
      : 'Kelola daftar menu jual dan komposisi bahan baku (BBB). Perhitungan BTKL, BOP, HPP, dan harga jual dilakukan di menu Kalkulasi HPP.'
  );
  setText(
    'tabel-menu-title',
    ops
      ? '2. Daftar Menu & Komposisi Bahan Standar'
      : '2. Daftar Menu, Komposisi & Status HPP'
  );

  const showAkunEmpty = akun && !editMenuId;
  setDisplay('resep-akuntansi-empty', showAkunEmpty);
  setDisplay('resep-form-body', !showAkunEmpty);

  setLocked('menu-nama', akun);
  setLocked('menu-jumlah-produksi', akun);
  setDisplay('wrap-tambah-bahan-resep', !akun);

  const noteEl = document.getElementById('resep-fisik-note');
  if (noteEl) {
    if (ops) {
      noteEl.className = 'role-info-note';
      noteEl.textContent = 'Identifikasi biaya BTKL, BOP, kalkulasi HPP, dan saran harga jual akan dikerjakan oleh Bagian Akuntansi setelah menu dan resep disimpan.';
      noteEl.style.display = 'block';
    } else if (akun) {
      noteEl.className = 'role-info-note role-info-note-blue';
      noteEl.textContent = 'Nama menu, komposisi bahan baku (BBB), dan jumlah batch dikunci sesuai data Bagian Operasional. Silakan isi BTKL, BOP, dan hitung HPP di menu Kalkulasi HPP.';
      noteEl.style.display = 'block';
    } else {
      noteEl.style.display = 'none';
    }
  }

  setDisplay('wrap-biaya-konversi', !ops, 'flex');
  setDisplay('wrap-hpp-preview', !ops);
  setDisplay('wrap-harga-jual', !ops);
  setDisplay('note-harga-final-owner', akun);

  if (!editMenuId) {
    setText('form-menu-title', '1. Tambah Menu & Resep Baru');
    setText('btn-simpan-menu', 'Simpan Menu & Kirim ke Akuntansi');
  }

  const theadMenu = document.getElementById('thead-tabel-menu')
    || document.getElementById('tabel-menu')?.closest('table')?.querySelector('thead');
  if (theadMenu) {
    theadMenu.innerHTML = ops
      ? `<tr>
          <th>Nama Menu &amp; Komposisi Bahan (BBB)</th>
          <th class="text-right">Batch</th>
          <th class="text-right">Status</th>
          <th class="text-right">Aksi</th>
        </tr>`
      : `<tr>
          <th>Nama Menu &amp; Rincian Biaya</th>
          <th class="text-right">HPP/Porsi</th>
          <th class="text-right">Harga Jual</th>
          <th class="text-right">Margin</th>
          <th class="text-right">Aksi</th>
        </tr>`;
  }
}

function previewHargaSatuanBahan() {
  if (isPeranGudang() || isPeranAkuntansi()) return;
  const stok = parseFloat(document.getElementById('bahan-stok')?.value) || 0;
  const satuan = document.getElementById('bahan-satuan')?.value || 'gram';
  const totalHarga = parseFloat(document.getElementById('bahan-total-harga')?.value) || 0;
  const elPreview = document.getElementById('preview-harga-bahan');
  if (!elPreview) return;

  elPreview.textContent = stok > 0 && totalHarga > 0
    ? `${formatRp(totalHarga / stok)} / ${satuan}`
    : `Rp\u00A00 / ${satuan}`;
}

function tambahBahan(e) {
  e.preventDefault();
  if (isPeranOperasional()) {
    showNotif('Bagian Operasional tidak mengelola mutasi persediaan gudang.', 'warning', 'Akses Dibatasi');
    return;
  }
  if (isPeranAkuntansi()) {
    showNotif('Stok fisik masuk diajukan oleh Bagian Persediaan melalui bukti LPB.', 'warning', 'Akses Dibatasi');
    return;
  }

  const nama = document.getElementById('bahan-nama').value.trim();
  const satuan = document.getElementById('bahan-satuan').value;
  const stok = parseFloat(document.getElementById('bahan-stok').value);

  if (!nama || !stok || stok <= 0) {
    showNotif('Pastikan nama bahan dan jumlah masuk valid.', 'warning', 'Data Belum Valid');
    return;
  }

  const existing = db.bahan.find(b => b.nama.toLowerCase() === nama.toLowerCase());
  if (existing && existing.satuan !== satuan) {
    showNotif(
      `Bahan "${existing.nama}" menggunakan satuan "${existing.satuan}". Gunakan satuan yang sama.`,
      'warning',
      'Satuan Tidak Sesuai'
    );
    return;
  }

  if (isPeranGudang()) {
    if (!Array.isArray(db.mutasiBahan)) db.mutasiBahan = [];
    const catatan = document.getElementById('bahan-catatan')?.value.trim() || '';
    const noBukti = `LPB-${String(db.mutasiBahan.length + 1).padStart(3, '0')}`;

    db.mutasiBahan.unshift({
      id: Date.now(),
      noBukti,
      jenis: 'masuk',
      status: 'menunggu',
      waktu: new Date().toLocaleString('id-ID'),
      nama,
      satuan,
      qty: stok,
      catatan,
      bahanId: existing ? existing.id : null
    });

    if (typeof catatAuditLog === 'function') {
      catatAuditLog('Ajukan LPB', 'Persediaan', `Mengajukan ${noBukti} untuk "${nama}" (${stok} ${satuan})`, 'info');
    }

    e.target.reset();
    saveDB();
    showNotif(
      `Bukti barang masuk ${noBukti} dikirim ke Bagian Akuntansi untuk penilaian harga dan penjurnalan.`,
      'success',
      'Pengajuan Terkirim'
    );
    return;
  }

  const totalHarga = parseFloat(document.getElementById('bahan-total-harga').value);
  if (!totalHarga || totalHarga <= 0) {
    showNotif('Masukkan total harga beli yang valid.', 'warning', 'Nominal Kosong');
    return;
  }

  if (db.kas < totalHarga) {
    showNotif('Saldo Kas tidak mencukupi untuk melakukan pembelian bahan baku ini.', 'error', 'Saldo Kas Kurang');
    return;
  }

  const hargaSatuan = totalHarga / stok;
  db.kas -= totalHarga;

  if (existing) {
    const hargaLama = existing.hargaSatuan;
    const nilaiLama = existing.stok * existing.hargaSatuan;
    existing.stok += stok;
    existing.hargaSatuan = (nilaiLama + totalHarga) / existing.stok;
    if (Math.abs(existing.hargaSatuan - hargaLama) > 0.01) {
      tandaiMenuTerdampakHargaBahan(existing.id);
    }
  } else {
    db.bahan.push({ id: Date.now(), nama, satuan, stok, hargaSatuan });
  }

  hitungUlangSemuaHPP();
  catatJurnalPembelian(nama, stok, satuan, totalHarga);

  if (typeof catatAuditLog === 'function') {
    catatAuditLog('Beli Bahan', 'Persediaan', `Membeli "${nama}" (${stok} ${satuan}) senilai ${formatRp(totalHarga)}`, 'success');
  }

  e.target.reset();
  previewHargaSatuanBahan();
  saveDB();
  showNotif('Stok bahan bertambah, HPP menu diperbarui otomatis, dan jurnal tercatat.', 'success', 'Pembelian Berhasil');
}

function bukaEditBahan(id) {
  if (isPeranOperasional()) return;
  const b = db.bahan.find(item => item.id === id);
  if (!b) return;

  const gudang = isPeranGudang();
  const akun = isPeranAkuntansi();
  renderDropdownSatuan();

  const titleEl = document.getElementById('modal-edit-bahan-title');
  const subEl = document.getElementById('modal-edit-bahan-subtitle');
  const wrapHarga = document.getElementById('wrap-edit-bahan-harga');
  const inputHarga = document.getElementById('edit-bahan-harga');
  const wrapCat = document.getElementById('wrap-edit-opname-catatan');
  const inputCat = document.getElementById('edit-opname-catatan');
  const btnSubmit = document.getElementById('btn-submit-edit-bahan');
  const inputNama = document.getElementById('edit-bahan-nama');
  const inputStok = document.getElementById('edit-bahan-stok');
  const selectSat = document.getElementById('edit-bahan-satuan');

  if (titleEl) {
    titleEl.textContent = gudang ? 'Stok Opname Fisik' : akun ? 'Koreksi Nilai Satuan Bahan' : 'Edit Data Bahan Baku';
  }
  if (subEl) {
    subEl.textContent = gudang
      ? 'Masukkan hasil hitung fisik. Selisih stok akan dikirim ke Bagian Akuntansi untuk jurnal penyesuaian.'
      : akun
        ? 'Kuantitas fisik dikelola Bagian Persediaan. Perubahan harga satuan otomatis memperbarui HPP dan jurnal penyesuaian.'
        : 'Perubahan harga satuan otomatis memperbarui HPP menu terkait.';
  }
  if (wrapHarga) wrapHarga.style.display = gudang ? 'none' : 'block';
  if (inputHarga) inputHarga.required = !gudang;
  if (wrapCat) wrapCat.style.display = gudang ? 'block' : 'none';
  if (inputCat) inputCat.value = '';
  if (btnSubmit) btnSubmit.textContent = gudang ? 'Ajukan Hasil Opname' : 'Simpan Perubahan';

  if (inputNama) inputNama.readOnly = gudang || akun;
  if (selectSat) selectSat.disabled = gudang || akun;
  if (inputStok) inputStok.readOnly = akun;

  document.getElementById('edit-bahan-id').value = b.id;
  document.getElementById('edit-bahan-nama').value = b.nama;
  document.getElementById('edit-bahan-stok').value = b.stok;
  document.getElementById('edit-bahan-satuan').value = b.satuan;
  document.getElementById('edit-bahan-harga').value = b.hargaSatuan;
  document.getElementById('modal-edit-bahan').style.display = 'flex';
}

function tutupModalEditBahan() {
  const modal = document.getElementById('modal-edit-bahan');
  if (modal) modal.style.display = 'none';
}

function simpanEditBahan(e) {
  e.preventDefault();
  if (isPeranOperasional()) return;
  const id = parseInt(document.getElementById('edit-bahan-id').value, 10);
  const b = db.bahan.find(item => item.id === id);
  if (!b) return;

  if (isPeranGudang()) {
    const stokBaru = parseFloat(document.getElementById('edit-bahan-stok').value);
    if (isNaN(stokBaru) || stokBaru < 0) {
      showNotif('Masukkan jumlah stok fisik yang valid.', 'warning', 'Data Tidak Valid');
      return;
    }
    if (Math.abs(stokBaru - b.stok) < 0.0001) {
      showNotif('Jumlah stok fisik sama dengan stok sistem saat ini.', 'warning', 'Tidak Ada Selisih');
      return;
    }
    if (!Array.isArray(db.mutasiBahan)) db.mutasiBahan = [];
    const catatan = document.getElementById('edit-opname-catatan')?.value.trim() || 'Hitung ulang stok fisik';
    const noBukti = `OPN-${String(db.mutasiBahan.length + 1).padStart(3, '0')}`;

    db.mutasiBahan.unshift({
      id: Date.now(),
      noBukti,
      jenis: 'opname',
      status: 'menunggu',
      waktu: new Date().toLocaleString('id-ID'),
      bahanId: b.id,
      nama: b.nama,
      satuan: b.satuan,
      stokSistem: b.stok,
      stokFisik: stokBaru,
      selisihQty: stokBaru - b.stok,
      catatan
    });

    if (typeof catatAuditLog === 'function') {
      catatAuditLog('Ajukan Opname', 'Persediaan', `Mengajukan ${noBukti} untuk "${b.nama}" (${b.stok} -> ${stokBaru} ${b.satuan})`, 'warning');
    }

    tutupModalEditBahan();
    saveDB();
    showNotif(
      `Hasil stok opname ${noBukti} dikirim ke Bagian Akuntansi untuk penyesuaian nilai dan jurnal.`,
      'success',
      'Opname Diajukan'
    );
    return;
  }

  const hargaBaru = parseFloat(document.getElementById('edit-bahan-harga').value);
  if (isNaN(hargaBaru) || hargaBaru < 0) {
    showNotif('Masukkan harga satuan bahan baku yang valid.', 'warning', 'Data Tidak Valid');
    return;
  }

  if (isPeranAkuntansi()) {
    const hargaLama = b.hargaSatuan;
    const nilaiLama = b.stok * b.hargaSatuan;
    b.hargaSatuan = hargaBaru;
    const nilaiBaru = b.stok * b.hargaSatuan;
    const selisih = nilaiBaru - nilaiLama;

    if (Math.abs(hargaBaru - hargaLama) > 0.01) {
      tandaiMenuTerdampakHargaBahan(b.id);
    }

    if (Math.abs(selisih) > 0.01 && typeof catatJurnalPenyesuaianPersediaan === 'function') {
      catatJurnalPenyesuaianPersediaan(b.nama, selisih, 'Koreksi Nilai Satuan Bahan');
    }

    if (typeof catatAuditLog === 'function') {
      catatAuditLog('Koreksi Nilai Bahan', 'Persediaan', `Mengubah harga "${b.nama}" dari ${formatRp(hargaLama)} ke ${formatRp(hargaBaru)}/${b.satuan}`, 'warning');
    }

    hitungUlangSemuaHPP();
    tutupModalEditBahan();
    saveDB();
    showNotif('Harga satuan diperbarui, jurnal penyesuaian tercatat, dan HPP dihitung ulang.', 'success', 'Nilai Diperbarui');
    return;
  }

  const namaBaru = document.getElementById('edit-bahan-nama').value.trim();
  const stokBaru = parseFloat(document.getElementById('edit-bahan-stok').value);
  const satuanBaru = document.getElementById('edit-bahan-satuan').value;

  if (!namaBaru || isNaN(stokBaru) || stokBaru < 0) {
    showNotif('Periksa kembali nama, stok, dan harga satuan bahan baku.', 'warning', 'Data Tidak Valid');
    return;
  }

  const duplikat = db.bahan.some(x => x.id !== id && x.nama.toLowerCase() === namaBaru.toLowerCase());
  if (duplikat) {
    showNotif(`Bahan baku "${namaBaru}" sudah ada di daftar persediaan.`, 'warning', 'Nama Duplikat');
    return;
  }

  if (satuanBaru !== b.satuan) {
    const menuPemakai = db.menu.filter(m => (m.resep || []).some(r => r.bahanId === id));
    if (menuPemakai.length > 0) {
      const daftarNama = menuPemakai.map(m => m.nama).join(', ');
      showNotif(
        `Satuan "${b.nama}" tidak dapat diubah karena masih dipakai pada menu: ${daftarNama}.`,
        'warning',
        'Satuan Sedang Digunakan'
      );
      return;
    }
  }

  const hargaLama = b.hargaSatuan;
  const nilaiLama = b.stok * b.hargaSatuan;
  b.nama = namaBaru;
  b.stok = stokBaru;
  b.satuan = satuanBaru;
  b.hargaSatuan = hargaBaru;
  const selisih = (b.stok * b.hargaSatuan) - nilaiLama;

  if (Math.abs(hargaBaru - hargaLama) > 0.01) {
    tandaiMenuTerdampakHargaBahan(b.id);
  }

  if (Math.abs(selisih) > 0.01 && typeof catatJurnalPenyesuaianPersediaan === 'function') {
    catatJurnalPenyesuaianPersediaan(b.nama, selisih, 'Koreksi Data Bahan Baku');
  }

  if (typeof catatAuditLog === 'function') {
    catatAuditLog('Edit Bahan', 'Persediaan', `Memperbarui "${namaBaru}" (${stokBaru} ${satuanBaru}, ${formatRp(hargaBaru)}/${satuanBaru})`, 'info');
  }

  hitungUlangSemuaHPP();
  tutupModalEditBahan();
  saveDB();
  showNotif('Data bahan baku, jurnal penyesuaian, dan HPP menu terkait berhasil diperbarui.', 'success', 'Perubahan Disimpan');
}

function verifikasiMutasiBahan(mutasiId) {
  if (isPeranGudang() || isPeranOperasional()) return;
  const m = (db.mutasiBahan || []).find(x => x.id === mutasiId && x.status === 'menunggu');
  if (!m) return;

  if (m.jenis === 'masuk') {
    const inputEl = document.getElementById(`verif-harga-${m.id}`);
    const totalHarga = parseFloat(inputEl?.value);
    if (!totalHarga || totalHarga <= 0) {
      showNotif('Masukkan total nilai pembelian (Rp) sebelum memposting jurnal.', 'warning', 'Nominal Belum Diisi');
      inputEl?.focus();
      return;
    }
    if (db.kas < totalHarga) {
      showNotif('Saldo Kas tidak mencukupi untuk memposting pembelian ini.', 'error', 'Saldo Kas Kurang');
      return;
    }

    const existing = db.bahan.find(b => b.nama.toLowerCase() === m.nama.toLowerCase());
    if (existing && existing.satuan !== m.satuan) {
      showNotif(`Satuan "${m.nama}" berbeda dari stok aktif (${existing.satuan}).`, 'warning', 'Satuan Tidak Sesuai');
      return;
    }

    const hargaSatuan = totalHarga / m.qty;
    db.kas -= totalHarga;

    if (existing) {
      const hargaLama = existing.hargaSatuan;
      const nilaiLama = existing.stok * existing.hargaSatuan;
      existing.stok += m.qty;
      existing.hargaSatuan = (nilaiLama + totalHarga) / existing.stok;
      if (Math.abs(existing.hargaSatuan - hargaLama) > 0.01) {
        tandaiMenuTerdampakHargaBahan(existing.id);
      }
    } else {
      db.bahan.push({ id: Date.now(), nama: m.nama, satuan: m.satuan, stok: m.qty, hargaSatuan });
    }

    hitungUlangSemuaHPP();
    catatJurnalPembelian(`${m.nama} [${m.noBukti}]`, m.qty, m.satuan, totalHarga);
    m.status = 'diposting';
    m.totalHarga = totalHarga;
    m.dipostingPada = new Date().toLocaleString('id-ID');

    if (typeof catatAuditLog === 'function') {
      catatAuditLog('Posting LPB', 'Persediaan', `Memposting ${m.noBukti} "${m.nama}" (+${m.qty} ${m.satuan}) senilai ${formatRp(totalHarga)}`, 'success');
    }

    saveDB();
    showNotif(`Mutasi ${m.noBukti} telah dinilai dan diposting ke Jurnal Umum.`, 'success', 'Verifikasi Selesai');
    return;
  }

  if (m.jenis === 'opname') {
    const b = db.bahan.find(x => x.id === m.bahanId);
    if (!b) {
      showNotif('Data bahan baku terkait tidak ditemukan.', 'error', 'Data Tidak Ada');
      return;
    }
    const stokFisik = Math.max(0, Number(m.stokFisik) || 0);
    const selisihQty = stokFisik - b.stok;
    const selisihNilai = selisihQty * b.hargaSatuan;

    b.stok = stokFisik;
    hitungUlangSemuaHPP();

    if (Math.abs(selisihNilai) > 0.01 && typeof catatJurnalPenyesuaianPersediaan === 'function') {
      catatJurnalPenyesuaianPersediaan(b.nama, selisihNilai, `Stok Opname (${m.noBukti})`);
    }

    m.status = 'diposting';
    m.selisihNilai = selisihNilai;
    m.dipostingPada = new Date().toLocaleString('id-ID');

    if (typeof catatAuditLog === 'function') {
      const tandaSelisih = selisihNilai >= 0 ? '+' : '-';
      catatAuditLog('Posting Opname', 'Persediaan', `Menyetujui ${m.noBukti} "${b.nama}" menjadi ${stokFisik} ${b.satuan} (selisih ${tandaSelisih}${formatRp(Math.abs(selisihNilai))})`, 'warning');
    }

    saveDB();
    showNotif(
      Math.abs(selisihNilai) > 0.01
        ? `Opname ${m.noBukti} disetujui. Jurnal penyesuaian ${formatRp(Math.abs(selisihNilai))} telah dicatat.`
        : `Opname ${m.noBukti} disetujui. Stok fisik sudah sama dengan stok sistem.`,
      'success',
      'Opname Diposting'
    );
  }
}

function tolakMutasiBahan(mutasiId) {
  if (isPeranGudang() || isPeranOperasional()) return;
  const m = (db.mutasiBahan || []).find(x => x.id === mutasiId && x.status === 'menunggu');
  if (!m) return;

  showConfirm(
    `Tolak Pengajuan ${m.noBukti}?`,
    `Bukti ${m.jenis === 'masuk' ? 'barang masuk' : 'stok opname'} untuk "${m.nama}" tidak akan diposting ke stok atau jurnal.`,
    () => {
      m.status = 'ditolak';
      m.dipostingPada = new Date().toLocaleString('id-ID');

      if (typeof catatAuditLog === 'function') {
        catatAuditLog('Tolak Mutasi', 'Persediaan', `Menolak ${m.noBukti} untuk "${m.nama}"`, 'danger');
      }

      saveDB();
      showNotif(`Pengajuan ${m.noBukti} telah ditolak.`, 'warning', 'Pengajuan Ditolak');
    }
  );
}

function renderVerifikasiMutasi() {
  const card = document.getElementById('card-verifikasi-mutasi');
  if (!card) return;

  if (isPeranOperasional()) {
    card.style.display = 'none';
    return;
  }

  const list = Array.isArray(db.mutasiBahan) ? db.mutasiBahan : [];
  if (isPeranGudang()) {
    const recent = list.slice(0, 12);
    if (recent.length === 0) {
      card.style.display = 'none';
      return;
    }
    card.style.display = 'block';
    const rows = recent.map(m => {
      const detail = m.jenis === 'masuk'
        ? `+${Number(m.qty).toLocaleString('id-ID')} ${m.satuan}`
        : `${Number(m.stokSistem).toLocaleString('id-ID')} → ${Number(m.stokFisik).toLocaleString('id-ID')} ${m.satuan}`;
      const badgeCls = m.status === 'diposting'
        ? 'badge-green'
        : (m.status === 'ditolak' ? 'badge-danger' : 'badge-warning');
      const statusText = m.status === 'diposting'
        ? 'Diposting Akuntansi'
        : (m.status === 'ditolak' ? 'Ditolak' : 'Menunggu Akuntansi');

      return `
        <tr>
          <td><strong style="font-family: 'JetBrains Mono', monospace; color: var(--primary);">${escPersHtml(m.noBukti)}</strong></td>
          <td>${m.jenis === 'masuk' ? 'Barang Masuk (LPB)' : 'Stok Opname'}</td>
          <td><strong>${escPersHtml(m.nama)}</strong>${m.catatan ? `<div style="font-size: 0.74rem; color: var(--text-muted);">${escPersHtml(m.catatan)}</div>` : ''}</td>
          <td class="text-right">${escPersHtml(detail)}</td>
          <td class="text-right"><span class="badge ${badgeCls}">${statusText}</span></td>
        </tr>
      `;
    }).join('');

    card.innerHTML = `
      <div class="card-header-flex">
        <h3>Status Bukti Mutasi ke Bagian Akuntansi</h3>
        <span class="badge badge-blue">${recent.filter(x => x.status === 'menunggu').length} Menunggu</span>
      </div>
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>No. Bukti</th>
              <th>Jenis</th>
              <th>Bahan Baku</th>
              <th class="text-right">Kuantitas Fisik</th>
              <th class="text-right">Status</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
    return;
  }

  const pending = list.filter(x => x.status === 'menunggu');
  if (pending.length === 0) {
    card.style.display = 'none';
    return;
  }

  card.style.display = 'block';
  const rows = pending.map(m => {
    if (m.jenis === 'masuk') {
      return `
        <tr>
          <td>
            <strong style="font-family: 'JetBrains Mono', monospace; color: var(--primary);">${escPersHtml(m.noBukti)}</strong>
            <div style="font-size: 0.72rem; color: var(--text-muted);">${escPersHtml(m.waktu)}</div>
          </td>
          <td><span class="badge badge-blue">LPB Masuk</span></td>
          <td><strong>${escPersHtml(m.nama)}</strong>${m.catatan ? `<div style="font-size: 0.74rem; color: var(--text-muted);">${escPersHtml(m.catatan)}</div>` : ''}</td>
          <td class="text-right">+${Number(m.qty).toLocaleString('id-ID')}&nbsp;${escPersHtml(m.satuan)}</td>
          <td class="text-right">
            <input type="number" id="verif-harga-${m.id}" class="mutasi-harga-input" min="100" placeholder="Total Rp" />
          </td>
          <td class="text-right" style="white-space: nowrap;">
            <button type="button" class="btn btn-success btn-sm" onclick="verifikasiMutasiBahan(${m.id})">Posting</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="tolakMutasiBahan(${m.id})">Tolak</button>
          </td>
        </tr>
      `;
    }

    const bahanAktif = db.bahan.find(b => b.id === m.bahanId);
    const stokSaatIni = bahanAktif ? bahanAktif.stok : m.stokSistem;
    const selisihAktif = m.stokFisik - stokSaatIni;
    const estNilai = bahanAktif ? selisihAktif * bahanAktif.hargaSatuan : 0;
    const peringatanStok = Math.abs(stokSaatIni - m.stokSistem) > 0.0001
      ? `<div style="font-size: 0.72rem; color: var(--warning);">Stok berubah sejak opname (kini ${stokSaatIni.toLocaleString('id-ID')} ${escPersHtml(m.satuan)})</div>`
      : '';

    return `
      <tr>
        <td>
          <strong style="font-family: 'JetBrains Mono', monospace; color: var(--primary);">${escPersHtml(m.noBukti)}</strong>
          <div style="font-size: 0.72rem; color: var(--text-muted);">${escPersHtml(m.waktu)}</div>
        </td>
        <td><span class="badge badge-warning">Opname</span></td>
        <td><strong>${escPersHtml(m.nama)}</strong><div style="font-size: 0.74rem; color: var(--text-muted);">${escPersHtml(m.catatan || '')}</div>${peringatanStok}</td>
        <td class="text-right">${stokSaatIni.toLocaleString('id-ID')} → ${Number(m.stokFisik).toLocaleString('id-ID')}&nbsp;${escPersHtml(m.satuan)}</td>
        <td class="text-right">
          <span class="${estNilai >= 0 ? 'text-success' : 'text-danger'}"><strong>${estNilai >= 0 ? '+' : ''}${formatRp(estNilai)}</strong></span>
        </td>
        <td class="text-right" style="white-space: nowrap;">
          <button type="button" class="btn btn-success btn-sm" onclick="verifikasiMutasiBahan(${m.id})">Posting</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="tolakMutasiBahan(${m.id})">Tolak</button>
        </td>
      </tr>
    `;
  }).join('');

  card.innerHTML = `
    <div class="card-header-flex">
      <div>
        <h3>Antrean Verifikasi Mutasi Gudang</h3>
        <p class="subtitle" style="font-size: 0.78rem;">Input nilai rupiah untuk barang masuk (LPB) atau setujui selisih stok opname agar terposting ke Jurnal Umum.</p>
      </div>
      <span class="badge badge-warning">${pending.length} Menunggu Penilaian</span>
    </div>
    <div class="table-scroll">
      <table>
        <thead>
          <tr>
            <th>No. Bukti</th>
            <th>Jenis</th>
            <th>Bahan Baku</th>
            <th class="text-right">Kuantitas</th>
            <th class="text-right">Penilaian (Rp)</th>
            <th class="text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function hapusBahan(id) {
  if (!isPeranOwner()) {
    showNotif('Penghapusan data bahan baku hanya dapat dilakukan oleh Pemilik Usaha.', 'warning', 'Akses Dibatasi');
    return;
  }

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

    if (typeof catatAuditLog === 'function') {
      catatAuditLog('Hapus Bahan', 'Persediaan', `Menghapus bahan "${target.nama}"`, 'danger');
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
  if (isPeranOperasional()) return;
  if (typeof pakaiHargaRekomendasiHpp === 'function') pakaiHargaRekomendasiHpp();
}

function tambahItemResep() {
  if (isPeranAkuntansi()) {
    showNotif('Komposisi bahan baku ditentukan oleh Bagian Operasional.', 'warning', 'Resep Terkunci');
    return;
  }
  const bahanId = parseInt(document.getElementById('pilih-bahan-resep')?.value, 10);
  const jumlah = parseFloat(document.getElementById('takaran-resep')?.value);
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

  const takaranEl = document.getElementById('takaran-resep');
  if (takaranEl) takaranEl.value = '';
  renderResepSementara();
}

function renderResepSementara() {
  const ul = document.getElementById('list-resep-sementara');
  if (!ul) return;
  ul.innerHTML = '';

  if (resepSementara.length === 0) {
    ul.innerHTML = '<li style="padding: 10px; background: var(--bg-subtle); border-radius: 8px; text-align: center; font-size: 0.8rem;">Belum ada bahan dipilih untuk menu ini</li>';
    return;
  }

  resepSementara.forEach((item, idx) => {
    const b = db.bahan.find(x => x.id === item.bahanId);
    if (!b) return;
    ul.innerHTML += `
      <li style="display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 8px 12px; background: var(--bg-subtle); border: 1px solid var(--border); border-radius: 8px; margin-bottom: 6px;">
        <span><strong>${escPersHtml(b.nama)}</strong> (${item.jumlah} ${escPersHtml(b.satuan)})</span>
        <button type="button" onclick="hapusItemResep(${idx})" style="background: none; border: none; color: var(--danger); font-weight: 700; cursor: pointer;">✕</button>
      </li>`;
  });
}

function hapusItemResep(idx) {
  if (isPeranAkuntansi()) return;
  resepSementara.splice(idx, 1);
  renderResepSementara();
}

function editMenu(menuId) {
  const m = db.menu.find(item => item.id === menuId);
  if (!m) return;

  if (isPeranAkuntansi()) {
    if (typeof bukaHalamanHpp === 'function') bukaHalamanHpp(document.getElementById('nav-resep'));
    if (typeof pilihMenuUntukHpp === 'function') pilihMenuUntukHpp(menuId);
    return;
  }

  document.getElementById('edit-menu-id').value = m.id;
  document.getElementById('menu-nama').value = m.nama;
  resepSementara = (m.resep || []).map(r => ({ bahanId: r.bahanId, jumlah: r.jumlah }));

  const titleEl = document.getElementById('form-menu-title');
  if (titleEl) titleEl.textContent = `Ubah Resep: ${m.nama}`;
  const btnBatal = document.getElementById('btn-batal-edit-menu');
  if (btnBatal) btnBatal.style.display = 'inline-block';
  const btnSimpan = document.getElementById('btn-simpan-menu');
  if (btnSimpan) btnSimpan.textContent = 'Simpan Revisi & Notifikasi Akuntansi';
  renderResepSementara();

  // Tambahan: otomatis scroll ke atas menuju form edit & fokus ke input nama
  if (titleEl) {
    titleEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  document.getElementById('menu-nama')?.focus({ preventScroll: true });
}

function batalEditMenu() {
  const editIdEl = document.getElementById('edit-menu-id');
  if (editIdEl) editIdEl.value = '';
  const namaEl = document.getElementById('menu-nama');
  if (namaEl) namaEl.value = '';
  const takaranEl = document.getElementById('takaran-resep');
  if (takaranEl) takaranEl.value = '';
  resepSementara = [];

  const titleEl = document.getElementById('form-menu-title');
  if (titleEl) titleEl.textContent = '1. Tambah Menu & Resep Baru';
  const btnBatal = document.getElementById('btn-batal-edit-menu');
  if (btnBatal) btnBatal.style.display = 'none';
  const btnSimpan = document.getElementById('btn-simpan-menu');
  if (btnSimpan) btnSimpan.textContent = 'Simpan Menu & Kirim ke Akuntansi';
  renderResepSementara();
}

function simpanMenuBaru() {
  if (isPeranAkuntansi()) {
    showNotif('Perubahan resep standar hanya dilakukan Bagian Operasional atau Pemilik Usaha.', 'warning', 'Akses Dibatasi');
    return;
  }

  const editId = document.getElementById('edit-menu-id')?.value || '';
  const nama = document.getElementById('menu-nama')?.value.trim() || '';

  if (!nama || resepSementara.length === 0) {
    showNotif('Lengkapi nama menu dan minimal 1 bahan baku.', 'warning', 'Data Belum Lengkap');
    return;
  }

  let totalBBB = 0;
  resepSementara.forEach(item => {
    const b = db.bahan.find(x => x.id === item.bahanId);
    if (b) totalBBB += b.hargaSatuan * item.jumlah;
  });

  if (editId) {
    const idx = db.menu.findIndex(m => m.id === parseInt(editId, 10));
    if (idx !== -1) {
      const lama = db.menu[idx];
      db.menu[idx] = {
        ...lama,
        nama,
        resep: [...resepSementara],
        resepDiubahOps: true,
        resepDiubahGudang: Boolean(lama.resepDiubahGudang),
        hpp: totalBBB + (Number(lama.btkl) || 0) + (Number(lama.bop) || 0)
      };
    }

    if (typeof catatAuditLog === 'function') {
      catatAuditLog('Ubah Resep', 'Menu & Resep', `Mengubah resep menu "${nama}"`, 'info');
    }

    batalEditMenu();
    saveDB();
    updateBadgeNotifHpp();
    showNotif('Revisi resep tersimpan dan notifikasi dikirim ke Bagian Akuntansi untuk hitung ulang HPP.', 'success', 'Terkirim ke Akuntansi');
  } else {
    db.menu.push({
      id: Date.now(),
      nama,
      resep: [...resepSementara],
      btkl: 0,
      bop: 0,
      jumlahProduksi: 1,
      hpp: totalBBB,
      hargaJual: 0,
      stokJadi: 0,
      nilaiJadi: 0,
      statusBiaya: 'belum_dinilai',
      resepDiubahOps: false,
      resepDiubahGudang: false,
      statusBiaya: 'belum_dinilai',
      resepDiubahOps: false,
      resepDiubahGudang: false,
      btklList: [],
      bopList: [],
      btklBopDiatur: false
    });

    if (typeof catatAuditLog === 'function') {
      catatAuditLog('Tambah Menu', 'Menu & Resep', `Menambahkan menu baru "${nama}" (${resepSementara.length} bahan)`, 'success');
    }

    batalEditMenu();
    saveDB();
    updateBadgeNotifHpp();
    showNotif(`Menu "${nama}" tersimpan dan notifikasi otomatis masuk ke Bagian Akuntansi.`, 'success', 'Terkirim ke Akuntansi');
  }
}

function hapusMenu(menuId) {
  const target = db.menu.find(m => m.id === menuId);
  if (!target) return;

  const bolehHapusOps = isPeranOperasional() && (target.statusBiaya === 'belum_dinilai' || (Number(target.hargaJual) || 0) <= 0);
  if (!isPeranOwner() && !bolehHapusOps) {
    showNotif('Penghapusan menu aktif hanya dapat dilakukan oleh Pemilik Usaha.', 'warning', 'Akses Dibatasi');
    return;
  }

  if ((Number(target.stokJadi) || 0) > 0) {
    showNotif(
      `Menu "${target.nama}" masih memiliki ${target.stokJadi} porsi stok barang jadi (akun 103). Jual habis stok jadi terlebih dahulu sebelum menghapus menu.`,
      'warning',
      'Stok Barang Jadi Aktif'
    );
    return;
  }

  showConfirm('Hapus Menu?', `Menu "${target.nama}" akan dihapus dari daftar.`, () => {
    const editIdEl = document.getElementById('edit-menu-id');
    const sedangDiedit = editIdEl && parseInt(editIdEl.value, 10) === menuId;
    const hppIdEl = document.getElementById('hpp-menu-id');
    const sedangDihitungHpp = hppIdEl && parseInt(hppIdEl.value, 10) === menuId;

    db.menu = db.menu.filter(m => m.id !== menuId);
    if (sedangDiedit) batalEditMenu();
    if (sedangDihitungHpp) batalEditHpp();

    if (typeof catatAuditLog === 'function') {
      catatAuditLog('Hapus Menu', 'Menu & Resep', `Menghapus menu "${target.nama}"`, 'danger');
    }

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
      selectTambah.innerHTML += `<option value="${escPersHtml(s.kode)}">${escPersHtml(s.label)}</option>`;
    });
    if (valLama && db.satuanList.some(s => s.kode === valLama)) selectTambah.value = valLama;
  }

  if (selectEdit) {
    selectEdit.innerHTML = '';
    db.satuanList.forEach(s => {
      selectEdit.innerHTML += `<option value="${escPersHtml(s.kode)}">${escPersHtml(s.label)}</option>`;
    });
  }

  if (daftarBadge) {
    daftarBadge.innerHTML = '';
    db.satuanList.forEach((s, idx) => {
      daftarBadge.innerHTML += `
        <span style="display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; background: #fff; border: 1px solid var(--border); border-radius: 20px; font-size: 0.8rem;">
          <strong>${escPersHtml(s.kode)}</strong> <span style="color: var(--text-muted);">(${escPersHtml(s.label)})</span>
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

  if (typeof catatAuditLog === 'function') {
    catatAuditLog('Tambah Satuan', 'Pengaturan', `Menambahkan satuan "${kode}" (${label})`, 'info');
  }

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

    if (typeof catatAuditLog === 'function') {
      catatAuditLog('Hapus Satuan', 'Pengaturan', `Menghapus satuan "${target.kode}" (${target.label})`, 'danger');
    }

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
      selectBeban.innerHTML += `<option value="${escPersHtml(fullLabel)}">${escPersHtml(fullLabel)}</option>`;
    });
    if (valLama && db.akunBebanList.some(a => `${a.kode} - ${a.nama}` === valLama)) selectBeban.value = valLama;
  }

  const daftarBadgeAkun = document.getElementById('daftar-badge-akun');
  if (daftarBadgeAkun) {
    daftarBadgeAkun.innerHTML = '';
    db.akunBebanList.forEach((a, idx) => {
      daftarBadgeAkun.innerHTML += `
        <span style="display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; background: #fff; border: 1px solid var(--border); border-radius: 20px; font-size: 0.8rem;">
          <strong>${escPersHtml(a.kode)}</strong> <span style="color: var(--text-secondary);">— ${escPersHtml(a.nama)}</span>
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

  if (typeof catatAuditLog === 'function') {
    catatAuditLog('Tambah Akun', 'Pengaturan', `Menambahkan akun beban "${kode} - ${nama}"`, 'info');
  }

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

    if (typeof catatAuditLog === 'function') {
      catatAuditLog('Hapus Akun', 'Pengaturan', `Menghapus akun beban "${target.kode} - ${target.nama}"`, 'danger');
    }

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
  document.querySelectorAll('.brand-logo, .login-logo-badge').forEach(el => { el.textContent = inisial; });
  document.querySelectorAll('.nama-usaha-display').forEach(el => { el.textContent = namaUsaha; });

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
    strukCatatan.appendChild(document.createTextNode('Transaksi telah terposting otomatis ke Jurnal Umum.'));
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

  const rc = s.roleCodes || { owner: '0000', akuntansi: '1111', operasional: '4444', dapur: '2222', kasir: '3333' };
  setVal('code-owner', rc.owner ?? '0000');
  setVal('code-akuntansi', rc.akuntansi ?? '1111');
  setVal('code-operasional', rc.operasional ?? '4444');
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

  const hppMenuIdEl = document.getElementById('hpp-menu-id');
  if (!hppMenuIdEl || !hppMenuIdEl.value) {
    const btklEl = document.getElementById('hpp-btkl');
    const bopEl = document.getElementById('hpp-bop');
    if (btklEl) btklEl.value = db.settings.defaultBtkl;
    if (bopEl) bopEl.value = db.settings.defaultBop;
  }

  if (typeof catatAuditLog === 'function') {
    catatAuditLog('Update Pengaturan', 'Pengaturan', `Memperbarui profil usaha "${namaUsaha}" (target food cost ${targetFoodCost}%)`, 'info');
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
  const operasional = (document.getElementById('code-operasional')?.value || '').trim();
  const dapur = (document.getElementById('code-dapur')?.value || '').trim();
  const kasir = (document.getElementById('code-kasir')?.value || '').trim();

  if (!owner || !akuntansi || !operasional || !dapur || !kasir) {
    showNotif('Semua kode bagian wajib diisi.', 'warning', 'Kode Belum Lengkap');
    return;
  }

  db.settings = {
    ...(db.settings || {}),
    roleCodes: { owner, akuntansi, operasional, dapur, kasir }
  };

  if (typeof catatAuditLog === 'function') {
    catatAuditLog('Ubah Kode Akses', 'Pengaturan', 'Memperbarui kode akses untuk seluruh bagian', 'warning');
  }

  saveDB();
  showNotif('Kode akses untuk seluruh bagian berhasil disimpan.', 'success', 'Kode Diperbarui');
}

function renderPersediaan() {
  const gudang = isPeranGudang();
  const ops = isPeranOperasional();
  const akun = isPeranAkuntansi();
  terapkanTampilanPerRole();
  renderDropdownSatuan();
  renderDaftarAkun();
  renderPengaturan();
  renderVerifikasiMutasi();

  const bahanTbody = document.getElementById('tabel-bahan');
  const selectBahan = document.getElementById('pilih-bahan-resep');
  if (!bahanTbody || !selectBahan) return;

  bahanTbody.innerHTML = '';
  selectBahan.innerHTML = '';

  const tfootBahan = document.getElementById('tfoot-tabel-bahan');
  const countBadge = document.getElementById('persediaan-count-badge');
  const totalBar = document.getElementById('persediaan-total-bar');
  const totalSub = document.getElementById('persediaan-total-sub');
  const totalValEl = document.getElementById('persediaan-total-nilai');

  let totalNilaiPersediaan = 0;

  if (db.bahan.length === 0) {
    const colCount = gudang ? 4 : 5;
    bahanTbody.innerHTML = `<tr><td colspan="${colCount}" style="text-align: center; color: var(--text-muted); padding: 18px;">Belum ada bahan baku tercatat.</td></tr>`;
    selectBahan.innerHTML = `<option value="">-- Belum ada bahan baku --</option>`;
  } else {
    db.bahan.forEach(b => {
      const nilaiItem = (Number(b.stok) || 0) * (Number(b.hargaSatuan) || 0);
      totalNilaiPersediaan += nilaiItem;

      if (gudang) {
        const pendingMasuk = (db.mutasiBahan || [])
          .filter(m => m.status === 'menunggu' && m.jenis === 'masuk' && m.nama.toLowerCase() === b.nama.toLowerCase())
          .reduce((s, m) => s + (Number(m.qty) || 0), 0);
        const pendingOpname = (db.mutasiBahan || []).some(
          m => m.status === 'menunggu' && m.jenis === 'opname' && m.bahanId === b.id
        );

        let statusHtml = '<span class="badge badge-green">Sinkron</span>';
        if (pendingOpname) statusHtml = '<span class="badge badge-warning">Opname Menunggu</span>';
        else if (pendingMasuk > 0) statusHtml = `<span class="badge badge-blue">+${pendingMasuk.toLocaleString('id-ID')} Menunggu</span>`;

        bahanTbody.innerHTML += `
          <tr>
            <td><strong>${escPersHtml(b.nama)}</strong></td>
            <td class="text-right">${b.stok.toLocaleString('id-ID')}&nbsp;${escPersHtml(b.satuan)}</td>
            <td class="text-right">${statusHtml}</td>
            <td class="text-right" style="white-space: nowrap;">
              <button type="button" class="btn btn-outline btn-sm" onclick="bukaEditBahan(${b.id})">Opname</button>
            </td>
          </tr>
        `;
      } else if (!ops) {
        bahanTbody.innerHTML += `
          <tr>
            <td><strong>${escPersHtml(b.nama)}</strong></td>
            <td class="text-right">${b.stok.toLocaleString('id-ID')}&nbsp;${escPersHtml(b.satuan)}</td>
            <td class="text-right">${formatRp(b.hargaSatuan)}</td>
            <td class="text-right">${formatRp(nilaiItem)}</td>
            <td class="text-right" style="white-space: nowrap;">
              ${akun
                ? `<button type="button" class="btn btn-outline btn-sm" onclick="bukaEditBahan(${b.id})">Koreksi Nilai</button>`
                : `<button type="button" onclick="bukaEditBahan(${b.id})" style="background:none; border:none; color:var(--primary); cursor:pointer; font-weight:700; margin-right:6px;" title="Edit Bahan">✏️</button>
                   <button type="button" onclick="hapusBahan(${b.id})" style="background:none; border:none; color:var(--danger); cursor:pointer; font-weight:700;" title="Hapus Bahan">✕</button>`}
            </td>
          </tr>
        `;
      }

      selectBahan.innerHTML += ops
        ? `<option value="${b.id}">${escPersHtml(b.nama)} (Stok: ${b.stok.toLocaleString('id-ID')} ${escPersHtml(b.satuan)})</option>`
        : `<option value="${b.id}">${escPersHtml(b.nama)} — ${formatRp(b.hargaSatuan)} / ${escPersHtml(b.satuan)}</option>`;
    });
  }

  if (countBadge) {
    countBadge.textContent = `${db.bahan.length} Jenis Bahan`;
  }

  const tampilNilai = !gudang && !ops;
  if (totalBar) totalBar.style.display = tampilNilai ? 'flex' : 'none';
  if (totalSub) totalSub.textContent = `${db.bahan.length} jenis bahan baku tercatat`;
  if (totalValEl) totalValEl.textContent = formatRp(totalNilaiPersediaan);

  if (tfootBahan) {
    if (tampilNilai) {
      tfootBahan.style.display = '';
      tfootBahan.innerHTML = `
        <tr class="persediaan-tfoot-row">
          <td colspan="3" class="text-right">Total Nilai Keseluruhan</td>
          <td class="text-right">${formatRp(totalNilaiPersediaan)}</td>
          <td></td>
        </tr>
      `;
    } else {
      tfootBahan.style.display = 'none';
      tfootBahan.innerHTML = '';
    }
  }

  const menuTbody = document.getElementById('tabel-menu');
  if (menuTbody) {
    menuTbody.innerHTML = '';
    if (db.menu.length === 0) {
      const colCount = ops ? 4 : 5;
      menuTbody.innerHTML = `<tr><td colspan="${colCount}" style="text-align: center; color: var(--text-muted); padding: 18px;">Belum ada menu atau resep terdaftar.</td></tr>`;
    } else {
      db.menu.forEach(m => {
        const bbb = hitungTotalBBBMenu(m);
        const qtyProd = m.jumlahProduksi || 1;
        const stokJadi = Math.max(0, Number(m.stokJadi) || 0);
        const totalHppBatch = m.hpp * qtyProd;
        const margin = m.hargaJual > 0 ? ((m.hargaJual - m.hpp) / m.hargaJual * 100).toFixed(1) : '0.0';
        const belumDinilai = m.statusBiaya === 'belum_dinilai' || (Number(m.hargaJual) || 0) <= 0;
        const direvisiOps = m.resepDiubahOps === true;
        const direvisiGudang = m.resepDiubahGudang === true;
        const direvisi = direvisiOps || direvisiGudang;

        if (ops) {
          const chipsResep = (m.resep || []).map(r => {
            const b = db.bahan.find(x => x.id === r.bahanId);
            return b ? `<span class="cost-chip">${escPersHtml(b.nama)}: ${r.jumlah} ${escPersHtml(b.satuan)}</span>` : '';
          }).join('');
          const statusBadge = belumDinilai
            ? '<span class="badge badge-warning">Menunggu HPP</span>'
            : (direvisi ? '<span class="badge badge-blue">Menunggu Hitung Ulang</span>' : '<span class="badge badge-green">Aktif</span>');

          menuTbody.innerHTML += `
            <tr>
              <td>
                <strong class="menu-row-title">${escPersHtml(m.nama)}</strong>
                <div class="menu-cost-meta">${chipsResep || '<span class="cost-chip">Belum ada bahan</span>'}</div>
              </td>
              <td class="text-right">${qtyProd} porsi</td>
              <td class="text-right">${statusBadge}</td>
              <td class="text-right" style="white-space: nowrap;">
                <button type="button" class="btn btn-outline btn-sm" onclick="editMenu(${m.id})">Ubah</button>
                ${belumDinilai ? `<button type="button" onclick="hapusMenu(${m.id})" style="background:none; border:none; color:var(--danger); cursor:pointer; font-weight:700; margin-left:6px;" title="Hapus Draf">✕</button>` : ''}
              </td>
            </tr>
          `;
        } else {
          const tagReview = belumDinilai
            ? '<span class="badge badge-warning" style="margin-left: 6px;">Perlu Hitung HPP</span>'
            : (direvisiOps
                ? '<span class="badge badge-blue" style="margin-left: 6px;">Resep Direvisi Ops</span>'
                : (direvisiGudang ? '<span class="badge badge-blue" style="margin-left: 6px;">Harga Bahan Berubah</span>' : ''));

          menuTbody.innerHTML += `
            <tr>
              <td>
                <strong class="menu-row-title">${escPersHtml(m.nama)}${tagReview}</strong>
                <div class="menu-cost-meta">
                  <span class="cost-chip">BBB ${formatRp(bbb)}</span>
                  <span class="cost-chip">BTKL ${formatRp(m.btkl)}</span>
                  <span class="cost-chip">BOP ${formatRp(m.bop)}</span>
                  ${stokJadi > 0 ? `<span class="cost-chip">Stok Jadi ${stokJadi}</span>` : ''}
                </div>
                <div class="menu-batch-meta">Batch ${qtyProd} porsi: <strong>${formatRp(totalHppBatch)}</strong></div>
              </td>
              <td class="text-right">${formatRp(m.hpp)}</td>
              <td class="text-right">${belumDinilai ? '<span class="text-warning">Belum Diatur</span>' : formatRp(m.hargaJual)}</td>
              <td class="text-right"><span class="badge ${belumDinilai ? 'badge-warning' : 'badge-green'}">${belumDinilai ? '-' : `${margin}%`}</span></td>
              <td class="text-right" style="white-space: nowrap;">
                ${akun
                  ? `<button type="button" class="btn btn-sm ${belumDinilai || direvisi ? 'btn-success' : 'btn-outline'}" onclick="bukaHalamanHpp(document.getElementById('nav-resep')); pilihMenuUntukHpp(${m.id});">Hitung HPP</button>`
                  : `<button type="button" onclick="editMenu(${m.id})" style="background:none; border:none; color:var(--primary); cursor:pointer; font-weight:700; margin-right:6px;" title="Edit Resep Menu">✏️</button>
                     <button type="button" onclick="hapusMenu(${m.id})" style="background:none; border:none; color:var(--danger); cursor:pointer; font-weight:700;" title="Hapus Menu">✕</button>`}
              </td>
            </tr>
          `;
        }
      });
    }
  }

  updateLabelSatuanResep();
  previewHargaSatuanBahan();
  renderResepSementara();
}

function getDaftarMenuMenungguHpp() {
  return (db.menu || []).filter(m =>
    m.statusBiaya === 'belum_dinilai' ||
    (Number(m.hargaJual) || 0) <= 0 ||
    m.resepDiubahOps === true ||
    m.resepDiubahGudang === true
  );
}

function updateBadgeNotifHpp() {
  const badge = document.getElementById('badge-notif-hpp');
  if (!badge) return;
  const jumlah = getDaftarMenuMenungguHpp().length;
  badge.textContent = jumlah > 99 ? '99+' : String(jumlah);
  badge.style.display = jumlah > 0 ? 'inline-flex' : 'none';
}

function cekNotifikasiHppPending() {
  const jumlah = getDaftarMenuMenungguHpp().length;
  if (jumlah > 0) {
    showNotif(
      `Terdapat ${jumlah} menu (baru, revisi resep, atau perubahan harga bahan) yang menunggu perhitungan HPP.`,
      'warning',
      'Notifikasi Akuntansi'
    );
  }
}

function bukaHalamanHpp(btn) {
  const targetBtn = btn || document.getElementById('nav-resep');
  if (typeof switchTab === 'function') switchTab('hpp', targetBtn);
  renderKalkulasiHPP();
}

function getBiayaKonversiMenu(m) {
  if (!m) return { btkl: 0, bop: 0 };
  const punyaRincian =
    (Array.isArray(m.btklList) && m.btklList.length > 0) ||
    (Array.isArray(m.bopList) && m.bopList.length > 0) ||
    m.btklBopDiatur === true;
  const belumPernahDinilai =
    !punyaRincian &&
    m.statusBiaya === 'belum_dinilai' &&
    (Number(m.btkl) || 0) === 0 &&
    (Number(m.bop) || 0) === 0;
  return {
    btkl: belumPernahDinilai ? (Number(db.settings?.defaultBtkl ?? 2000) || 0) : Math.max(0, Number(m.btkl) || 0),
    bop: belumPernahDinilai ? (Number(db.settings?.defaultBop ?? 1500) || 0) : Math.max(0, Number(m.bop) || 0)
  };
}

function pilihMenuUntukHpp(menuId) {
  const m = db.menu.find(item => String(item.id) === String(menuId));
  if (!m) return;

  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  };
  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  const setDisplay = (id, show, mode = 'block') => {
    const el = document.getElementById(id);
    if (el) el.style.display = show ? mode : 'none';
  };

  const { btkl, bop } = getBiayaKonversiMenu(m);
  setVal('hpp-menu-id', m.id);
  setVal('hpp-menu-nama', m.nama);
  setVal('hpp-btkl', btkl);
  setVal('hpp-bop', bop);
  setVal('hpp-jumlah-produksi', m.jumlahProduksi || 1);
  setVal('hpp-harga-jual', m.hargaJual > 0 ? m.hargaJual : '');

  const chkJurnal = document.getElementById('hpp-catat-jurnal');
  if (chkJurnal) chkJurnal.checked = false;

  setText('hpp-form-title', `1. Hitung HPP: ${m.nama}`);
  setDisplay('btn-batal-edit-hpp', true, 'inline-block');
  setDisplay('hpp-empty-state', false);
  setDisplay('hpp-form-body', true);

  hitungPreviewHpp();
}

function batalEditHpp() {
  const idEl = document.getElementById('hpp-menu-id');
  if (idEl) idEl.value = '';
  const titleEl = document.getElementById('hpp-form-title');
  if (titleEl) titleEl.textContent = '1. Form Perhitungan Biaya Menu';
  const btnBatal = document.getElementById('btn-batal-edit-hpp');
  if (btnBatal) btnBatal.style.display = 'none';
  const emptyEl = document.getElementById('hpp-empty-state');
  if (emptyEl) emptyEl.style.display = 'block';
  const bodyEl = document.getElementById('hpp-form-body');
  if (bodyEl) bodyEl.style.display = 'none';
  const chkJurnal = document.getElementById('hpp-catat-jurnal');
  if (chkJurnal) chkJurnal.checked = false;
}

function hitungPreviewHpp() {
  const idVal = document.getElementById('hpp-menu-id')?.value;
  const m = db.menu.find(item => String(item.id) === String(idVal));
  if (!m) return;

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  const ulBbb = document.getElementById('hpp-list-bbb');
  let totalBBB = 0;
  if (ulBbb) {
    ulBbb.innerHTML = '';
    const resep = m.resep || [];
    resep.forEach(r => {
      const b = db.bahan.find(x => x.id === r.bahanId);
      if (b) {
        const biaya = b.hargaSatuan * r.jumlah;
        totalBBB += biaya;
        ulBbb.innerHTML += `
          <li style="display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 8px 12px; background: var(--bg-subtle); border: 1px solid var(--border); border-radius: 8px; margin-bottom: 6px;">
            <span><strong>${escPersHtml(b.nama)}</strong> (${r.jumlah} ${escPersHtml(b.satuan)})</span>
            <strong style="white-space: nowrap;">${formatRp(biaya)}</strong>
          </li>`;
      }
    });
    if (ulBbb.innerHTML === '') {
      ulBbb.innerHTML = '<li style="padding: 10px; background: var(--bg-subtle); border-radius: 8px; text-align: center; font-size: 0.8rem; color: var(--text-muted);">Belum ada rincian bahan baku untuk menu ini.</li>';
    }
  } else {
    totalBBB = hitungTotalBBBMenu(m);
  }

  const { btkl, bop } = getBiayaKonversiMenu(m);
  const btklEl = document.getElementById('hpp-btkl');
  const bopEl = document.getElementById('hpp-bop');
  if (btklEl) btklEl.value = btkl;
  if (bopEl) bopEl.value = bop;
  const qtyProd = Math.max(1, parseInt(document.getElementById('hpp-jumlah-produksi')?.value, 10) || 1);

  const totalHPP = totalBBB + btkl + bop;
  const totalHPPBatch = Math.round(totalBBB * qtyProd) + Math.round(btkl * qtyProd) + Math.round(bop * qtyProd);
  const targetFC = (db.settings?.targetFoodCost || 35) / 100;
  const saranHarga = totalHPP > 0 ? Math.ceil((totalHPP / targetFC) / 500) * 500 : 0;

  setText('hpp-preview-bbb', formatRp(totalBBB));
  setText('hpp-preview-btkl', formatRp(btkl));
  setText('hpp-preview-bop', formatRp(bop));
  setText('hpp-label-batch-porsi', qtyProd);
  setText('hpp-preview-batch', formatRp(totalHPPBatch));
  setText('hpp-preview-per-porsi', formatRp(totalHPP));
  setText('hpp-rekomendasi-harga', formatRp(saranHarga));

  const hargaJual = parseFloat(document.getElementById('hpp-harga-jual')?.value) || 0;
  const elProfit = document.getElementById('hpp-preview-profit');
  if (elProfit) {
    if (hargaJual > 0 && totalHPP > 0) {
      const laba = hargaJual - totalHPP;
      const labaBatch = laba * qtyProd;
      const margin = ((laba / hargaJual) * 100).toFixed(1);
      elProfit.textContent = qtyProd > 1
        ? `Estimasi Laba Kotor: ${formatRp(laba)}/porsi • ${formatRp(labaBatch)} (${qtyProd} porsi, Margin ${margin}%)`
        : `Estimasi Laba Kotor: ${formatRp(laba)} (Margin ${margin}%)`;
      elProfit.style.color = laba >= 0 ? 'var(--success)' : 'var(--danger)';
    } else {
      elProfit.textContent = 'Estimasi Laba Kotor: Rp\u00A00 (Margin 0%)';
      elProfit.style.color = 'var(--text-muted)';
    }
  }

  const chkJurnal = document.getElementById('hpp-catat-jurnal')?.checked;
  const btnSimpan = document.getElementById('btn-simpan-hpp');
  const infoEl = document.getElementById('hpp-jurnal-info');
  if (btnSimpan) {
    btnSimpan.textContent = chkJurnal ? 'Simpan HPP & Posting Jurnal Produksi' : 'Simpan HPP & Harga Jual';
  }
  if (infoEl) {
    infoEl.textContent = chkJurnal
      ? `Stok bahan baku akan dipotong untuk ${qtyProd} porsi, stok barang jadi bertambah ${qtyProd} porsi, dan jurnal produksi senilai ${formatRp(totalHPPBatch)} akan diposting.`
      : 'Biarkan tidak tercentang jika hanya menetapkan estimasi HPP dan harga jual menu. Centang hanya saat batch benar-benar diproduksi agar stok bahan dan jurnal akurat.';
  }
}

function pakaiHargaRekomendasiHpp() {
  const idVal = document.getElementById('hpp-menu-id')?.value;
  const m = db.menu.find(item => String(item.id) === String(idVal));
  if (!m) return;

  const { btkl, bop } = getBiayaKonversiMenu(m);
  if (btkl < 0 || bop < 0) {
    showNotif('Nilai BTKL dan BOP tidak boleh negatif.', 'warning', 'Nominal Tidak Valid');
    return;
  }

  const totalBBB = hitungTotalBBBMenu(m);
  const totalHPP = totalBBB + btkl + bop;

  if (totalHPP <= 0) {
    showNotif('Tambahkan nilai biaya atau pastikan harga bahan baku sudah terisi.', 'warning', 'HPP Masih Rp\u00A00');
    return;
  }

  const targetFC = (db.settings?.targetFoodCost || 35) / 100;
  const hargaEl = document.getElementById('hpp-harga-jual');
  if (hargaEl) hargaEl.value = Math.ceil((totalHPP / targetFC) / 500) * 500;
  hitungPreviewHpp();
}

function simpanKalkulasiHpp() {
  const idVal = document.getElementById('hpp-menu-id')?.value;
  const idx = db.menu.findIndex(item => String(item.id) === String(idVal));
  if (idx === -1) return;

  const m = db.menu[idx];

  const { btkl, bop } = getBiayaKonversiMenu(m);
  const qtyProd = Math.max(1, parseInt(document.getElementById('hpp-jumlah-produksi')?.value, 10) || 1);
  const hargaJual = parseFloat(document.getElementById('hpp-harga-jual')?.value) || 0;
  const ikutJurnal = document.getElementById('hpp-catat-jurnal')?.checked === true;

  if (isNaN(btkl) || btkl < 0 || isNaN(bop) || bop < 0) {
    showNotif('Nilai BTKL dan BOP tidak boleh negatif.', 'warning', 'Nominal Tidak Valid');
    return;
  }

  if (hargaJual <= 0) {
    showNotif('Masukkan harga jual final lebih dari Rp 0.', 'warning', 'Harga Belum Diisi');
    return;
  }

  const totalBBB = hitungTotalBBBMenu(m);
  const totalHPP = totalBBB + btkl + bop;

  let stokJadiBaru = Math.max(0, Number(m.stokJadi) || 0);
  let nilaiJadiBaru = Math.max(0, Number(m.nilaiJadi) || 0);

  if (ikutJurnal) {
    if (typeof catatJurnalProduksi !== 'function') {
      showNotif(
        'Fungsi catatJurnalProduksi belum tersedia di akuntansi.js. Hapus centang jurnal atau lengkapi modul akuntansi terlebih dahulu.',
        'warning',
        'Fungsi Jurnal Belum Siap'
      );
      return;
    }

    const totalBatchBulat = Math.round(totalBBB * qtyProd) + Math.round(btkl * qtyProd) + Math.round(bop * qtyProd);
    if (totalBatchBulat <= 0) {
      showNotif('Total biaya produksi harus lebih dari Rp 0 untuk memposting jurnal produksi.', 'warning', 'Biaya Produksi Kosong');
      return;
    }

    const kurang = [];
    (m.resep || []).forEach(r => {
      const b = db.bahan.find(x => x.id === r.bahanId);
      const butuh = r.jumlah * qtyProd;
      if (!b || b.stok < butuh) {
        kurang.push(`${b ? b.nama : 'Bahan'} (butuh ${butuh}${b ? ' ' + b.satuan : ''})`);
      }
    });
    if (kurang.length > 0) {
      showNotif(`Stok bahan tidak mencukupi untuk produksi ${qtyProd} porsi: ${kurang.join(', ')}.`, 'error', 'Stok Kurang');
      return;
    }

    (m.resep || []).forEach(r => {
      const b = db.bahan.find(x => x.id === r.bahanId);
      if (b) {
        b.stok = Math.max(0, Number((b.stok - r.jumlah * qtyProd).toFixed(4)));
      }
    });

    const hasilJurnal = catatJurnalProduksi(m.nama, qtyProd, totalBBB * qtyProd, btkl * qtyProd, bop * qtyProd);
    const nilaiMasukJadi = hasilJurnal && typeof hasilJurnal.totalHPP === 'number'
      ? hasilJurnal.totalHPP
      : totalBatchBulat;

    stokJadiBaru += qtyProd;
    nilaiJadiBaru += nilaiMasukJadi;
  }

  db.menu[idx] = {
    ...m,
    btkl,
    bop,
    jumlahProduksi: qtyProd,
    hpp: totalHPP,
    hargaJual,
    stokJadi: stokJadiBaru,
    nilaiJadi: nilaiJadiBaru,
    statusBiaya: 'final',
    resepDiubahOps: false,
    resepDiubahGudang: false
  };

  if (typeof catatAuditLog === 'function') {
    catatAuditLog(
      ikutJurnal ? 'Hitung HPP & Produksi' : 'Simpan HPP',
      'Kalkulasi HPP',
      ikutJurnal
        ? `Menyimpan HPP "${m.nama}" (${formatRp(totalHPP)}/porsi, jual ${formatRp(hargaJual)}) & posting produksi ${qtyProd} porsi`
        : `Menyimpan HPP "${m.nama}" (${formatRp(totalHPP)}/porsi, jual ${formatRp(hargaJual)})`,
      'success'
    );
  }

  batalEditHpp();
  saveDB();
  updateBadgeNotifHpp();
  showNotif(
    ikutJurnal
      ? `HPP "${m.nama}" disimpan, stok bahan dipotong ${qtyProd} porsi, stok barang jadi bertambah, dan jurnal produksi tercatat.`
      : `HPP dan harga jual "${m.nama}" berhasil disimpan. Menu kini aktif di Kasir.`,
    'success',
    'Kalkulasi Selesai'
  );
}

function renderKalkulasiHPP() {
  updateBadgeNotifHpp();

  const cardNotif = document.getElementById('card-notif-hpp');
  if (cardNotif) {
    const antrean = getDaftarMenuMenungguHpp();
    if (antrean.length === 0) {
      cardNotif.style.display = 'none';
    } else {
      cardNotif.style.display = 'block';
      const items = antrean.map(m => {
        const isBaru = m.statusBiaya === 'belum_dinilai' || (Number(m.hargaJual) || 0) <= 0;
        const label = isBaru
          ? 'Menu Baru dari Operasional'
          : (m.resepDiubahOps
              ? 'Revisi Resep — Perlu Hitung Ulang'
              : 'Harga Bahan Berubah — Review HPP');
        return `
          <div class="notif-hpp-item">
            <div>
              <strong>${escPersHtml(m.nama)}</strong>
              <span class="badge ${isBaru ? 'badge-warning' : 'badge-blue'}" style="margin-left: 8px;">${label}</span>
            </div>
            <button type="button" class="btn btn-success btn-sm" onclick="pilihMenuUntukHpp(${m.id})">Hitung Sekarang</button>
          </div>
        `;
      }).join('');

      cardNotif.innerHTML = `
        <div class="card-header-flex">
          <h3>Notifikasi Menu Menunggu Perhitungan HPP</h3>
          <span class="badge badge-warning">${antrean.length} Perlu Dihitung</span>
        </div>
        <div class="notif-hpp-list">${items}</div>
      `;
    }
  }

  const tbody = document.getElementById('tabel-hpp-menu');
  if (tbody) {
    tbody.innerHTML = '';
    if (db.menu.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 18px;">Belum ada menu dari Bagian Operasional untuk dihitung HPP-nya.</td></tr>`;
    } else {
      db.menu.forEach(m => {
        const bbb = hitungTotalBBBMenu(m);
        const qtyProd = m.jumlahProduksi || 1;
        const stokJadi = Math.max(0, Number(m.stokJadi) || 0);
        const totalHppBatch = m.hpp * qtyProd;
        const margin = m.hargaJual > 0 ? ((m.hargaJual - m.hpp) / m.hargaJual * 100).toFixed(1) : '0.0';
        const belumDinilai = m.statusBiaya === 'belum_dinilai' || (Number(m.hargaJual) || 0) <= 0;
        const direvisiOps = m.resepDiubahOps === true;
        const direvisiGudang = m.resepDiubahGudang === true;
        const direvisi = direvisiOps || direvisiGudang;
        const tag = belumDinilai
          ? '<span class="badge badge-warning" style="margin-left: 6px;">Baru</span>'
          : (direvisiOps
              ? '<span class="badge badge-blue" style="margin-left: 6px;">Direvisi</span>'
              : (direvisiGudang ? '<span class="badge badge-blue" style="margin-left: 6px;">Harga Berubah</span>' : ''));

        tbody.innerHTML += `
          <tr>
            <td>
              <strong class="menu-row-title">${escPersHtml(m.nama)}${tag}</strong>
              <div class="menu-cost-meta">
                <span class="cost-chip">BBB ${formatRp(bbb)}</span>
                <span class="cost-chip">BTKL ${formatRp(m.btkl)}</span>
                <span class="cost-chip">BOP ${formatRp(m.bop)}</span>
                ${stokJadi > 0 ? `<span class="cost-chip">Stok Jadi ${stokJadi}</span>` : ''}
              </div>
              <div class="menu-batch-meta">Batch ${qtyProd} porsi: <strong>${formatRp(totalHppBatch)}</strong></div>
            </td>
            <td class="text-right">${formatRp(m.hpp)}</td>
            <td class="text-right">${belumDinilai ? '<span class="text-warning">Belum Diatur</span>' : formatRp(m.hargaJual)}</td>
            <td class="text-right"><span class="badge ${belumDinilai ? 'badge-warning' : 'badge-green'}">${belumDinilai ? '-' : `${margin}%`}</span></td>
            <td class="text-right" style="white-space: nowrap;">
              <button type="button" class="btn btn-sm ${belumDinilai || direvisi ? 'btn-success' : 'btn-outline'}" onclick="pilihMenuUntukHpp(${m.id})">Hitung HPP</button>
            </td>
          </tr>
        `;
      });
    }
  }

  const activeId = document.getElementById('hpp-menu-id')?.value;
  const activeMenu = activeId ? db.menu.find(m => String(m.id) === String(activeId)) : null;
  if (activeMenu) {
    const { btkl, bop } = getBiayaKonversiMenu(activeMenu);
    const btklEl = document.getElementById('hpp-btkl');
    const bopEl = document.getElementById('hpp-bop');
    const qtyEl = document.getElementById('hpp-jumlah-produksi');
    if (btklEl) btklEl.value = btkl;
    if (bopEl) bopEl.value = bop;
    if (qtyEl) qtyEl.value = Math.max(1, parseInt(activeMenu.jumlahProduksi || activeMenu.porsiProduksi || 1, 10) || 1);
    hitungPreviewHpp();
  }
}