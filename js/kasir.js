let cart = [];

function escKasirHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function menuSiapJual(menu) {
  return Boolean(menu && menu.statusBiaya !== 'belum_dinilai' && (Number(menu.hargaJual) || 0) > 0);
}

function hitungEstimasiHppItem(menu, qty) {
  const jumlah = Math.max(0, Number(qty) || 0);
  if (!menu || jumlah <= 0) return 0;

  const stokJadiTersedia = Math.max(0, Number(menu.stokJadi) || 0);
  const nilaiJadiTersedia = Math.max(0, Number(menu.nilaiJadi) || 0);
  const qtyDariJadi = Math.min(jumlah, stokJadiTersedia);
  const qtyDariResep = jumlah - qtyDariJadi;

  let biayaJadi = 0;
  if (qtyDariJadi > 0) {
    const unitJadi = stokJadiTersedia > 0 && nilaiJadiTersedia > 0
      ? nilaiJadiTersedia / stokJadiTersedia
      : (Number(menu.hpp) || 0);
    biayaJadi = qtyDariJadi === stokJadiTersedia && nilaiJadiTersedia > 0
      ? nilaiJadiTersedia
      : Math.round(unitJadi * qtyDariJadi);
  }

  let biayaResep = 0;
  if (qtyDariResep > 0) {
    const hppResep = typeof hitungTotalBBBMenu === 'function'
      ? hitungTotalBBBMenu(menu) + (Number(menu.btkl) || 0) + (Number(menu.bop) || 0)
      : (Number(menu.hpp) || 0);
    biayaResep = hppResep * qtyDariResep;
  }

  return Math.round(biayaJadi + biayaResep);
}

function sinkronkanKeranjangKasir() {
  const daftarMenu = Array.isArray(db.menu) ? db.menu : [];
  cart = cart
    .map(item => {
      const menuTerbaru = daftarMenu.find(m => m.id === item.menu?.id);
      return menuTerbaru && menuSiapJual(menuTerbaru)
        ? { menu: menuTerbaru, qty: item.qty }
        : null;
    })
    .filter(Boolean);
}

function hitungKebutuhanBahanKeranjang(tambahanMenu = null) {
  const kebutuhan = {};

  cart.forEach(item => {
    const stokJadi = Math.max(0, Number(item.menu.stokJadi) || 0);
    const qtyDariResep = Math.max(0, item.qty - stokJadi);
    if (qtyDariResep <= 0) return;

    (item.menu.resep || []).forEach(r => {
      const takaran = Number(r.jumlah) || 0;
      if (takaran > 0) {
        kebutuhan[r.bahanId] = (kebutuhan[r.bahanId] || 0) + takaran * qtyDariResep;
      }
    });
  });

  if (tambahanMenu) {
    const existing = cart.find(c => c.menu.id === tambahanMenu.id);
    const qtyTotal = (existing ? existing.qty : 0) + 1;
    const stokJadi = Math.max(0, Number(tambahanMenu.stokJadi) || 0);

    // Hanya tambahkan kebutuhan bahan kalau porsi baru melewati stok barang jadi yang sudah diproduksi
    if (qtyTotal > stokJadi) {
      (tambahanMenu.resep || []).forEach(r => {
        const takaran = Number(r.jumlah) || 0;
        if (takaran > 0) {
          kebutuhan[r.bahanId] = (kebutuhan[r.bahanId] || 0) + takaran;
        }
      });
    }
  }

  return kebutuhan;
}

function cekStokCukupUntukMenu(menu) {
  if (!menuSiapJual(menu)) {
    return { cukup: false, belumDinilai: true, bahanKurang: null };
  }

  const daftarBahan = Array.isArray(db.bahan) ? db.bahan : [];
  const kebutuhan = hitungKebutuhanBahanKeranjang(menu);
  for (const [bahanIdStr, totalDibutuhkan] of Object.entries(kebutuhan)) {
    const bahan = daftarBahan.find(b => b.id === Number(bahanIdStr));
    if (!bahan || (Number(bahan.stok) || 0) + 0.0001 < totalDibutuhkan) {
      return { cukup: false, belumDinilai: false, bahanKurang: bahan || null };
    }
  }
  return { cukup: true, belumDinilai: false, bahanKurang: null };
}

