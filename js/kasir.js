let cart = [];

function sinkronkanKeranjangKasir() {
  cart = cart
    .map(item => {
      const menuTerbaru = db.menu.find(m => m.id === item.menu.id);
      return menuTerbaru ? { menu: menuTerbaru, qty: item.qty } : null;
    })
    .filter(Boolean);
}

function hitungKebutuhanBahanKeranjang(tambahanMenu = null) {
  const kebutuhan = {};
  cart.forEach(item => {
    (item.menu.resep || []).forEach(r => {
      kebutuhan[r.bahanId] = (kebutuhan[r.bahanId] || 0) + r.jumlah * item.qty;
    });
  });
  if (tambahanMenu) {
    (tambahanMenu.resep || []).forEach(r => {
      kebutuhan[r.bahanId] = (kebutuhan[r.bahanId] || 0) + r.jumlah;
    });
  }
  return kebutuhan;
}

function cekStokCukupUntukMenu(menu) {
  const kebutuhan = hitungKebutuhanBahanKeranjang(menu);
  for (const [bahanIdStr, totalDibutuhkan] of Object.entries(kebutuhan)) {
    const bahan = db.bahan.find(b => b.id === Number(bahanIdStr));
    if (!bahan || bahan.stok < totalDibutuhkan) {
      return { cukup: false, bahanKurang: bahan };
    }
  }
  return { cukup: true, bahanKurang: null };
}

function renderKasirMenu() {
  sinkronkanKeranjangKasir();
  const container = document.getElementById('pos-menu-list');
  if (!container) return;
  container.innerHTML = '';

  db.menu.forEach(m => {
    const statusStok = cekStokCukupUntukMenu(m);
    const stokCukup = statusStok.cukup;

    container.innerHTML += `
      <div class="menu-item" onclick="${stokCukup ? `tambahKeKeranjang(${m.id})` : `showNotif('Sisa stok bahan baku tidak mencukupi untuk menambah porsi menu ini.', 'warning', 'Stok Terbatas')`}" style="${stokCukup ? '' : 'opacity:0.55;'}">
        <h4>${m.nama}</h4>
        <div class="price">${formatRp(m.hargaJual)}</div>
        <div class="hpp-tag">HPP: ${formatRp(m.hpp)} • ${stokCukup ? '<span class="text-success">Tersedia</span>' : '<span class="text-danger">Stok Habis</span>'}</div>
      </div>
    `;
  });
  renderCart();
}

function tambahKeKeranjang(menuId) {
  const menu = db.menu.find(m => m.id === menuId);
  if (!menu) return;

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

  cart.forEach((item, idx) => {
    const sub = item.menu.hargaJual * item.qty;
    total += sub;
    totalHpp += item.menu.hpp * item.qty;
    tbody.innerHTML += `
      <tr>
        <td><strong>${item.menu.nama}</strong></td>
        <td class="text-right">${item.qty}x</td>
        <td class="text-right">${formatRp(sub)}</td>
        <td class="text-right"><button type="button" onclick="hapusDariKeranjang(${idx})" style="background:none;border:none;color:var(--danger);cursor:pointer;font-weight:700;">✕</button></td>
      </tr>
    `;
  });

  document.getElementById('pos-total').textContent = formatRp(total);
  document.getElementById('pos-total-hpp').textContent = formatRp(totalHpp);
  hitungKembalian();
}

