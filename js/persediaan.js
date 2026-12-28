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

  // BBB, BTKL, dan BOP dihitung sebagai total per batch, lalu dibagi qtyProd
  const totalHPPBatch = Math.round(totalBBB + btkl + bop);
  const totalHPP = totalHPPBatch / qtyProd;
  const targetFC = (db.settings?.targetFoodCost || 35) / 100;
  const saranHarga = totalHPP > 0 ? Math.ceil((totalHPP / targetFC) / 500) * 500 : 0;

  setText('hpp-preview-bbb', formatRp(totalBBB / qtyProd));
  setText('hpp-preview-btkl', formatRp(btkl / qtyProd));
  setText('hpp-preview-bop', formatRp(bop / qtyProd));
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

  const qtyProd = Math.max(1, parseInt(document.getElementById('hpp-jumlah-produksi')?.value, 10) || 1);
  const totalBBB = hitungTotalBBBMenu(m);
  const totalHPP = (totalBBB + btkl + bop) / qtyProd;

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

  // BBB, BTKL, dan BOP diperlakukan sebagai total per batch
  const totalBBBBatch = Math.round(hitungTotalBBBMenu(m));
  const totalBTKLBatch = Math.round(btkl);
  const totalBOPBatch = Math.round(bop);
  const totalHPPBatch = totalBBBBatch + totalBTKLBatch + totalBOPBatch;
  const hppPerPorsi = totalHPPBatch / qtyProd;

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

    if (totalHPPBatch <= 0) {
      showNotif('Total biaya produksi harus lebih dari Rp 0 untuk memposting jurnal produksi.', 'warning', 'Biaya Produksi Kosong');
      return;
    }

    // Cek stok bahan untuk 1 batch (tidak dikali qtyProd lagi)
    const kurang = [];
    (m.resep || []).forEach(r => {
      const b = db.bahan.find(x => x.id === r.bahanId);
      const butuh = r.jumlah;
      if (!b || b.stok < butuh) {
        kurang.push(`${b ? b.nama : 'Bahan'} (butuh ${butuh}${b ? ' ' + b.satuan : ''})`);
      }
    });
    if (kurang.length > 0) {
      showNotif(`Stok bahan tidak mencukupi untuk produksi ${qtyProd} porsi: ${kurang.join(', ')}.`, 'error', 'Stok Kurang');
      return;
    }

    // Potong stok bahan sesuai takaran resep 1 batch
    (m.resep || []).forEach(r => {
      const b = db.bahan.find(x => x.id === r.bahanId);
      if (b) {
        b.stok = Math.max(0, Number((b.stok - r.jumlah).toFixed(4)));
      }
    });

    const hasilJurnal = catatJurnalProduksi(m.nama, qtyProd, totalBBBBatch, totalBTKLBatch, totalBOPBatch);
    const nilaiMasukJadi = hasilJurnal && typeof hasilJurnal.totalHPP === 'number'
      ? hasilJurnal.totalHPP
      : totalHPPBatch;

    stokJadiBaru += qtyProd;
    nilaiJadiBaru += nilaiMasukJadi;
  }

  db.menu[idx] = {
    ...m,
    btkl: totalBTKLBatch,
    bop: totalBOPBatch,
    jumlahProduksi: qtyProd,
    hpp: hppPerPorsi,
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
        ? `Menyimpan HPP "${m.nama}" (${formatRp(hppPerPorsi)}/porsi, jual ${formatRp(hargaJual)}) & posting produksi ${qtyProd} porsi`
        : `Menyimpan HPP "${m.nama}" (${formatRp(hppPerPorsi)}/porsi, jual ${formatRp(hargaJual)})`,
      'success'
    );
  }

  batalEditHpp();
  saveDB();
  updateBadgeNotifHpp();
  showNotif(
    ikutJurnal
      ? `HPP "${m.nama}" disimpan, stok bahan dipotong untuk 1 batch, stok barang jadi bertambah ${qtyProd} porsi, dan jurnal produksi tercatat.`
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

function exportBahanCSV() {
  const notif = (pesan, tipe = 'info') => {
    // Ganti 'showToast' jika nama fungsi Floating Toast di proyek berbeda
    if (typeof showToast === 'function') {
      showToast(pesan, tipe);
    } else {
      console.log(`[${tipe}] ${pesan}`);
    }
  };

  const daftarBahan =
    typeof db !== 'undefined' && Array.isArray(db.bahan) ? db.bahan : [];

  if (daftarBahan.length === 0) {
    notif('Tidak ada data bahan baku untuk diekspor.', 'warning');
    return;
  }

  // Ubah ke ';' jika pengaturan regional Excel Indonesia menggabungkan semua kolom
  const sep = ',';
  const escapeCSV = (val) => {
    const str = String(val ?? '');
    if (
      str.includes(sep) ||
      str.includes('"') ||
      str.includes('\n') ||
      str.includes('\r')
    ) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = [
    ['No', 'Bahan Baku', 'Satuan', 'Stok', 'Harga/Unit (Rp)', 'Total Nilai (Rp)']
  ];

  let totalNilaiPersediaan = 0;

  daftarBahan.forEach((b, idx) => {
    const stok = Number(b.stok) || 0;
    const hargaSatuan = Number(b.hargaSatuan) || 0;
    const hargaCsv = Number(hargaSatuan.toFixed(2));
    const totalNilai = Math.round(stok * hargaSatuan);

    totalNilaiPersediaan += totalNilai;

    rows.push([
      idx + 1,
      b.nama || '-',
      b.satuan || '-',
      stok,
      hargaCsv,
      totalNilai
    ]);
  });

  // Baris ringkasan total nilai persediaan
  rows.push([]);
  rows.push([
    '',
    `TOTAL (${daftarBahan.length} jenis bahan)`,
    '',
    '',
    'TOTAL NILAI',
    totalNilaiPersediaan
  ]);

  const csvContent =
    '\uFEFF' + rows.map((row) => row.map(escapeCSV).join(sep)).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const now = new Date();
  const tgl = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const rawUsaha =
    (typeof db !== 'undefined' && db.namaUsaha ? db.namaUsaha : 'NusaBiz_UMKM')
      .trim()
      .replace(/\s+/g, '_')
      .replace(/[^a-zA-Z0-9_-]/g, '') || 'NusaBiz_UMKM';

  const link = document.createElement('a');
  link.href = url;
  link.download = `Persediaan_Bahan_${rawUsaha}_${tgl}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  notif(`Berhasil mengekspor ${daftarBahan.length} data bahan baku ke CSV.`, 'success');
}

window.exportBahanCSV = exportBahanCSV;

// ===== EKSPOR & IMPOR PERSEDIAAN BAHAN (CSV) =====

const imporBahanState = {
  fileName: '',
  matrix: [],
  parsed: []
};

function formatAngkaCsvIndo(num, maxDesimal = 2) {
  const val = Number(num) || 0;
  return String(Number(val.toFixed(maxDesimal))).replace('.', ',');
}

function escapeCsvCell(val, sep = ';') {
  const str = String(val ?? '');
  if (str.includes(sep) || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function getSlugUsahaCsv() {
  const nama = (typeof db !== 'undefined' && db.settings?.namaUsaha)
    ? db.settings.namaUsaha
    : 'Warung_Nusa_Iruss';
  return nama.trim().replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_-]/g, '') || 'NusaBiz_UMKM';
}

function unduhFileCsv(namaFile, rows, sep = ';') {
  const csvContent = '\uFEFF' + rows.map(r => r.map(c => escapeCsvCell(c, sep)).join(sep)).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = namaFile;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function exportBahanCSV() {
  if (isPeranOperasional()) {
    showNotif('Bagian Operasional tidak memiliki akses ekspor kartu stok gudang.', 'warning', 'Akses Dibatasi');
    return;
  }

  const daftarBahan = Array.isArray(db.bahan) ? db.bahan : [];
  if (daftarBahan.length === 0) {
    showNotif('Belum ada data bahan baku untuk diekspor.', 'warning', 'Data Kosong');
    return;
  }

  const gudang = isPeranGudang();
  const rows = [];
  let totalNilai = 0;

  if (gudang) {
    rows.push(['No', 'Bahan Baku', 'Satuan', 'Stok']);
    daftarBahan.forEach((b, idx) => {
      rows.push([
        idx + 1,
        b.nama || '-',
        b.satuan || '-',
        formatAngkaCsvIndo(b.stok, 3)
      ]);
    });
  } else {
    rows.push(['No', 'Bahan Baku', 'Satuan', 'Stok', 'Harga/Unit (Rp)', 'Total Nilai (Rp)']);
    daftarBahan.forEach((b, idx) => {
      const stok = Number(b.stok) || 0;
      const harga = Number(b.hargaSatuan) || 0;
      const nilai = Math.round(stok * harga);
      totalNilai += nilai;
      rows.push([
        idx + 1,
        b.nama || '-',
        b.satuan || '-',
        formatAngkaCsvIndo(stok, 3),
        formatAngkaCsvIndo(harga, 2),
        nilai
      ]);
    });
    rows.push([]);
    rows.push(['', `TOTAL (${daftarBahan.length} jenis bahan)`, '', '', 'TOTAL NILAI', totalNilai]);
  }

  const tgl = new Date().toISOString().slice(0, 10);
  unduhFileCsv(`Persediaan_Bahan_${getSlugUsahaCsv()}_${tgl}.csv`, rows, ';');

  if (typeof catatAuditLog === 'function') {
    catatAuditLog('Ekspor Bahan', 'Persediaan', `Mengekspor ${daftarBahan.length} bahan baku ke CSV`, 'info');
  }
  showNotif(`Berhasil mengekspor ${daftarBahan.length} data bahan baku (.CSV).`, 'success', 'Ekspor Berhasil');
}

function downloadTemplateBahanCSV() {
  const gudang = isPeranGudang();
  const rows = gudang
    ? [
        ['Bahan Baku', 'Satuan', 'Stok'],
        ['Beras Premium', 'gram', 5000],
        ['Minyak Goreng', 'ml', 2000],
        ['Telur Ayam', 'pcs', 30]
      ]
    : [
        ['Bahan Baku', 'Satuan', 'Stok', 'Harga/Unit (Rp)'],
        ['Beras Premium', 'gram', 5000, 15],
        ['Minyak Goreng', 'ml', 2000, 18],
        ['Telur Ayam', 'pcs', 30, 2000]
      ];
  unduhFileCsv(gudang ? 'Template_LPB_Bahan.csv' : 'Template_Impor_Bahan.csv', rows, ';');
  showNotif('Template CSV siap diisi di Excel lalu diimpor kembali.', 'info', 'Template Diunduh');
}

function detectCsvDelimiter(text) {
  const firstLine = (text.replace(/^\uFEFF/, '').split(/\r?\n|\r/)[0] || '');
  const counts = { ';': 0, ',': 0, '\t': 0 };
  let inQuotes = false;
  for (let i = 0; i < firstLine.length; i++) {
    const ch = firstLine[i];
    if (ch === '"') {
      if (inQuotes && firstLine[i + 1] === '"') i++;
      else inQuotes = !inQuotes;
    } else if (!inQuotes && Object.prototype.hasOwnProperty.call(counts, ch)) {
      counts[ch]++;
    }
  }
  if (counts[';'] > 0 && counts[';'] >= counts[','] && counts[';'] >= counts['\t']) return ';';
  if (counts[','] > counts[';'] && counts[','] >= counts['\t']) return ',';
  if (counts['\t'] > 0) return '\t';
  return ';';
}

function parseCsvMatrix(text, delim) {
  const src = String(text || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    const next = src[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && next === '\n') i++;
      row.push(cell.trim());
      if (row.some(v => v !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some(v => v !== '')) rows.push(row);
  return rows;
}

function parseAngkaBahanCSV(raw) {
  if (raw === null || raw === undefined) return NaN;
  let s = String(raw).replace(/\u00A0/g, ' ').replace(/rp/gi, '').replace(/\s+/g, '').trim();
  if (!s || s === '-') return NaN;

  const hasComma = s.includes(',');
  const hasDot = s.includes('.');

  if (hasComma && hasDot) {
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (hasComma) {
    if (/^-?\d{1,3}(,\d{3})+$/.test(s)) s = s.replace(/,/g, '');
    else s = s.replace(',', '.');
  } else if (hasDot) {
    if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  }

  const num = Number(s);
  return Number.isFinite(num) ? num : NaN;
}

function normHeaderBahanCSV(h) {
  return String(h || '')
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function cariIndeksKolomCSV(headers, aliases) {
  return headers.findIndex(h => aliases.includes(h));
}

function bukaModalImporBahan() {
  if (isPeranOperasional() || isPeranAkuntansi()) {
    showNotif('Impor bahan baku hanya tersedia untuk Pemilik Usaha dan Bagian Persediaan.', 'warning', 'Akses Dibatasi');
    return;
  }

  const modal = document.getElementById('modal-impor-bahan');
  if (!modal) return;

  const gudang = isPeranGudang();
  imporBahanState.fileName = '';
  imporBahanState.matrix = [];
  imporBahanState.parsed = [];

  const fileInput = document.getElementById('input-file-impor-bahan');
  if (fileInput) fileInput.value = '';

  const labelEl = document.getElementById('impor-bahan-file-label');
  if (labelEl) labelEl.textContent = 'Klik atau seret file .csv ke sini';

  const titleEl = document.getElementById('modal-impor-bahan-title');
  const subEl = document.getElementById('modal-impor-bahan-subtitle');
  const modeWrap = document.getElementById('impor-bahan-mode-wrap');
  const kasInfo = document.getElementById('impor-bahan-kas-info');

  if (titleEl) titleEl.textContent = gudang ? 'Impor LPB Barang Masuk (CSV)' : 'Impor Bahan Baku (CSV)';
  if (subEl) {
    subEl.innerHTML = gudang
      ? 'Setiap baris valid akan diajukan sebagai bukti barang masuk (<strong>LPB</strong>) ke Bagian Akuntansi untuk penilaian harga dan penjurnalan.'
      : 'Mendukung file CSV berpemisah titik koma (<code>;</code>), koma (<code>,</code>), atau tab. File hasil tombol Ekspor bisa diedit di Excel lalu diimpor ulang.';
  }
  if (modeWrap) modeWrap.style.display = gudang ? 'none' : 'block';
  if (kasInfo) kasInfo.textContent = gudang ? '' : `Saldo Kas saat ini: ${formatRp(db.kas)}`;

  setImporAlert('');
  document.getElementById('impor-bahan-summary').style.display = 'none';
  document.getElementById('impor-bahan-preview-wrap').style.display = 'none';
  const btnProses = document.getElementById('btn-proses-impor-bahan');
  if (btnProses) {
    btnProses.disabled = true;
    btnProses.textContent = gudang ? 'Ajukan LPB' : 'Proses Impor';
  }

  modal.style.display = 'flex';
}

function tutupModalImporBahan() {
  const modal = document.getElementById('modal-impor-bahan');
  if (modal) modal.style.display = 'none';
}

function setImporAlert(pesan, tipe = 'danger') {
  const el = document.getElementById('impor-bahan-alert');
  if (!el) return;
  if (!pesan) {
    el.style.display = 'none';
    el.textContent = '';
    el.className = 'impor-alert';
    return;
  }
  el.className = `impor-alert is-${tipe}`;
  el.textContent = pesan;
  el.style.display = 'block';
}

function handleDropImporBahan(e) {
  e.preventDefault();
  e.currentTarget.classList.remove('is-dragover');
  const file = e.dataTransfer?.files?.[0];
  if (file) handleFileImporBahan(file);
}

function handleFileImporBahan(file) {
  if (!file) return;
  if (!/\.csv$/i.test(file.name) && file.type && !file.type.includes('csv') && !file.type.includes('text')) {
    setImporAlert('Format file harus berupa .csv (bisa disimpan dari Excel sebagai CSV UTF-8).', 'danger');
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const text = String(reader.result || '');
    const delim = detectCsvDelimiter(text);
    const matrix = parseCsvMatrix(text, delim);

    imporBahanState.fileName = file.name;
    imporBahanState.matrix = matrix;

    const labelEl = document.getElementById('impor-bahan-file-label');
    if (labelEl) labelEl.textContent = `${file.name} (${Math.max(0, matrix.length - 1)} baris dibaca)`;

    renderPratinjauImporBahan();
  };
  reader.onerror = () => {
    setImporAlert('Gagal membaca file CSV. Pastikan file tidak sedang terkunci.', 'danger');
  };
  reader.readAsText(file, 'UTF-8');
}

function renderPratinjauImporBahan() {
  const summaryEl = document.getElementById('impor-bahan-summary');
  const previewWrap = document.getElementById('impor-bahan-preview-wrap');
  const theadEl = document.getElementById('impor-bahan-preview-thead');
  const tbodyEl = document.getElementById('impor-bahan-preview-tbody');
  const btnProses = document.getElementById('btn-proses-impor-bahan');
  const kasInfo = document.getElementById('impor-bahan-kas-info');

  const gudang = isPeranGudang();
  const mode = gudang ? 'lpb' : (document.getElementById('impor-bahan-mode')?.value || 'penyesuaian');
  if (kasInfo) kasInfo.textContent = gudang ? '' : `Saldo Kas saat ini: ${formatRp(db.kas)}`;

  setImporAlert('');
  imporBahanState.parsed = [];

  if (!imporBahanState.matrix || imporBahanState.matrix.length < 2) {
    if (summaryEl) summaryEl.style.display = 'none';
    if (previewWrap) previewWrap.style.display = 'none';
    if (btnProses) btnProses.disabled = true;
    if (imporBahanState.fileName) {
      setImporAlert('File CSV kosong atau tidak memiliki baris data di bawah header.', 'warning');
    }
    return;
  }

  const headers = imporBahanState.matrix[0].map(normHeaderBahanCSV);
  const idxNama = cariIndeksKolomCSV(headers, ['namabahanbaku', 'namabahan', 'bahanbaku', 'bahan', 'nama', 'item']);
  const idxSatuan = cariIndeksKolomCSV(headers, ['satuanpemakaian', 'satuan', 'unit']);
  const idxStok = cariIndeksKolomCSV(headers, ['stokfisik', 'jumlahmasuk', 'stok', 'qty', 'jumlah']);
  const idxHarga = cariIndeksKolomCSV(headers, ['hargasatuan', 'hargaunit', 'hargaperunit', 'hargapokok', 'hargapokokperunit', 'hargabeli', 'harga']);
  const idxTotal = cariIndeksKolomCSV(headers, ['totalnilai', 'totalharga', 'total', 'nilai', 'subtotal']);

  if (idxNama < 0 || idxStok < 0) {
    if (summaryEl) summaryEl.style.display = 'none';
    if (previewWrap) previewWrap.style.display = 'none';
    if (btnProses) btnProses.disabled = true;
    setImporAlert('Kolom wajib tidak ditemukan. Minimal harus ada header "Bahan Baku" (atau "Nama") dan "Stok".', 'danger');
    return;
  }

  const existingMap = new Map((db.bahan || []).map(b => [b.nama.toLowerCase(), b]));
  const satuanMap = new Map((db.satuanList || []).map(s => [s.kode.toLowerCase(), s.kode]));
  const batchSatuanMap = new Map();

  let jmlValid = 0;
  let jmlBaru = 0;
  let jmlUpdate = 0;
  let jmlError = 0;
  let totalNilaiImpor = 0;
  const satuanBaruSet = new Set();

  const parsed = [];

  for (let i = 1; i < imporBahanState.matrix.length; i++) {
    const row = imporBahanState.matrix[i];
    const nama = String(row[idxNama] ?? '').trim();
    const namaLow = nama.toLowerCase();

    // Lewati baris kosong atau baris ringkasan TOTAL dari hasil ekspor
    if (!nama || nama === '-' || namaLow === 'total' || namaLow.startsWith('total (') || namaLow === 'grand total') {
      continue;
    }

    const existing = existingMap.get(namaLow) || null;
    const rawSatuan = idxSatuan >= 0 ? String(row[idxSatuan] ?? '').trim() : '';
    const satuanLower = rawSatuan.toLowerCase();
    const satuan = rawSatuan
      ? (satuanMap.get(satuanLower) || satuanLower)
      : (existing ? existing.satuan : 'gram');

    const stok = parseAngkaBahanCSV(row[idxStok]);
    let hargaSatuan = idxHarga >= 0 ? parseAngkaBahanCSV(row[idxHarga]) : NaN;
    const totalKolom = idxTotal >= 0 ? parseAngkaBahanCSV(row[idxTotal]) : NaN;

    if (!Number.isFinite(hargaSatuan) && Number.isFinite(totalKolom) && stok > 0) {
      hargaSatuan = totalKolom / stok;
    }
    if (!Number.isFinite(hargaSatuan) && existing && !gudang) {
      hargaSatuan = Number(existing.hargaSatuan) || 0;
    }

    let valid = true;
    let pesan = '';

    if (mode === 'timpa') {
      if (!Number.isFinite(stok) || stok < 0) { valid = false; pesan = 'Stok harus >= 0'; }
    } else {
      if (!Number.isFinite(stok) || stok <= 0) { valid = false; pesan = 'Stok harus > 0'; }
    }

    if (valid && existing && existing.satuan.toLowerCase() !== satuan.toLowerCase()) {
      valid = false;
      pesan = `Satuan beda (aktif: ${existing.satuan})`;
    }
    if (valid && batchSatuanMap.has(namaLow) && batchSatuanMap.get(namaLow) !== satuan.toLowerCase()) {
      valid = false;
      pesan = `Satuan ganda dalam file (${batchSatuanMap.get(namaLow)})`;
    }

    if (valid && !gudang) {
      if (!Number.isFinite(hargaSatuan) || hargaSatuan < 0) {
        valid = false;
        pesan = 'Harga/Unit belum valid';
      } else if (mode === 'pembelian' && Math.round(stok * hargaSatuan) <= 0) {
        valid = false;
        pesan = 'Total pembelian harus > Rp 0';
      }
    }

    if (valid) {
      batchSatuanMap.set(namaLow, satuan.toLowerCase());
      if (!satuanMap.has(satuan.toLowerCase()) && !gudang) {
        satuanBaruSet.add(satuan.toLowerCase());
      }
      jmlValid++;
      if (existing) jmlUpdate++;
      else jmlBaru++;
      if (!gudang) totalNilaiImpor += Math.round(stok * hargaSatuan);
    } else {
      jmlError++;
    }

    parsed.push({
      baris: i + 1,
      nama,
      satuan,
      stok: Number.isFinite(stok) ? stok : 0,
      hargaSatuan: gudang ? 0 : (Number.isFinite(hargaSatuan) ? hargaSatuan : 0),
      total: gudang ? 0 : (valid ? Math.round(stok * hargaSatuan) : 0),
      isUpdate: Boolean(existing),
      valid,
      pesan: valid
        ? (gudang ? 'Ajukan LPB' : (existing ? (mode === 'timpa' ? 'Timpa' : 'Update MA') : 'Baru'))
        : pesan
    });
  }

  imporBahanState.parsed = parsed;

  if (summaryEl) {
    summaryEl.style.display = 'flex';
    const badges = [
      `<span class="badge badge-green">${jmlValid} Valid</span>`,
      `<span class="badge badge-blue">${jmlBaru} Baru / ${jmlUpdate} Update</span>`
    ];
    if (jmlError > 0) badges.push(`<span class="badge badge-danger">${jmlError} Dilewati</span>`);
    if (!gudang) badges.push(`<span class="badge badge-warning">Total: ${formatRp(totalNilaiImpor)}</span>`);
    if (satuanBaruSet.size > 0) badges.push(`<span class="badge badge-blue">+Satuan baru: ${escPersHtml([...satuanBaruSet].join(', '))}</span>`);
    summaryEl.innerHTML = badges.join('');
  }

  if (theadEl && tbodyEl && previewWrap) {
    theadEl.innerHTML = gudang
      ? `<tr>
          <th>#</th>
          <th>Bahan Baku</th>
          <th class="text-right">Jumlah</th>
          <th>Satuan</th>
          <th>Status</th>
        </tr>`
      : `<tr>
          <th>#</th>
          <th>Bahan Baku</th>
          <th class="text-right">Stok</th>
          <th>Satuan</th>
          <th class="text-right">Harga/Unit</th>
          <th class="text-right">Total Nilai</th>
          <th>Status</th>
        </tr>`;

    tbodyEl.innerHTML = parsed.map(r => {
      const badgeCls = !r.valid ? 'badge-danger' : (r.isUpdate ? 'badge-blue' : 'badge-green');
      return gudang
        ? `<tr class="${r.valid ? '' : 'impor-row-error'}">
            <td>${r.baris}</td>
            <td><strong>${escPersHtml(r.nama)}</strong></td>
            <td class="text-right">${r.stok.toLocaleString('id-ID')}</td>
            <td>${escPersHtml(r.satuan)}</td>
            <td><span class="badge ${badgeCls}">${escPersHtml(r.pesan)}</span></td>
          </tr>`
        : `<tr class="${r.valid ? '' : 'impor-row-error'}">
            <td>${r.baris}</td>
            <td><strong>${escPersHtml(r.nama)}</strong></td>
            <td class="text-right">${r.stok.toLocaleString('id-ID')}</td>
            <td>${escPersHtml(r.satuan)}</td>
            <td class="text-right">${formatRp(r.hargaSatuan)}</td>
            <td class="text-right">${formatRp(r.total)}</td>
            <td><span class="badge ${badgeCls}">${escPersHtml(r.pesan)}</span></td>
          </tr>`;
    }).join('');
    previewWrap.style.display = parsed.length > 0 ? 'block' : 'none';
  }

  const kasKurang = mode === 'pembelian' && totalNilaiImpor > (Number(db.kas) || 0);
  if (kasKurang) {
    setImporAlert(`Saldo Kas (${formatRp(db.kas)}) tidak cukup untuk pembelian tunai sebesar ${formatRp(totalNilaiImpor)}.`, 'danger');
  } else if (jmlError > 0 && jmlValid > 0) {
    setImporAlert(`${jmlError} baris tidak valid akan dilewati. Periksa baris berwarna merah sebelum melanjutkan.`, 'warning');
  }

  if (btnProses) {
    btnProses.disabled = jmlValid === 0 || kasKurang;
    btnProses.textContent = gudang
      ? `Ajukan ${jmlValid} LPB`
      : `Proses Impor (${jmlValid} Baris)`;
  }
}

function konfirmasiImporBahan() {
  if (isPeranOperasional() || isPeranAkuntansi()) {
    showNotif('Anda tidak memiliki izin untuk mengimpor stok bahan.', 'warning', 'Akses Dibatasi');
    return;
  }

  const validRows = imporBahanState.parsed.filter(r => r.valid);
  if (validRows.length === 0) {
    showNotif('Tidak ada baris bahan baku valid untuk diproses.', 'warning', 'Data Kosong');
    return;
  }

  const gudang = isPeranGudang();
  const baseId = Date.now();

  if (gudang) {
    if (!Array.isArray(db.mutasiBahan)) db.mutasiBahan = [];
    validRows.forEach((r, idx) => {
      const existing = db.bahan.find(b => b.nama.toLowerCase() === r.nama.toLowerCase());
      const noBukti = `LPB-${String(db.mutasiBahan.length + 1).padStart(3, '0')}`;
      db.mutasiBahan.unshift({
        id: baseId + idx,
        noBukti,
        jenis: 'masuk',
        status: 'menunggu',
        waktu: new Date().toLocaleString('id-ID'),
        nama: existing ? existing.nama : r.nama,
        satuan: existing ? existing.satuan : r.satuan,
        qty: r.stok,
        catatan: `Impor CSV: ${imporBahanState.fileName}`,
        bahanId: existing ? existing.id : null
      });
    });

    if (typeof catatAuditLog === 'function') {
      catatAuditLog('Impor LPB CSV', 'Persediaan', `Mengajukan ${validRows.length} item LPB dari "${imporBahanState.fileName}"`, 'info');
    }

    tutupModalImporBahan();
    saveDB();
    showNotif(`${validRows.length} baris LPB fisik berhasil diajukan ke Bagian Akuntansi.`, 'success', 'Pengajuan Terkirim');
    return;
  }

  const mode = document.getElementById('impor-bahan-mode')?.value || 'penyesuaian';
  const totalNilaiBeli = validRows.reduce((s, r) => s + Math.round(r.stok * r.hargaSatuan), 0);

  if (mode === 'pembelian' && (Number(db.kas) || 0) < totalNilaiBeli) {
    showNotif('Saldo Kas tidak mencukupi untuk total pembelian CSV ini.', 'error', 'Saldo Kas Kurang');
    return;
  }

  if (!Array.isArray(db.satuanList)) db.satuanList = [];
  let jmlBaru = 0;
  let jmlUpdate = 0;

  validRows.forEach((r, idx) => {
    const satuanAda = db.satuanList.find(s => s.kode.toLowerCase() === r.satuan.toLowerCase());
    const satuanFinal = satuanAda ? satuanAda.kode : r.satuan.toLowerCase();
    if (!satuanAda) {
      db.satuanList.push({ kode: satuanFinal, label: satuanFinal });
    }

    const existing = db.bahan.find(b => b.nama.toLowerCase() === r.nama.toLowerCase());
    const hargaLama = existing ? (Number(existing.hargaSatuan) || 0) : 0;

    if (mode === 'pembelian') {
      const nilaiBeli = Math.round(r.stok * r.hargaSatuan);
      db.kas -= nilaiBeli;
      if (existing) {
        const nilaiLama = existing.stok * hargaLama;
        existing.stok += r.stok;
        existing.hargaSatuan = (nilaiLama + nilaiBeli) / existing.stok;
        if (Math.abs(existing.hargaSatuan - hargaLama) > 0.01) tandaiMenuTerdampakHargaBahan(existing.id);
        jmlUpdate++;
      } else {
        db.bahan.push({ id: baseId + idx, nama: r.nama, satuan: satuanFinal, stok: r.stok, hargaSatuan: r.hargaSatuan });
        jmlBaru++;
      }
      if (typeof catatJurnalPembelian === 'function') {
        catatJurnalPembelian(existing ? existing.nama : r.nama, r.stok, satuanFinal, nilaiBeli);
      }
    } else if (mode === 'timpa') {
      const nilaiLama = existing ? existing.stok * hargaLama : 0;
      const nilaiBaru = r.stok * r.hargaSatuan;
      const selisih = Math.round(nilaiBaru - nilaiLama);
      if (existing) {
        existing.stok = r.stok;
        existing.hargaSatuan = r.hargaSatuan;
        if (Math.abs(existing.hargaSatuan - hargaLama) > 0.01) tandaiMenuTerdampakHargaBahan(existing.id);
        jmlUpdate++;
      } else {
        db.bahan.push({ id: baseId + idx, nama: r.nama, satuan: satuanFinal, stok: r.stok, hargaSatuan: r.hargaSatuan });
        jmlBaru++;
      }
      if (Math.abs(selisih) > 0 && typeof catatJurnalPenyesuaianPersediaan === 'function') {
        catatJurnalPenyesuaianPersediaan(existing ? existing.nama : r.nama, selisih, 'Impor Koreksi CSV');
      }
    } else {
      const nilaiTambah = Math.round(r.stok * r.hargaSatuan);
      if (existing) {
        const nilaiLama = existing.stok * hargaLama;
        existing.stok += r.stok;
        existing.hargaSatuan = (nilaiLama + nilaiTambah) / existing.stok;
        if (Math.abs(existing.hargaSatuan - hargaLama) > 0.01) tandaiMenuTerdampakHargaBahan(existing.id);
        jmlUpdate++;
      } else {
        db.bahan.push({ id: baseId + idx, nama: r.nama, satuan: satuanFinal, stok: r.stok, hargaSatuan: r.hargaSatuan });
        jmlBaru++;
      }
      if (nilaiTambah > 0 && typeof catatJurnalPenyesuaianPersediaan === 'function') {
        catatJurnalPenyesuaianPersediaan(existing ? existing.nama : r.nama, nilaiTambah, 'Impor Saldo Awal CSV');
      }
    }
  });

  hitungUlangSemuaHPP();

  if (typeof catatAuditLog === 'function') {
    const labelMode = mode === 'pembelian' ? 'Pembelian Tunai' : (mode === 'timpa' ? 'Koreksi/Opname' : 'Saldo Awal');
    catatAuditLog(
      'Impor Bahan CSV',
      'Persediaan',
      `Mode ${labelMode}: ${jmlBaru} baru, ${jmlUpdate} update dari "${imporBahanState.fileName}"`,
      'success'
    );
  }

  tutupModalImporBahan();
  saveDB();
  showNotif(
    `${jmlBaru} bahan baru dan ${jmlUpdate} pembaruan berhasil diimpor. HPP, jurnal, dan sinkronisasi data diperbarui otomatis.`,
    'success',
    'Impor Berhasil'
  );
}