function renderKasirMenu() {
  sinkronkanKeranjangKasir();
  const container = document.getElementById('pos-menu-list');
  if (!container) return;

  const daftarMenu = Array.isArray(db.menu) ? db.menu : [];
  container.innerHTML = '';

  if (daftarMenu.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; color: var(--text-muted); padding: 28px 16px; border: 1px dashed var(--border); border-radius: 12px;">
        Belum ada menu terdaftar. Tambahkan menu dari divisi Operasional dan tetapkan HPP di Bagian Akuntansi.
      </div>
    `;
    renderCart();
    return;
  }

  daftarMenu.forEach(m => {
    const siapJual = menuSiapJual(m);
    const statusStok = cekStokCukupUntukMenu(m);
    const stokCukup = siapJual && statusStok.cukup;
    const stokJadi = Math.max(0, Number(m.stokJadi) || 0);
    const hppTampil = stokJadi > 0 && (Number(m.nilaiJadi) || 0) > 0
      ? Math.round((Number(m.nilaiJadi) || 0) / stokJadi)
      : (Number(m.hpp) || 0);

    const onClickAttr = !siapJual
      ? `showNotif('Harga jual & HPP menu ini belum ditetapkan Bagian Akuntansi.', 'warning', 'Menunggu HPP')`
      : (stokCukup
          ? `tambahKeKeranjang(${m.id})`
          : `showNotif('Sisa stok bahan baku tidak mencukupi untuk menambah porsi menu ini.', 'warning', 'Stok Terbatas')`);

    const statusLabel = !siapJual
      ? '<span class="text-warning">Menunggu HPP</span>'
      : (stokCukup
          ? `<span class="text-success">${stokJadi > 0 ? `Ready (${stokJadi})` : 'Tersedia'}</span>`
          : '<span class="text-danger">Stok Habis</span>');

    container.innerHTML += `
      <div class="menu-item" onclick="${onClickAttr}" style="${stokCukup ? '' : 'opacity:0.55;'}">
        <h4>${escKasirHtml(m.nama)}</h4>
        <div class="price">${siapJual ? formatRp(m.hargaJual) : 'Belum Diatur'}</div>
        <div class="hpp-tag">HPP: ${formatRp(hppTampil)} • ${statusLabel}</div>
      </div>
    `;
  });

  renderCart();
}

function tambahKeKeranjang(menuId) {
  sinkronkanKeranjangKasir();
  const daftarMenu = Array.isArray(db.menu) ? db.menu : [];
  const menu = daftarMenu.find(m => m.id === menuId);
  if (!menu) return;

  if (!menuSiapJual(menu)) {
    showNotif('Menu ini belum memiliki HPP dan harga jual final dari Bagian Akuntansi.', 'warning', 'Belum Siap Jual');
    return;
  }

  const statusStok = cekStokCukupUntukMenu(menu);
  if (!statusStok.cukup) {
    const namaBahan = statusStok.bahanKurang ? statusStok.bahanKurang.nama : 'bahan baku';
    showNotif(`Stok ${namaBahan} tidak mencukupi jika digabung dengan pesanan lain di keranjang.`, 'warning', 'Batas Stok Tercapai');
    return;
  }

  const existing = cart.find(c => c.menu.id === menuId);
  if (existing) existing.qty++;
  else cart.push({ menu, qty: 1 });

  renderKasirMenu();
}

function hapusDariKeranjang(idx) {
  cart.splice(idx, 1);
  renderKasirMenu();
}

function renderCart() {
  const tbody = document.getElementById('pos-cart-body');
  if (!tbody) return;
  tbody.innerHTML = '';

  let total = 0;
  let totalHpp = 0;

  if (cart.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4" style="text-align: center; color: var(--text-muted); padding: 18px 8px;">
          Keranjang masih kosong. Klik menu di sebelah kiri untuk menambahkan pesanan.
        </td>
      </tr>
    `;
  } else {
    cart.forEach((item, idx) => {
      const sub = (Number(item.menu.hargaJual) || 0) * item.qty;
      total += sub;
      totalHpp += hitungEstimasiHppItem(item.menu, item.qty);
      tbody.innerHTML += `
        <tr>
          <td><strong>${escKasirHtml(item.menu.nama)}</strong></td>
          <td class="text-right">${item.qty}x</td>
          <td class="text-right">${formatRp(sub)}</td>
          <td class="text-right"><button type="button" onclick="hapusDariKeranjang(${idx})" style="background:none;border:none;color:var(--danger);cursor:pointer;font-weight:700;" title="Hapus Item">✕</button></td>
        </tr>
      `;
    });
  }

  const elTotal = document.getElementById('pos-total');
  const elHpp = document.getElementById('pos-total-hpp');
  if (elTotal) elTotal.textContent = formatRp(total);
  if (elHpp) elHpp.textContent = formatRp(totalHpp);
  hitungKembalian();
}