function hitungKembalian() {
  const total = cart.reduce((sum, item) => sum + item.menu.hargaJual * item.qty, 0);
  const bayar = parseFloat(document.getElementById('pos-bayar')?.value) || 0;
  const elKembali = document.getElementById('pos-kembalian');
  if (!elKembali) return;

  if (bayar >= total && total > 0) {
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

  const kebutuhanFinal = hitungKebutuhanBahanKeranjang();
  for (const [bahanIdStr, totalDibutuhkan] of Object.entries(kebutuhanFinal)) {
    const b = db.bahan.find(x => x.id === Number(bahanIdStr));
    if (!b || b.stok < totalDibutuhkan) {
      showNotif(`Stok ${b ? b.nama : 'bahan baku'} tidak mencukupi untuk menyelesaikan transaksi ini.`, 'error', 'Stok Kurang');
      return;
    }
  }

  const totalPenjualan = cart.reduce((sum, i) => sum + i.menu.hargaJual * i.qty, 0);
  const bayarInput = parseFloat(document.getElementById('pos-bayar').value);
  const uangBayar = (!isNaN(bayarInput) && bayarInput > 0) ? bayarInput : totalPenjualan;

  if (uangBayar < totalPenjualan) {
    showNotif('Nominal uang tunai kurang dari total tagihan.', 'error', 'Pembayaran Kurang');
    return;
  }

  let totalBiayaBahan = 0;
  let totalBTKL = 0;
  let totalBOP = 0;

  cart.forEach(item => {
    totalBTKL += (Number(item.menu.btkl) || 0) * item.qty;
    totalBOP += (Number(item.menu.bop) || 0) * item.qty;
    item.menu.resep.forEach(r => {
      const b = db.bahan.find(x => x.id === r.bahanId);
      if (b) {
        const terpakai = r.jumlah * item.qty;
        b.stok -= terpakai;
        totalBiayaBahan += terpakai * b.hargaSatuan;
      }
    });
  });

  const totalHPP = totalBiayaBahan + totalBTKL + totalBOP;
  db.kas += totalPenjualan;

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
    { akun: '101 - Kas', debit: totalPenjualan, kredit: 0 },
    { akun: '501 - Harga Pokok Penjualan (HPP)', debit: totalHPP, kredit: 0 }
  ];
  const kreditEntries = [{ akun: '401 - Pendapatan Penjualan', debit: 0, kredit: totalPenjualan }];

  if (totalBiayaBahan > 0) kreditEntries.push({ akun: '102 - Persediaan Bahan Baku', debit: 0, kredit: totalBiayaBahan });
  if (totalBTKL > 0) kreditEntries.push({ akun: '201 - Utang Gaji / Tenaga Produksi', debit: 0, kredit: totalBTKL });
  if (totalBOP > 0) kreditEntries.push({ akun: '202 - Akrual Biaya Overhead (BOP)', debit: 0, kredit: totalBOP });

  db.jurnal.unshift({
    noBukti,
    waktu,
    keterangan: `Penjualan POS: ${daftarItemStr}`,
    entries: [...debitEntries, ...kreditEntries]
  });

  tampilkanStrukKasir(noBukti, waktu, [...cart], totalPenjualan, uangBayar, uangBayar - totalPenjualan);

  cart = [];
  document.getElementById('pos-bayar').value = '';
  saveDB();
  showNotif(`Transaksi ${noBukti} berhasil diposting ke Jurnal Umum.`, 'success', 'Penjualan Berhasil');
}

function tampilkanStrukKasir(noBukti, waktu, items, total, bayar, kembali) {
  document.getElementById('struk-waktu').textContent = `${noBukti} • ${waktu}`;
  const listEl = document.getElementById('struk-items');
  listEl.innerHTML = '';

  items.forEach(item => {
    listEl.innerHTML += `
      <div class="receipt-item-row">
        <span>${item.menu.nama} (${item.qty}x)</span>
        <span>${formatRp(item.menu.hargaJual * item.qty)}</span>
      </div>
    `;
  });

  document.getElementById('struk-total').textContent = formatRp(total);
  document.getElementById('struk-bayar').textContent = formatRp(bayar);
  document.getElementById('struk-kembali').textContent = formatRp(kembali);
  document.getElementById('modal-struk').style.display = 'flex';
}

function tutupModalStruk() {
  document.getElementById('modal-struk').style.display = 'none';
}