function hitungKembalian() {
  const total = cart.reduce((sum, item) => sum + (Number(item.menu.hargaJual) || 0) * item.qty, 0);
  const raw = String(document.getElementById('pos-bayar')?.value ?? '').trim();
  const bayar = raw === '' ? 0 : Number(raw);
  const elKembali = document.getElementById('pos-kembalian');
  if (!elKembali) return;

  if (Number.isFinite(bayar) && bayar >= total && total > 0) {
    elKembali.textContent = formatRp(bayar - total);
    elKembali.className = 'text-success';
  } else {
    elKembali.textContent = 'Rp\u00A00';
    elKembali.className = 'text-primary';
  }
}

function prosesBayar() {
  sinkronkanKeranjangKasir();
  if (cart.length === 0) {
    showNotif('Keranjang pesanan masih kosong.', 'warning', 'Pesanan Kosong');
    return;
  }

  const daftarBahan = Array.isArray(db.bahan) ? db.bahan : [];
  const kebutuhanFinal = hitungKebutuhanBahanKeranjang();
  for (const [bahanIdStr, totalDibutuhkan] of Object.entries(kebutuhanFinal)) {
    const b = daftarBahan.find(x => x.id === Number(bahanIdStr));
    if (!b || (Number(b.stok) || 0) + 0.0001 < totalDibutuhkan) {
      showNotif(`Stok ${b ? b.nama : 'bahan baku'} tidak mencukupi untuk menyelesaikan transaksi ini.`, 'error', 'Stok Kurang');
      return;
    }
  }

  const totalPenjualan = Math.round(
    cart.reduce((sum, i) => sum + (Number(i.menu.hargaJual) || 0) * i.qty, 0)
  );
  const bayarEl = document.getElementById('pos-bayar');
  const rawBayar = String(bayarEl?.value ?? '').trim();
  const uangBayar = rawBayar === '' ? totalPenjualan : Number(rawBayar);

  if (!Number.isFinite(uangBayar) || uangBayar < 0) {
    showNotif('Nominal uang bayar tidak valid.', 'error', 'Nominal Tidak Valid');
    bayarEl?.focus();
    return;
  }

  if (uangBayar < totalPenjualan) {
    showNotif('Nominal uang tunai kurang dari total tagihan.', 'error', 'Pembayaran Kurang');
    bayarEl?.focus();
    return;
  }

  let totalBiayaBarangJadi = 0;
  let totalBiayaBahan = 0;
  let totalBTKL = 0;
  let totalBOP = 0;

  cart.forEach(item => {
    const m = (db.menu || []).find(x => x.id === item.menu.id) || item.menu;
    const stokJadiTersedia = Math.max(0, Number(m.stokJadi) || 0);
    const qtyDariJadi = Math.min(item.qty, stokJadiTersedia);
    const qtyDariResep = item.qty - qtyDariJadi;

    // 1. Porsi yang sudah pernah dijurnal produksi -> ambil dari 103 (Persediaan Barang Jadi)
    if (qtyDariJadi > 0) {
      const nilaiJadiTersedia = Math.max(0, Number(m.nilaiJadi) || 0);
      const nilaiPerUnit = stokJadiTersedia > 0 && nilaiJadiTersedia > 0
        ? nilaiJadiTersedia / stokJadiTersedia
        : (Number(m.hpp) || 0);
      const nilaiKeluar = qtyDariJadi === stokJadiTersedia && nilaiJadiTersedia > 0
        ? nilaiJadiTersedia
        : Math.min(nilaiJadiTersedia > 0 ? nilaiJadiTersedia : Infinity, Math.round(nilaiPerUnit * qtyDariJadi));

      totalBiayaBarangJadi += nilaiKeluar;
      m.stokJadi = Math.max(0, stokJadiTersedia - qtyDariJadi);
      m.nilaiJadi = m.stokJadi === 0 ? 0 : Math.max(0, Math.round(nilaiJadiTersedia - nilaiKeluar));
    }

    // 2. Porsi yang belum pernah dijurnal produksi -> potong bahan & akui BTKL/BOP saat terjual
    if (qtyDariResep > 0) {
      totalBTKL += (Number(m.btkl) || 0) * qtyDariResep;
      totalBOP += (Number(m.bop) || 0) * qtyDariResep;
      (m.resep || []).forEach(r => {
        const b = daftarBahan.find(x => x.id === r.bahanId);
        if (b) {
          const terpakai = (Number(r.jumlah) || 0) * qtyDariResep;
          b.stok = Math.max(0, Number(((Number(b.stok) || 0) - terpakai).toFixed(4)));
          totalBiayaBahan += terpakai * (Number(b.hargaSatuan) || 0);
        }
      });
    }
  });

  const biayaJadi = Math.round(totalBiayaBarangJadi);
  const biayaBahan = Math.round(totalBiayaBahan);
  const btkl = Math.round(totalBTKL);
  const bop = Math.round(totalBOP);
  const totalHPP = biayaJadi + biayaBahan + btkl + bop;

  if (!Array.isArray(db.penjualan)) db.penjualan = [];
  if (!Array.isArray(db.jurnal)) db.jurnal = [];

  db.kas = (Number(db.kas) || 0) + totalPenjualan;

  const waktu = new Date().toLocaleString('id-ID');
  const daftarItemStr = cart.map(c => `${c.menu.nama} (${c.qty}x)`).join(', ');
  const noBukti = `SI-${String(db.jurnal.length + 1).padStart(3, '0')}`;

  db.penjualan.push({
    noBukti,
    waktu,
    items: daftarItemStr,
    omzet: totalPenjualan,
    hpp: totalHPP
  });

  const debitEntries = [
    { akun: '101 - Kas', debit: totalPenjualan, kredit: 0 }
  ];
  const kreditEntries = [
    { akun: '401 - Pendapatan Penjualan', debit: 0, kredit: totalPenjualan }
  ];

  if (totalHPP > 0) {
    debitEntries.push({ akun: '501 - Harga Pokok Penjualan (HPP)', debit: totalHPP, kredit: 0 });
  }
  if (biayaJadi > 0) kreditEntries.push({ akun: '103 - Persediaan Barang Jadi', debit: 0, kredit: biayaJadi });
  if (biayaBahan > 0) kreditEntries.push({ akun: '102 - Persediaan Bahan Baku', debit: 0, kredit: biayaBahan });
  if (btkl > 0) kreditEntries.push({ akun: '201 - Utang Gaji / Tenaga Produksi', debit: 0, kredit: btkl });
  if (bop > 0) kreditEntries.push({ akun: '202 - Akrual Biaya Overhead (BOP)', debit: 0, kredit: bop });

  db.jurnal.unshift({
    noBukti,
    waktu,
    keterangan: `Penjualan POS: ${daftarItemStr}`,
    entries: [...debitEntries, ...kreditEntries]
  });

  const snapshotCart = cart.map(c => ({ menu: c.menu, qty: c.qty }));
  tampilkanStrukKasir(noBukti, waktu, snapshotCart, totalPenjualan, uangBayar, uangBayar - totalPenjualan);

  cart = [];
  if (bayarEl) bayarEl.value = '';

  if (typeof catatAuditLog === 'function') {
    catatAuditLog(
      'Transaksi Kasir',
      'Kasir (POS)',
      `Penjualan ${noBukti}: ${daftarItemStr} • Total ${formatRp(totalPenjualan)} (HPP ${formatRp(totalHPP)})`,
      'success'
    );
  }

  saveDB();
  showNotif(`Transaksi ${noBukti} berhasil diposting ke Jurnal Umum.`, 'success', 'Penjualan Berhasil');
}

function tampilkanStrukKasir(noBukti, waktu, items, total, bayar, kembali) {
  const waktuEl = document.getElementById('struk-waktu');
  if (waktuEl) waktuEl.textContent = `${noBukti} • ${waktu}`;

  const listEl = document.getElementById('struk-items');
  if (listEl) {
    listEl.innerHTML = '';
    items.forEach(item => {
      listEl.innerHTML += `
        <div class="receipt-item-row">
          <span>${escKasirHtml(item.menu.nama)} (${item.qty}x)</span>
          <span>${formatRp((Number(item.menu.hargaJual) || 0) * item.qty)}</span>
        </div>
      `;
    });
  }

  const totalEl = document.getElementById('struk-total');
  const bayarEl = document.getElementById('struk-bayar');
  const kembaliEl = document.getElementById('struk-kembali');
  const modalEl = document.getElementById('modal-struk');

  if (totalEl) totalEl.textContent = formatRp(total);
  if (bayarEl) bayarEl.textContent = formatRp(bayar);
  if (kembaliEl) kembaliEl.textContent = formatRp(kembali);
  if (modalEl) modalEl.style.display = 'flex';
}

function tutupModalStruk() {
  const modal = document.getElementById('modal-struk');
  if (modal) modal.style.display = 'none';
}