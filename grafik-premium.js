const gpxState = {
  mode: 'transaksi', // 'transaksi' | 'harian'
  seriesVisible: { omzet: true, hpp: true, laba: true },
  hoverIdx: -1,
  points: [],
  layout: null,
  chartData: [],
  summary: null
};

const GPX_COLORS = {
  omzet: '#0f172a',
  hpp: '#f59e0b',
  laba: '#0f766e'
};

function gpxEsc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function gpxFormatRp(val) {
  if (typeof formatRp === 'function') return formatRp(Math.round(Number(val) || 0));
  return 'Rp\u00A0' + Math.round(Number(val) || 0).toLocaleString('id-ID');
}

function gpxNotif(msg, type = 'info', title = 'Informasi') {
  if (typeof showNotif === 'function') {
    showNotif(msg, type, title);
  }
}

function gpxCatatAudit(aksi, detail, level = 'info') {
  // Contoh penyesuaian di dalam eksporMarginCSV() jika catatAuditLog menerima 4 argumen
  if (typeof catatAuditLog === 'function') {
    catatAuditLog(
      'Ekspor Margin Menu',
      'Dashboard & Grafik',
      `Ekspor ${rows.length} baris margin menu ke CSV`,
      'info'
    );
  }
}

function gpxNamaUsaha() {
  return (typeof db !== 'undefined' && db.settings?.namaUsaha)
    ? db.settings.namaUsaha
    : 'Warung Nusa Iruss';
}

function gpxTargetFoodCost() {
  const raw = typeof db !== 'undefined' ? Number(db.settings?.targetFoodCost) : 35;
  return Number.isFinite(raw) && raw > 0 ? raw : 35;
}

function gpxFormatAxisSingkat(val) {
  const abs = Math.abs(val);
  if (abs === 0) return '0';
  if (abs >= 1000000) {
    const num = val / 1000000;
    return (Number.isInteger(num) ? num : num.toFixed(1).replace('.', ',')) + 'jt';
  }
  if (abs >= 1000) {
    const num = val / 1000;
    return (Number.isInteger(num) ? num : num.toFixed(1).replace('.', ',')) + 'rb';
  }
  return String(Math.round(val));
}

function gpxAmbilTanggalSaja(waktuStr) {
  const teks = String(waktuStr || '').trim();
  const match = teks.match(/^(\d{1,2}\/\d{1,2}\/\d{4})/);
  if (match) return match[1];
  const splitKoma = teks.split(',')[0].trim();
  return splitKoma || 'Tanpa Tanggal';
}

function gpxSiapkanData() {
  const rawList = typeof getPenjualanTersaring === 'function'
  ? getPenjualanTersaring()
  : ((typeof db !== 'undefined' && Array.isArray(db.penjualan)) ? db.penjualan : []);
  const limitEl = document.getElementById('gpx-limit');
  const limit = limitEl ? parseInt(limitEl.value, 10) : 8;

  let rows = [];
  if (gpxState.mode === 'harian') {
    const map = new Map();
    rawList.forEach(p => {
      const tgl = gpxAmbilTanggalSaja(p.waktu);
      if (!map.has(tgl)) {
        map.set(tgl, {
          label: tgl.replace(/\/(\d{2})(\d{2})$/, '/$2'),
          fullLabel: `Tanggal ${tgl}`,
          waktu: tgl,
          items: [],
          jumlahTransaksi: 0,
          omzet: 0,
          hpp: 0
        });
      }
      const g = map.get(tgl);
      g.jumlahTransaksi += 1;
      g.omzet += Math.round(Number(p.omzet) || 0);
      g.hpp += Math.round(Number(p.hpp) || 0);
      if (p.items) g.items.push(p.items);
    });
    rows = Array.from(map.values()).map(g => {
      const laba = g.omzet - g.hpp;
      const foodCost = g.omzet > 0 ? (g.hpp / g.omzet) * 100 : 0;
      const margin = g.omzet > 0 ? (laba / g.omzet) * 100 : 0;
      return {
        label: g.label,
        fullLabel: `${g.fullLabel} (${g.jumlahTransaksi} trx)`,
        waktu: `${g.jumlahTransaksi} transaksi`,
        items: g.items.slice(0, 3).join(' • ') + (g.items.length > 3 ? ` (+${g.items.length - 3} lainnya)` : ''),
        jumlahTransaksi: g.jumlahTransaksi,
        omzet: g.omzet,
        hpp: g.hpp,
        laba,
        foodCost,
        margin
      };
    });
  } else {
    rows = rawList.map((p, idx) => {
      const omzet = Math.round(Number(p.omzet) || 0);
      const hpp = Math.round(Number(p.hpp) || 0);
      const laba = omzet - hpp;
      const foodCost = omzet > 0 ? (hpp / omzet) * 100 : 0;
      const margin = omzet > 0 ? (laba / omzet) * 100 : 0;
      const noBukti = p.noBukti || `TRX-${idx + 1}`;
      return {
        label: noBukti,
        fullLabel: noBukti,
        waktu: p.waktu || '-',
        items: p.items || '-',
        jumlahTransaksi: 1,
        omzet,
        hpp,
        laba,
        foodCost,
        margin
      };
    });
  }

  if (limit > 0 && rows.length > limit) {
    rows = rows.slice(-limit);
  }
  return rows;
}

function gpxHitungRingkasan(rows) {
  const targetFC = gpxTargetFoodCost();
  const totalOmzet = rows.reduce((s, r) => s + r.omzet, 0);
  const totalHpp = rows.reduce((s, r) => s + r.hpp, 0);
  const totalLaba = totalOmzet - totalHpp;
  const totalTrx = rows.reduce((s, r) => s + (r.jumlahTransaksi || 1), 0);
  const foodCostPct = totalOmzet > 0 ? (totalHpp / totalOmzet) * 100 : 0;
  const marginPct = totalOmzet > 0 ? (totalLaba / totalOmzet) * 100 : 0;
  const avgOrder = totalTrx > 0 ? totalOmzet / totalTrx : 0;

  let best = null;
  let worst = null;
  rows.forEach(r => {
    if (r.omzet <= 0) return;
    if (!best || r.margin > best.margin) best = r;
    if (!worst || r.margin < worst.margin) worst = r;
  });

  let trenOmzetPct = null;
  if (rows.length >= 2) {
    const prev = rows[rows.length - 2].omzet;
    const last = rows[rows.length - 1].omzet;
    if (prev > 0) trenOmzetPct = ((last - prev) / prev) * 100;
  }

  const selisihFC = foodCostPct - targetFC;
  let status = 'good';
  let statusLabel = 'Sehat';
  let badgeText = 'Margin Sehat';
  if (rows.length === 0) {
    status = 'neutral';
    statusLabel = '-';
    badgeText = 'Menunggu Data';
  } else if (selisihFC > 10) {
    status = 'bad';
    statusLabel = 'Perlu Evaluasi';
    badgeText = 'Prioritas Aksi';
  } else if (selisihFC > 0) {
    status = 'warn';
    statusLabel = 'Waspada';
    badgeText = 'Pantau Biaya';
  }

  let pesan = 'Belum ada transaksi yang tercatat. Mulai transaksi di menu Kasir untuk melihat analisis keputusan otomatis.';
  if (rows.length > 0) {
    const fcStr = foodCostPct.toFixed(1).replace('.', ',');
    const targetStr = targetFC.toFixed(0);
    const marginStr = marginPct.toFixed(1).replace('.', ',');

    const bagianUtama = selisihFC <= 0
      ? `Food cost aktual <strong>${fcStr}%</strong> masih di bawah target <strong>${targetStr}%</strong> (margin kotor <strong>${marginStr}%</strong>).`
      : selisihFC <= 10
        ? `Food cost aktual <strong>${fcStr}%</strong> melewati target <strong>${targetStr}%</strong> sebesar ${selisihFC.toFixed(1).replace('.', ',')}%. Cek takaran resep atau harga beli bahan utama.`
        : `Food cost aktual <strong>${fcStr}%</strong> jauh di atas target <strong>${targetStr}%</strong>. Disarankan tinjau ulang HPP, efisiensi porsi, atau naikkan harga jual menu bermargin tipis.`;

    const bagianEkstrem = best && worst && best !== worst
      ? ` Margin tertinggi pada <strong>${gpxEsc(best.label)}</strong> (${best.margin.toFixed(1).replace('.', ',')}%), terendah pada <strong>${gpxEsc(worst.label)}</strong> (${worst.margin.toFixed(1).replace('.', ',')}%).`
      : '';

    const bagianTren = trenOmzetPct !== null
      ? ` Omzet titik terakhir ${trenOmzetPct >= 0 ? 'naik' : 'turun'} <strong>${Math.abs(trenOmzetPct).toFixed(1).replace('.', ',')}%</strong> dari periode sebelumnya.`
      : '';

    pesan = bagianUtama + bagianEkstrem + bagianTren;
  }

  return {
    targetFC,
    totalOmzet,
    totalHpp,
    totalLaba,
    totalTrx,
    foodCostPct,
    marginPct,
    avgOrder,
    best,
    worst,
    trenOmzetPct,
    status,
    statusLabel,
    badgeText,
    pesan
  };
}

function gpxHitungSkalaY(maxVal, minVal = 0) {
  const safeMin = Math.min(0, minVal);
  const safeMax = Math.max(0, maxVal);
  if (safeMax <= 0 && safeMin >= 0) {
    return { min: 0, max: 50000, step: 10000 };
  }

  const range = safeMax - safeMin;
  const targetMax = safeMax * 1.08;
  const mag = Math.pow(10, Math.floor(Math.log10(Math.max(1, range / 5))));
  const multipliers = [1, 2, 2.5, 5, 10];

  let bestStep = mag;
  for (const mul of multipliers) {
    const step = mul * mag;
    const niceMax = Math.ceil(targetMax / step) * step;
    const niceMin = safeMin < 0 ? Math.floor(safeMin / step) * step : 0;
    const count = (niceMax - niceMin) / step;
    bestStep = step;
    if (count >= 4 && count <= 6) {
      return { min: niceMin, max: niceMax, step };
    }
  }

  return {
    min: safeMin < 0 ? Math.floor(safeMin / bestStep) * bestStep : 0,
    max: Math.ceil(targetMax / bestStep) * bestStep,
    step: bestStep
  };
}

function gpxPathMonotone(ctx, pts) {
  if (pts.length === 0) return;
  ctx.moveTo(pts[0].x, pts[0].y);
  if (pts.length === 1) return;
  if (pts.length === 2) {
    ctx.lineTo(pts[1].x, pts[1].y);
    return;
  }

  const n = pts.length;
  const dx = [];
  const dy = [];
  const m = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1].x - pts[i].x);
    dy.push(pts[i + 1].y - pts[i].y);
    m.push(dx[i] === 0 ? 0 : dy[i] / dx[i]);
  }

  const t = [m[0]];
  for (let i = 1; i < n - 1; i++) {
    t.push(m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2);
  }
  t.push(m[n - 2]);

  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      t[i] = 0;
      t[i + 1] = 0;
    } else {
      const a = t[i] / m[i];
      const b = t[i + 1] / m[i];
      const s = a * a + b * b;
      if (s > 9) {
        const k = 3 / Math.sqrt(s);
        t[i] = k * a * m[i];
        t[i + 1] = k * b * m[i];
      }
    }
  }

  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    ctx.bezierCurveTo(
      pts[i].x + h, pts[i].y + t[i] * h,
      pts[i + 1].x - h, pts[i + 1].y - t[i + 1] * h,
      pts[i + 1].x, pts[i + 1].y
    );
  }
}

function gpxGambarGrafikKeCtx(ctx, width, height, rows, opsi = {}) {
  const {
    padLeft = 56,
    padRight = 24,
    padTop = 22,
    padBottom = 38,
    hoverIdx = -1,
    showDataLabels = false,
    visible = { omzet: true, hpp: true, laba: true }
  } = opsi;

  const plotW = Math.max(80, width - padLeft - padRight);
  const plotH = Math.max(80, height - padTop - padBottom);
  const activeKeys = ['omzet', 'hpp', 'laba'].filter(k => visible[k]);
  const keys = activeKeys.length > 0 ? activeKeys : ['omzet', 'hpp', 'laba'];

  let maxVal = 0;
  let minVal = 0;
  rows.forEach(r => {
    keys.forEach(k => {
      if (r[k] > maxVal) maxVal = r[k];
      if (r[k] < minVal) minVal = r[k];
    });
  });

  const skala = gpxHitungSkalaY(maxVal, minVal);
  const rangeY = Math.max(1, skala.max - skala.min);
  const getY = val => padTop + ((skala.max - val) / rangeY) * plotH;
  const getX = idx => rows.length === 1
    ? padLeft + plotW / 2
    : padLeft + (idx / (rows.length - 1)) * plotW;

  // Horizontal grid + label Y
  ctx.save();
  ctx.font = '600 11px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  for (let v = skala.min; v <= skala.max + 0.1; v += skala.step) {
    const y = getY(v);
    ctx.beginPath();
    ctx.strokeStyle = Math.abs(v) < 0.1 ? '#cbd5e1' : '#e8eef5';
    ctx.lineWidth = Math.abs(v) < 0.1 ? 1.2 : 1;
    if (Math.abs(v) >= 0.1) ctx.setLineDash([4, 4]);
    else ctx.setLineDash([]);
    ctx.moveTo(padLeft, y);
    ctx.lineTo(padLeft + plotW, y);
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.fillText(gpxFormatAxisSingkat(v), padLeft - 10, y);
  }
  ctx.setLineDash([]);

  // Garis panduan hover vertikal
  if (hoverIdx >= 0 && hoverIdx < rows.length) {
    const hx = getX(hoverIdx);
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 4]);
    ctx.moveTo(hx, padTop);
    ctx.lineTo(hx, padTop + plotH);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const baseY = getY(0);
  const seriesPoints = {};

  ['omzet', 'hpp', 'laba'].forEach(key => {
    seriesPoints[key] = rows.map((r, i) => ({ x: getX(i), y: getY(r[key]), val: r[key] }));
  });

  // Area gradasi lembut (omzet & laba)
  const fillSeries = [
    { key: 'omzet', c0: 'rgba(15, 23, 42, 0.11)', c1: 'rgba(15, 23, 42, 0.00)' },
    { key: 'laba', c0: 'rgba(15, 118, 110, 0.14)', c1: 'rgba(15, 118, 110, 0.00)' }
  ];
  if (rows.length > 1) {
    fillSeries.forEach(fs => {
      if (!visible[fs.key]) return;
      const pts = seriesPoints[fs.key];
      const grad = ctx.createLinearGradient(0, padTop, 0, padTop + plotH);
      grad.addColorStop(0, fs.c0);
      grad.addColorStop(1, fs.c1);
      ctx.beginPath();
      gpxPathMonotone(ctx, pts);
      ctx.lineTo(pts[pts.length - 1].x, baseY);
      ctx.lineTo(pts[0].x, baseY);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    });
  }

  // Kurva garis
  const lineConfigs = [
    { key: 'hpp', color: GPX_COLORS.hpp, width: 2.6, dash: [] },
    { key: 'laba', color: GPX_COLORS.laba, width: 2.6, dash: [6, 5] },
    { key: 'omzet', color: GPX_COLORS.omzet, width: 3.1, dash: [] }
  ];

  lineConfigs.forEach(cfg => {
    if (!visible[cfg.key]) return;
    const pts = seriesPoints[cfg.key];
    if (pts.length > 1) {
      ctx.beginPath();
      ctx.strokeStyle = cfg.color;
      ctx.lineWidth = cfg.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.setLineDash(cfg.dash);
      gpxPathMonotone(ctx, pts);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  });

  // Titik data + data label opsional (PNG HD)
  lineConfigs.forEach(cfg => {
    if (!visible[cfg.key]) return;
    const pts = seriesPoints[cfg.key];
    pts.forEach((pt, idx) => {
      const isHover = idx === hoverIdx;
      if (isHover) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 9, 0, Math.PI * 2);
        ctx.fillStyle = cfg.key === 'omzet'
          ? 'rgba(15, 23, 42, 0.14)'
          : cfg.key === 'hpp'
            ? 'rgba(245, 158, 11, 0.22)'
            : 'rgba(15, 118, 110, 0.20)';
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, isHover ? 5.5 : 4.2, 0, Math.PI * 2);
      ctx.fillStyle = cfg.color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      if (showDataLabels && cfg.key === 'omzet' && rows.length <= 12) {
        ctx.font = '700 10.5px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(gpxFormatAxisSingkat(pt.val), pt.x, pt.y - 9);
      }
    });
  });

  // Label X anti-tumpuk
  const maxLabels = plotW > 540 ? 10 : plotW > 360 ? 6 : 4;
  const labelStep = Math.max(1, Math.ceil(rows.length / maxLabels));
  ctx.font = '600 11px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  rows.forEach((r, idx) => {
    const isLast = idx === rows.length - 1;
    const isHover = idx === hoverIdx;
    if (idx % labelStep !== 0 && !isLast && !isHover) return;
    const x = getX(idx);
    ctx.fillStyle = isHover ? '#0f172a' : '#64748b';
    ctx.font = isHover
      ? '800 11px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
      : '600 11px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(r.label, x, padTop + plotH + 12);
  });

  ctx.restore();
  return { padLeft, padRight, padTop, padBottom, plotW, plotH, getX, getY };
}

function gpxRenderKpiDanInsight(sum) {
  const kpiGrid = document.getElementById('gpx-kpi-grid');
  if (kpiGrid) {
    const trendChip = sum.trenOmzetPct === null
      ? `<span class="gpx-kpi-meta neutral">${sum.totalTrx} transaksi</span>`
      : `<span class="gpx-kpi-meta ${sum.trenOmzetPct >= 0 ? 'good' : 'warn'}">${sum.trenOmzetPct >= 0 ? '▲' : '▼'} ${Math.abs(sum.trenOmzetPct).toFixed(1).replace('.', ',')}% akhir</span>`;

    const fcClass = sum.status === 'good' ? 'good' : sum.status === 'warn' ? 'warn' : sum.status === 'bad' ? 'bad' : 'neutral';

    kpiGrid.innerHTML = `
      <div class="gpx-kpi omzet">
        <span class="gpx-kpi-label">Total Omzet</span>
        <span class="gpx-kpi-value">${gpxFormatRp(sum.totalOmzet)}</span>
        ${trendChip}
      </div>
      <div class="gpx-kpi hpp">
        <span class="gpx-kpi-label">Total HPP</span>
        <span class="gpx-kpi-value">${gpxFormatRp(sum.totalHpp)}</span>
        <span class="gpx-kpi-meta ${fcClass}">FC ${sum.foodCostPct.toFixed(1).replace('.', ',')}% / ${sum.targetFC}%</span>
      </div>
      <div class="gpx-kpi laba">
        <span class="gpx-kpi-label">Laba Kotor</span>
        <span class="gpx-kpi-value">${gpxFormatRp(sum.totalLaba)}</span>
        <span class="gpx-kpi-meta ${fcClass}">Margin ${sum.marginPct.toFixed(1).replace('.', ',')}%</span>
      </div>
      <div class="gpx-kpi avg">
        <span class="gpx-kpi-label">Rata-rata / Trx</span>
        <span class="gpx-kpi-value">${gpxFormatRp(sum.avgOrder)}</span>
        <span class="gpx-kpi-meta neutral">${sum.totalTrx} trx total</span>
      </div>
    `;
  }

  const insightEl = document.getElementById('gpx-insight');
  if (insightEl) {
    insightEl.className = `gpx-insight ${sum.status === 'warn' ? 'warn' : sum.status === 'bad' ? 'bad' : ''}`;
    insightEl.innerHTML = `
      <span class="gpx-insight-badge">${gpxEsc(sum.badgeText)}</span>
      <div>${sum.pesan}</div>
    `;
  }
}

function gpxUpdateTooltip() {
  const tt = document.getElementById('gpx-tooltip');
  const wrap = document.getElementById('gpx-canvas-wrap');
  if (!tt || !wrap) return;

  const idx = gpxState.hoverIdx;
  if (idx < 0 || idx >= gpxState.chartData.length || !gpxState.layout) {
    tt.hidden = true;
    return;
  }

  const r = gpxState.chartData[idx];
  const targetFC = gpxTargetFoodCost();
  const statusTeks = r.foodCost <= targetFC ? 'Sehat' : (r.foodCost <= targetFC + 10 ? 'Waspada' : 'Tinggi');
  const statusColor = r.foodCost <= targetFC ? '#34d399' : (r.foodCost <= targetFC + 10 ? '#fbbf24' : '#f87171');

  tt.innerHTML = `
    <div class="gpx-tt-head">
      <span>${gpxEsc(r.fullLabel)}</span>
      <span style="color:${statusColor}; font-size:0.7rem;">${statusTeks}</span>
    </div>
    ${r.items && r.items !== '-' ? `<div class="gpx-tt-sub">${gpxEsc(r.items)}</div>` : ''}
    <div class="gpx-tt-row">
      <span class="gpx-tt-key"><i class="gpx-tt-dot" style="background:${GPX_COLORS.omzet}; box-shadow:0 0 0 1px #94a3b8;"></i>Omzet</span>
      <strong>${gpxFormatRp(r.omzet)}</strong>
    </div>
    <div class="gpx-tt-row">
      <span class="gpx-tt-key"><i class="gpx-tt-dot" style="background:${GPX_COLORS.hpp};"></i>HPP</span>
      <strong>${gpxFormatRp(r.hpp)}</strong>
    </div>
    <div class="gpx-tt-row">
      <span class="gpx-tt-key"><i class="gpx-tt-dot" style="background:${GPX_COLORS.laba};"></i>Laba Kotor</span>
      <strong style="color:#5eead4;">${gpxFormatRp(r.laba)}</strong>
    </div>
    <div class="gpx-tt-foot">
      <span>Margin: <strong>${r.margin.toFixed(1).replace('.', ',')}%</strong></span>
      <span>FC: <strong>${r.foodCost.toFixed(1).replace('.', ',')}%</strong></span>
    </div>
  `;
  tt.hidden = false;

  const px = gpxState.layout.getX(idx);
  const wrapW = wrap.clientWidth;
  const ttW = tt.offsetWidth || 225;
  const left = px + 18 + ttW > wrapW - 8
    ? Math.max(8, px - ttW - 14)
    : px + 16;

  tt.style.left = `${left}px`;
  tt.style.top = '12px';
}

function gpxDrawCanvas() {
  const canvas = document.getElementById('gpx-canvas');
  const emptyEl = document.getElementById('gpx-empty');
  if (!canvas) return;

  const rows = gpxState.chartData;
  if (rows.length === 0) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (emptyEl) emptyEl.hidden = false;
    gpxState.layout = null;
    gpxUpdateTooltip();
    return;
  }
  if (emptyEl) emptyEl.hidden = true;

  const rect = canvas.getBoundingClientRect();
  if (rect.width < 10 || rect.height < 10) return;

  const width = Math.round(rect.width);
  const height = Math.round(rect.height);
  const dpr = Math.min(2.5, window.devicePixelRatio || 1);

  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  gpxState.layout = gpxGambarGrafikKeCtx(ctx, width, height, rows, {
    hoverIdx: gpxState.hoverIdx,
    visible: gpxState.seriesVisible
  });
  gpxUpdateTooltip();
}

function renderGrafikOmzetPremium() {
  const rows = gpxSiapkanData();
  const sum = gpxHitungRingkasan(rows);
  gpxState.chartData = rows;
  gpxState.summary = sum;
  if (gpxState.hoverIdx >= rows.length) gpxState.hoverIdx = -1;

  gpxRenderKpiDanInsight(sum);
  gpxDrawCanvas();
  gpxPasangEventCanvas();
}

function setModeGrafikPremium(mode) {
  gpxState.mode = mode === 'harian' ? 'harian' : 'transaksi';
  document.querySelectorAll('[data-gpx-mode]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.gpxMode === gpxState.mode);
  });
  gpxState.hoverIdx = -1;
  renderGrafikOmzetPremium();
}

function toggleSeriGrafikPremium(key) {
  const activeCount = Object.values(gpxState.seriesVisible).filter(Boolean).length;
  if (gpxState.seriesVisible[key] && activeCount <= 1) {
    gpxNotif('Minimal 1 seri data harus tetap ditampilkan.', 'warning', 'Tampilan Grafik');
    return;
  }
  gpxState.seriesVisible[key] = !gpxState.seriesVisible[key];
  document.querySelectorAll('[data-gpx-series]').forEach(btn => {
    btn.classList.toggle('active', Boolean(gpxState.seriesVisible[btn.dataset.gpxSeries]));
  });
  gpxDrawCanvas();
}

function toggleMenuEksporGrafik(e) {
  e?.stopPropagation();
  const menu = document.getElementById('gpx-export-menu');
  if (menu) menu.classList.toggle('open');
}

function tutupMenuEksporGrafik() {
  const menu = document.getElementById('gpx-export-menu');
  if (menu) menu.classList.remove('open');
}

function gpxSlugNama() {
  return gpxNamaUsaha().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'usaha';
}

function gpxTanggalFile() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function gpxBuatCanvasEksporHD() {
  const rows = gpxState.chartData;
  const sum = gpxState.summary;
  const W = 1400;
  const H = 820;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  // Background putih bersih
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // Header strip atas
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, W, 110);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`Grafik Omzet vs HPP — ${gpxNamaUsaha()}`, 48, 28);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 17px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const modeLabel = gpxState.mode === 'harian' ? 'Ringkasan Harian' : 'Per Transaksi';
  ctx.fillText(`Mode: ${modeLabel}  •  ${rows.length} titik data  •  Diekspor: ${new Date().toLocaleString('id-ID')}`, 48, 69);

  // KPI cards
  const kpis = [
    { label: 'TOTAL OMZET', val: gpxFormatRp(sum.totalOmzet), sub: `${sum.totalTrx} transaksi`, color: '#0f172a' },
    { label: 'TOTAL HPP', val: gpxFormatRp(sum.totalHpp), sub: `Food Cost ${sum.foodCostPct.toFixed(1).replace('.', ',')}% (Target ${sum.targetFC}%)`, color: '#d97706' },
    { label: 'LABA KOTOR', val: gpxFormatRp(sum.totalLaba), sub: `Margin ${sum.marginPct.toFixed(1).replace('.', ',')}%`, color: '#0f766e' },
    { label: 'RATA-RATA / TRANSAKSI', val: gpxFormatRp(sum.avgOrder), sub: `Status: ${sum.statusLabel}`, color: '#2563eb' }
  ];
  const cardW = (W - 96 - 48) / 4;
  kpis.forEach((k, i) => {
    const x = 48 + i * (cardW + 16);
    const y = 136;
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.fillRect(x, y, cardW, 96);
    ctx.strokeRect(x, y, cardW, 96);
    ctx.fillStyle = k.color;
    ctx.fillRect(x, y, 5, 96);

    ctx.fillStyle = '#64748b';
    ctx.font = '700 13px Inter, sans-serif';
    ctx.fillText(k.label, x + 20, y + 18);

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 24px Inter, sans-serif';
    ctx.fillText(k.val, x + 20, y + 40);

    ctx.fillStyle = '#475569';
    ctx.font = '600 13px Inter, sans-serif';
    ctx.fillText(k.sub, x + 20, y + 71);
  });

  // Area grafik
  ctx.save();
  ctx.translate(48, 258);
  gpxGambarGrafikKeCtx(ctx, W - 96, 400, rows, {
    padLeft: 66,
    padRight: 28,
    padTop: 28,
    padBottom: 42,
    showDataLabels: true,
    visible: gpxState.seriesVisible
  });
  ctx.restore();

  // Legend horizontal
  const legItems = [
    { label: 'Omzet Penjualan', color: GPX_COLORS.omzet, dash: false },
    { label: 'Beban Pokok (HPP)', color: GPX_COLORS.hpp, dash: false },
    { label: 'Laba Kotor', color: GPX_COLORS.laba, dash: true }
  ];
  let lx = W / 2 - 270;
  const ly = 684;
  ctx.font = '700 16px Inter, sans-serif';
  ctx.textBaseline = 'middle';
  legItems.forEach(item => {
    if (item.dash) {
      ctx.beginPath();
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 4;
      ctx.setLineDash([7, 5]);
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 24, ly);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.beginPath();
      ctx.arc(lx + 10, ly, 7, 0, Math.PI * 2);
      ctx.fillStyle = item.color;
      ctx.fill();
    }
    ctx.fillStyle = '#0f172a';
    ctx.fillText(item.label, lx + 32, ly);
    lx += 205;
  });

  // Box insight keputusan bawah
  const plainInsight = sum.pesan.replace(/<[^>]+>/g, '');
  ctx.fillStyle = sum.status === 'bad' ? '#fef2f2' : sum.status === 'warn' ? '#fffbeb' : '#f0fdfa';
  ctx.strokeStyle = sum.status === 'bad' ? '#fecaca' : sum.status === 'warn' ? '#fde68a' : '#99f6e4';
  ctx.lineWidth = 1.5;
  ctx.fillRect(48, 718, W - 96, 72);
  ctx.strokeRect(48, 718, W - 96, 72);

  ctx.fillStyle = sum.status === 'bad' ? '#b91c1c' : sum.status === 'warn' ? '#b45309' : '#0f766e';
  ctx.font = '800 13px Inter, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(`RINGKASAN KEPUTUSAN — ${sum.badgeText.toUpperCase()}`, 68, 731);

  ctx.fillStyle = '#1e293b';
  ctx.font = '500 14px Inter, sans-serif';
  const maxInsightW = W - 136;
  const trimmed = ctx.measureText(plainInsight).width > maxInsightW
    ? plainInsight.slice(0, 148) + '...'
    : plainInsight;
  ctx.fillText(trimmed, 68, 755);

  return c;
}

function eksporGrafikPNG() {
  tutupMenuEksporGrafik();
  if (!gpxState.chartData.length) {
    gpxNotif('Belum ada data penjualan untuk diekspor.', 'warning', 'Data Kosong');
    return;
  }

  const canvasHD = gpxBuatCanvasEksporHD();
  const link = document.createElement('a');
  link.download = `grafik-omzet-hpp-${gpxSlugNama()}-${gpxState.mode}-${gpxTanggalFile()}.png`;
  link.href = canvasHD.toDataURL('image/png', 1.0);
  link.click();

  gpxCatatAudit('Ekspor Grafik PNG', `Mengekspor PNG HD (${gpxState.mode}, ${gpxState.chartData.length} titik data)`, 'info');
  gpxNotif('Gambar grafik HD berhasil diunduh.', 'success', 'Ekspor PNG Berhasil');
}

function gpxCsvCell(val, isText = false) {
  let s = String(val ?? '');
  if (isText && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
  s = s.replace(/"/g, '""');
  return `"${s}"`;
}

function eksporGrafikCSV() {
  tutupMenuEksporGrafik();
  const rows = gpxState.chartData;
  const sum = gpxState.summary;
  if (!rows.length) {
    gpxNotif('Belum ada data penjualan untuk diekspor.', 'warning', 'Data Kosong');
    return;
  }

  const targetFC = sum.targetFC;
  const header = [
    gpxState.mode === 'harian' ? 'Tanggal' : 'No. Bukti',
    'Waktu / Jumlah Trx',
    'Item Terjual',
    'Omzet (Rp)',
    'HPP (Rp)',
    'Laba Kotor (Rp)',
    'Margin (%)',
    'Food Cost (%)',
    'Status Margin'
  ].map(h => gpxCsvCell(h, true)).join(';');

  const lines = rows.map(r => {
    const status = r.foodCost <= targetFC ? 'Sehat' : (r.foodCost <= targetFC + 10 ? 'Waspada' : 'Di Atas Target');
    return [
      gpxCsvCell(r.label, true),
      gpxCsvCell(r.waktu, true),
      gpxCsvCell(r.items, true),
      r.omzet,
      r.hpp,
      r.laba,
      r.margin.toFixed(1).replace('.', ','),
      r.foodCost.toFixed(1).replace('.', ','),
      gpxCsvCell(status, true)
    ].join(';');
  });

  lines.push('');
  lines.push([
    gpxCsvCell('TOTAL', true),
    gpxCsvCell(`${sum.totalTrx} transaksi`, true),
    gpxCsvCell('', true),
    sum.totalOmzet,
    sum.totalHpp,
    sum.totalLaba,
    sum.marginPct.toFixed(1).replace('.', ','),
    sum.foodCostPct.toFixed(1).replace('.', ','),
    gpxCsvCell(sum.statusLabel, true)
  ].join(';'));

  lines.push([
    gpxCsvCell('TARGET FOOD COST', true),
    gpxCsvCell('', true),
    gpxCsvCell('', true),
    '', '', '', '',
    targetFC.toFixed(1).replace('.', ','),
    ''
  ].join(';'));

  // UTF-8 BOM supaya Excel langsung baca kolom & karakter dengan benar
  const csvContent = '\uFEFF' + [header, ...lines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `laporan-omzet-hpp-${gpxSlugNama()}-${gpxState.mode}-${gpxTanggalFile()}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  gpxCatatAudit('Ekspor Data CSV', `Mengekspor CSV omzet vs HPP (${gpxState.mode}, ${rows.length} baris)`, 'info');
  gpxNotif('Data CSV siap dibuka di Excel berhasil diunduh.', 'success', 'Ekspor CSV Berhasil');
}

function eksporGrafikPDF() {
  tutupMenuEksporGrafik();
  const rows = gpxState.chartData;
  const sum = gpxState.summary;
  if (!rows.length) {
    gpxNotif('Belum ada data penjualan untuk dicetak.', 'warning', 'Data Kosong');
    return;
  }

  const win = window.open('', '_blank', 'width=980,height=720');
  if (!win) {
    gpxNotif('Popup cetak diblokir browser. Izinkan pop-up untuk halaman ini lalu coba lagi.', 'warning', 'Popup Diblokir');
    return;
  }

  const imgUrl = gpxBuatCanvasEksporHD().toDataURL('image/png', 1.0);
  const tableRows = rows.map(r => {
    const status = r.foodCost <= sum.targetFC ? 'Sehat' : (r.foodCost <= sum.targetFC + 10 ? 'Waspada' : 'Tinggi');
    return `
      <tr>
        <td><strong>${gpxEsc(r.label)}</strong></td>
        <td>${gpxEsc(r.waktu)}</td>
        <td style="text-align:right;">${gpxFormatRp(r.omzet)}</td>
        <td style="text-align:right;">${gpxFormatRp(r.hpp)}</td>
        <td style="text-align:right;">${gpxFormatRp(r.laba)}</td>
        <td style="text-align:right;">${r.margin.toFixed(1).replace('.', ',')}%</td>
        <td style="text-align:right;">${r.foodCost.toFixed(1).replace('.', ',')}%</td>
        <td style="text-align:center;">${status}</td>
      </tr>
    `;
  }).join('');

  win.document.write(`
    <!doctype html>
    <html lang="id">
    <head>
      <meta charset="utf-8" />
      <title>Laporan Omzet vs HPP — ${gpxEsc(gpxNamaUsaha())}</title>
      <style>
        body { font-family: Inter, Arial, sans-serif; color: #0f172a; margin: 24px; }
        .chart-img { width: 100%; border-radius: 10px; border: 1px solid #e2e8f0; margin-bottom: 18px; }
        h2 { font-size: 15px; margin: 16px 0 8px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        th, td { border: 1px solid #cbd5e1; padding: 7px 9px; }
        th { background: #0f172a; color: #fff; text-align: left; }
        tfoot td { font-weight: 800; background: #f1f5f9; }
        @media print { body { margin: 10px; } }
      </style>
    </head>
    <body>
      <img src="${imgUrl}" class="chart-img" alt="Grafik Omzet vs HPP" />
      <h2>Rincian Data (${gpxState.mode === 'harian' ? 'Harian' : 'Per Transaksi'})</h2>
      <table>
        <thead>
          <tr>
            <th>${gpxState.mode === 'harian' ? 'Tanggal' : 'No. Bukti'}</th>
            <th>Waktu / Info</th>
            <th style="text-align:right;">Omzet</th>
            <th style="text-align:right;">HPP</th>
            <th style="text-align:right;">Laba Kotor</th>
            <th style="text-align:right;">Margin</th>
            <th style="text-align:right;">Food Cost</th>
            <th style="text-align:center;">Status</th>
          </tr>
        </thead>
        <tbody>${tableRows}</tbody>
        <tfoot>
          <tr>
            <td colspan="2">TOTAL (${sum.totalTrx} transaksi)</td>
            <td style="text-align:right;">${gpxFormatRp(sum.totalOmzet)}</td>
            <td style="text-align:right;">${gpxFormatRp(sum.totalHpp)}</td>
            <td style="text-align:right;">${gpxFormatRp(sum.totalLaba)}</td>
            <td style="text-align:right;">${sum.marginPct.toFixed(1).replace('.', ',')}%</td>
            <td style="text-align:right;">${sum.foodCostPct.toFixed(1).replace('.', ',')}%</td>
            <td style="text-align:center;">${gpxEsc(sum.statusLabel)}</td>
          </tr>
        </tfoot>
      </table>
      <script>window.onload = () => { window.print(); };<\/script>
    </body>
    </html>
  `);
  win.document.close();

  gpxCatatAudit('Cetak Laporan Grafik', `Membuka pratinjau cetak/PDF laporan omzet vs HPP (${gpxState.mode})`, 'info');
}

function gpxUpdateHoverDariClientX(clientX) {
  const canvas = document.getElementById('gpx-canvas');
  if (!canvas || !gpxState.layout || gpxState.chartData.length === 0) return;

  const rect = canvas.getBoundingClientRect();
  const mx = clientX - rect.left;
  let nearest = -1;
  let minDist = Infinity;

  gpxState.chartData.forEach((_, idx) => {
    const d = Math.abs(gpxState.layout.getX(idx) - mx);
    if (d < minDist) {
      minDist = d;
      nearest = idx;
    }
  });

  if (nearest !== gpxState.hoverIdx) {
    gpxState.hoverIdx = nearest;
    gpxDrawCanvas();
  }
}

let gpxEventsBound = false;
function gpxPasangEventCanvas() {
  if (gpxEventsBound) return;
  const canvas = document.getElementById('gpx-canvas');
  if (!canvas) return;
  gpxEventsBound = true;

  canvas.addEventListener('mousemove', e => gpxUpdateHoverDariClientX(e.clientX));
  canvas.addEventListener('mouseleave', () => {
    gpxState.hoverIdx = -1;
    gpxDrawCanvas();
  });
  canvas.addEventListener('touchstart', e => {
    if (e.touches[0]) gpxUpdateHoverDariClientX(e.touches[0].clientX);
  }, { passive: true });
  canvas.addEventListener('touchmove', e => {
    if (e.touches[0]) gpxUpdateHoverDariClientX(e.touches[0].clientX);
  }, { passive: true });

  document.addEventListener('click', e => {
    const wrap = document.getElementById('gpx-export-wrap');
    if (wrap && !wrap.contains(e.target)) tutupMenuEksporGrafik();
  });

 window.addEventListener('resize', () => {
    clearTimeout(window.__gpxResizeTimer);
    window.__gpxResizeTimer = setTimeout(gpxDrawCanvas, 120);
  });

  const wrap = document.getElementById('gpx-canvas-wrap');
  if (wrap && typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(entries => {
      const cr = entries[0]?.contentRect;
      if (cr && cr.width >= 10 && cr.height >= 10) {
        requestAnimationFrame(gpxDrawCanvas);
      }
    });
    ro.observe(wrap);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('gpx-canvas')) {
    renderGrafikOmzetPremium();
  }
});

/* ===== RINGKASAN MARGIN MENU OTOMATIS (.mgx-*) ===== */
const mgxState = {
  filter: 'semua',
  expandedKey: null,
  lastRows: []
};

function mgxEsc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function mgxFormatRp(val) {
  if (typeof formatRp === 'function') return formatRp(Math.round(Number(val) || 0));
  return 'Rp\u00A0' + Math.round(Number(val) || 0).toLocaleString('id-ID');
}

function mgxPct(val) {
  return Number(val || 0).toFixed(1).replace('.', ',') + '%';
}

function mgxNotif(msg, type = 'info', title = 'Informasi') {
  if (typeof showNotif === 'function') {
    showNotif(msg, type, title);
  }
}

function mgxTargetFoodCost() {
  const raw = typeof db !== 'undefined' ? Number(db.settings?.targetFoodCost) : 35;
  return Number.isFinite(raw) && raw > 0 ? raw : 35;
}

function mgxInisial(nama) {
  const kata = String(nama || 'MN').trim().split(/\s+/).filter(Boolean);
  if (kata.length >= 2) return (kata[0][0] + kata[1][0]).toUpperCase();
  return (kata[0] || 'MN').slice(0, 2).toUpperCase();
}

function mgxNormalisasiNama(str) {
  return String(str || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function mgxAmbilDaftarBahan() {
  if (typeof db === 'undefined' || !db) return [];
  const kandidat = [db.bahan, db.persediaan, db.bahanBaku, db.stok];
  for (const arr of kandidat) {
    if (Array.isArray(arr)) return arr;
  }
  return [];
}

function mgxHitungHppDariResep(menuObj, bahanList) {
  const resep = menuObj.resep || menuObj.komposisi || menuObj.ingredients || menuObj.bom;
  if (!Array.isArray(resep) || resep.length === 0) return 0;

  let total = 0;
  resep.forEach(item => {
    const qty = Number(item.qty ?? item.jumlah ?? item.takaran ?? 0);
    if (!Number.isFinite(qty) || qty <= 0) return;

    const bahan = bahanList.find(b =>
      (item.idBahan && (b.id === item.idBahan || b.idBahan === item.idBahan || b.kode === item.idBahan)) ||
      (item.bahanId && (b.id === item.bahanId || b.idBahan === item.bahanId)) ||
      (item.nama && mgxNormalisasiNama(b.nama || b.name) === mgxNormalisasiNama(item.nama))
    );
    const hargaSatuan = Number(
      item.hargaSatuan ?? item.harga ?? bahan?.hargaSatuan ?? bahan?.hargaPerUnit ?? bahan?.hargaBeli ?? bahan?.harga ?? 0
    );
    if (Number.isFinite(hargaSatuan) && hargaSatuan > 0) {
      total += qty * hargaSatuan;
    }
  });
  return Math.round(total);
}

function mgxKumpulkanPenjualanPerMenu() {
  const map = new Map();
  const list = (typeof db !== 'undefined' && Array.isArray(db.penjualan)) ? db.penjualan : [];

  const tambah = (namaRaw, qty, omzet, hpp) => {
    const nama = String(namaRaw || '').trim();
    if (!nama) return;
    const key = mgxNormalisasiNama(nama);
    if (!map.has(key)) {
      map.set(key, { nama, qty: 0, omzet: 0, hpp: 0, trxCount: 0 });
    }
    const stat = map.get(key);
    stat.qty += qty;
    stat.omzet += omzet;
    stat.hpp += hpp;
    stat.trxCount += 1;
  };

  list.forEach(p => {
    const detailArr = Array.isArray(p.detail)
      ? p.detail
      : Array.isArray(p.itemsList)
        ? p.itemsList
        : Array.isArray(p.keranjang)
          ? p.keranjang
          : Array.isArray(p.items)
            ? p.items
            : null;

    if (detailArr && detailArr.length > 0) {
      detailArr.forEach(it => {
        const qty = Number(it.qty ?? it.jumlah ?? 1) || 1;
        const nama = it.nama ?? it.namaMenu ?? it.menu ?? '';
        const omzet = Number(it.subtotal ?? (Number(it.harga ?? it.hargaJual ?? 0) * qty)) || 0;
        const hpp = Number(it.totalHpp ?? (Number(it.hpp ?? 0) * qty)) || 0;
        tambah(nama, qty, omzet, hpp);
      });
      return;
    }

    if (typeof p.items === 'string' && p.items.trim()) {
      const parts = p.items.split(/,|•|;/).map(s => s.trim()).filter(Boolean);
      const isSingleItem = parts.length === 1;
      parts.forEach(seg => {
        const m = seg.match(/^(.*?)\s*\(\s*(\d+)\s*x\s*\)$/i);
        const nama = m ? m[1].trim() : seg;
        const qty = m ? Math.max(1, parseInt(m[2], 10)) : 1;
        tambah(
          nama,
          qty,
          isSingleItem ? (Number(p.omzet) || 0) : 0,
          isSingleItem ? (Number(p.hpp) || 0) : 0
        );
      });
    }
  });

  return map;
}

function mgxAmbilRincianBiaya(m, totalHpp, bahanList) {
  // 1. BBB (Bahan Baku)
  const rawResep = Array.isArray(m.resep) ? m.resep
    : Array.isArray(m.komposisi) ? m.komposisi
    : Array.isArray(m.bbbList) ? m.bbbList : [];

  const bbbItems = rawResep.map(it => {
    const qty = Number(it.qty ?? it.jumlah ?? it.takaran ?? 0);
    const bahan = bahanList.find(b =>
     (it.idBahan && (b.id === it.idBahan || b.idBahan === it.idBahan)) ||
     (it.bahanId && (b.id === it.bahanId || b.idBahan === it.bahanId)) ||
     (it.nama && mgxNormalisasiNama(b.nama || b.name) === mgxNormalisasiNama(it.nama))
    );
    const nama = it.nama || bahan?.nama || bahan?.name || 'Bahan baku';
    const satuan = it.satuan || bahan?.satuan || 'unit';
    const hargaSat = Number(it.hargaSatuan ?? it.harga ?? bahan?.hargaSatuan ?? bahan?.hargaBeli ?? bahan?.harga ?? 0);
    const subtotal = Number(it.subtotal ?? (qty * hargaSat)) || 0;
    return {
      nama,
      detail: `${qty} ${satuan} × ${mgxFormatRp(hargaSat)}`,
      nilai: Math.round(subtotal)
    };
  }).filter(x => x.nilai > 0 || x.nama);

  const porsiBatch = Math.max(1, Number(m.porsiProduksi ?? m.jumlahProduksi ?? 1) || 1);

  // 2. BTKL (Tenaga Kerja Langsung)
  const rawBtkl = Array.isArray(m.btklList) ? m.btklList
    : Array.isArray(m.tenagaKerjaList) ? m.tenagaKerjaList : [];

  const btklItems = rawBtkl.map(t => {
    const jml = Number(t.jumlah ?? t.pegawai ?? t.orang ?? 1) || 1;
    const upah = Number(t.upah ?? t.nominal ?? t.tarif ?? 0) || 0;
    const nama = t.nama || t.posisi || t.peran || 'Pegawai Dapur';
    const subtotalBatch = Number(t.subtotal ?? (jml * upah)) || 0;
    return {
      nama,
      detail: porsiBatch > 1
        ? `${jml} pegawai × ${mgxFormatRp(upah)} ÷ ${porsiBatch} porsi`
        : `${jml} pegawai × ${mgxFormatRp(upah)}`,
      nilai: Math.round(subtotalBatch / porsiBatch)
    };
  });

  if (btklItems.length === 0 && (Number(m.btkl) > 0 || Number(m.btklUpahPerPegawai) > 0)) {
    const jml = Number(m.btklPegawai ?? m.btklJumlahPegawai ?? m.jumlahPegawai ?? 1) || 1;
    const upah = Number(m.btklUpahPerPegawai ?? m.upahPerPegawai ?? m.btkl ?? 0) || 0;
    btklItems.push({
      nama: 'Tenaga Kerja Langsung',
      detail: porsiBatch > 1
        ? `${jml} pegawai × ${mgxFormatRp(upah)} ÷ ${porsiBatch} porsi`
        : `${jml} pegawai × ${mgxFormatRp(upah)}`,
      nilai: Number(m.btkl) > 0 ? Math.round(Number(m.btkl)) : Math.round((jml * upah) / porsiBatch)
    });
  }

  // 3. BOP (Biaya Overhead Pabrik)
  const rawBop = Array.isArray(m.bopList) ? m.bopList
    : Array.isArray(m.overheadList) ? m.overheadList : [];

  const bopItems = rawBop.map(o => {
    const nilaiBatch = Number(o.nilai ?? o.nominal ?? o.biaya ?? 0) || 0;
    return {
      nama: o.nama || o.keterangan || 'Biaya Overhead',
      detail: porsiBatch > 1
        ? `Batch ${mgxFormatRp(nilaiBatch)} ÷ ${porsiBatch} porsi`
        : (o.keterangan || o.satuan || 'Per batch / porsi'),
      nilai: Math.round(nilaiBatch / porsiBatch)
    };
  });

  if (bopItems.length === 0 && Number(m.bop) > 0) {
    bopItems.push({
      nama: 'Overhead Produksi',
      detail: 'Gas, listrik, air & kemasan',
      nilai: Math.round(Number(m.bop))
    });
  }

  const sum = arr => arr.reduce((s, x) => s + (Number(x.nilai) || 0), 0);
  return {
    bbb: sum(bbbItems) || Number(m.bbb || 0),
    btkl: sum(btklItems) || Number(m.btkl || 0),
    bop: sum(bopItems) || Number(m.bop || 0),
    bbbItems,
    btklItems,
    bopItems
  };
}

function mgxAmbilSemuaMenu() {
  if (typeof db === 'undefined' || !db) return { rows: [], fromSalesFallback: false };

  const bahanList = mgxAmbilDaftarBahan();
  const salesMap = mgxKumpulkanPenjualanPerMenu();
  const kandidat = [db.menu, db.menus, db.produk, db.daftarMenu, db.barang, db.products, db.katalog, db.resep];

  let masterArr = null;
  for (const arr of kandidat) {
    if (Array.isArray(arr) && arr.length > 0) {
      masterArr = arr;
      break;
    }
  }

  let rawRows = [];
  let fromSalesFallback = false;

  if (masterArr) {
    rawRows = masterArr
      .filter(m => m && (m.nama || m.namaMenu || m.name))
      .map((m, idx) => {
        const nama = String(m.nama ?? m.namaMenu ?? m.name).trim();
        const harga = Math.round(Number(m.harga ?? m.hargaJual ?? m.price ?? m.jual ?? 0));
        let hpp = Math.round(Number(m.hpp ?? m.hppPerPorsi ?? m.hargaPokok ?? m.modal ?? m.cost ?? 0));

        if (hpp <= 0) {
          if (typeof hitungHppMenu === 'function') {
            try { hpp = Math.round(Number(hitungHppMenu(m)) || 0); } catch (_) {}
          } else if (typeof getHppMenu === 'function') {
            try { hpp = Math.round(Number(getHppMenu(m)) || 0); } catch (_) {}
          }
        }
        if (hpp <= 0) {
          hpp = mgxHitungHppDariResep(m, bahanList);
        }

        const key = mgxNormalisasiNama(nama);
        const stat = salesMap.get(key) || { qty: 0, omzet: 0, hpp: 0 };
        return {
          key: m.id ?? m.kode ?? `${key}-${idx}`,
          nama,
          kategori: m.kategori || m.category || '',
          harga,
          hpp,
          qtyTerjual: stat.qty,
          omzetTrx: stat.omzet > 0 ? stat.omzet : stat.qty * harga,
          ...mgxAmbilRincianBiaya(m, hpp, bahanList)
        };
      });
  } else if (salesMap.size > 0) {
    fromSalesFallback = true;
    salesMap.forEach((stat, key) => {
      if (stat.qty <= 0) return;
      const harga = stat.omzet > 0 ? Math.round(stat.omzet / stat.qty) : 0;
      const hpp = stat.hpp > 0 ? Math.round(stat.hpp / stat.qty) : 0;
      rawRows.push({
        key,
        nama: stat.nama,
        kategori: '',
        harga,
        hpp,
        qtyTerjual: stat.qty,
        omzetTrx: stat.omzet
      });
    });
  }

  const targetFC = mgxTargetFoodCost();
  const maxQty = rawRows.reduce((mx, r) => Math.max(mx, r.qtyTerjual), 0);

  const enriched = rawRows.map(r => {
    const laba = r.harga - r.hpp;
    const margin = r.harga > 0 ? (laba / r.harga) * 100 : 0;
    const foodCost = r.harga > 0 ? (r.hpp / r.harga) * 100 : 0;

    let status = 'sehat';
    let statusLabel = 'Sehat';
    if (r.harga <= 0 || laba <= 0 || foodCost > targetFC + 10) {
      status = 'kritis';
      statusLabel = laba <= 0 ? 'Rugi / Impas' : 'Kritis';
    } else if (foodCost > targetFC) {
      status = 'waspada';
      statusLabel = 'Waspada';
    }

    const hargaRaw = targetFC > 0 ? r.hpp / (targetFC / 100) : 0;
    const stepBulat = hargaRaw < 15000 ? 500 : 1000;
    const hargaSaran = hargaRaw > 0 ? Math.ceil(hargaRaw / stepBulat) * stepBulat : 0;
    const hppMaks = Math.floor(r.harga * (targetFC / 100));
    const hematHpp = Math.max(0, r.hpp - hppMaks);
    const marginSaran = hargaSaran > 0 ? ((hargaSaran - r.hpp) / hargaSaran) * 100 : 0;

    return {
      ...r,
      laba,
      margin,
      foodCost,
      status,
      statusLabel,
      targetFC,
      hargaSaran,
      hppMaks,
      hematHpp,
      marginSaran,
      isTopSeller: maxQty > 0 && r.qtyTerjual === maxQty
    };
  });

  return { rows: enriched, fromSalesFallback };
}

function mgxRenderKpi(allRows, targetFC) {
  const kpiEl = document.getElementById('mgx-kpi-strip');
  if (!kpiEl) return;

  if (allRows.length === 0) {
    kpiEl.innerHTML = `
      <div class="mgx-kpi avg"><span class="mgx-kpi-label">Rata-rata Margin</span><span class="mgx-kpi-val">0%</span><span class="mgx-kpi-sub">Target FC ${targetFC}%</span></div>
      <div class="mgx-kpi best"><span class="mgx-kpi-label">Margin Tertinggi</span><span class="mgx-kpi-val">-</span><span class="mgx-kpi-sub">Belum ada menu</span></div>
      <div class="mgx-kpi worst"><span class="mgx-kpi-label">Prioritas Evaluasi</span><span class="mgx-kpi-val">-</span><span class="mgx-kpi-sub">Belum ada menu</span></div>
    `;
    return;
  }

  const avgMargin = allRows.reduce((s, r) => s + r.margin, 0) / allRows.length;
  const avgFC = allRows.reduce((s, r) => s + r.foodCost, 0) / allRows.length;
  const sorted = [...allRows].sort((a, b) => b.margin - a.margin);
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];

  kpiEl.innerHTML = `
    <div class="mgx-kpi avg">
      <span class="mgx-kpi-label">Rata-rata Margin</span>
      <span class="mgx-kpi-val">${mgxPct(avgMargin)}</span>
      <span class="mgx-kpi-sub">FC ${mgxPct(avgFC)} (target ${targetFC}%)</span>
    </div>
    <div class="mgx-kpi best">
      <span class="mgx-kpi-label">Margin Tertinggi</span>
      <span class="mgx-kpi-val">${mgxPct(best.margin)}</span>
      <span class="mgx-kpi-sub" title="${mgxEsc(best.nama)}">${mgxEsc(best.nama)}</span>
    </div>
    <div class="mgx-kpi worst">
      <span class="mgx-kpi-label">Prioritas Evaluasi</span>
      <span class="mgx-kpi-val">${mgxPct(worst.margin)}</span>
      <span class="mgx-kpi-sub" title="${mgxEsc(worst.nama)}">${mgxEsc(worst.nama)}</span>
    </div>
  `;
}

function mgxUpdateFilterPills(allRows) {
  const counts = {
    semua: allRows.length,
    kritis: allRows.filter(r => r.status === 'kritis').length,
    waspada: allRows.filter(r => r.status === 'waspada').length,
    sehat: allRows.filter(r => r.status === 'sehat').length
  };
  const labelMap = { semua: 'Semua', kritis: 'Kritis', waspada: 'Waspada', sehat: 'Sehat' };

  document.querySelectorAll('[data-mgx-filter]').forEach(btn => {
    const f = btn.dataset.mgxFilter;
    btn.textContent = `${labelMap[f] || f} (${counts[f] ?? 0})`;
    btn.classList.toggle('active', mgxState.filter === f);
  });

  const badge = document.getElementById('mgx-count-badge');
  if (badge) badge.textContent = `${allRows.length} menu`;

  const bahanCount = document.getElementById('mgx-bahan-count');
  if (bahanCount) {
    const nBahan = mgxAmbilDaftarBahan().length;
    bahanCount.textContent = `${nBahan} jenis bahan baku`;
  }
}

function mgxBangunSaran(r) {
  if (r.harga <= 0) {
    return `Harga jual belum diatur. Atur harga jual minimal <strong>${mgxFormatRp(r.hargaSaran)}</strong> agar Food Cost &le; ${r.targetFC}%.`;
  }
  if (r.laba <= 0) {
    return `Menu ini <strong>rugi / impas</strong> (HPP ${mgxFormatRp(r.hpp)} &ge; harga jual ${mgxFormatRp(r.harga)}). Naikkan harga minimal ke <strong>${mgxFormatRp(r.hargaSaran)}</strong> atau evaluasi resep segera.`;
  }
  if (r.status === 'sehat') {
    return `Margin <strong>${mgxPct(r.margin)}</strong> sudah memenuhi target (FC ${mgxPct(r.foodCost)} &le; ${r.targetFC}%). Pertahankan porsi dan dorong sebagai menu andalan penjualan.`;
  }
  return `FC <strong>${mgxPct(r.foodCost)}</strong> melewati target ${r.targetFC}%. Dua opsi keputusan: naikkan harga ke <strong>${mgxFormatRp(r.hargaSaran)}</strong> (margin jadi ${mgxPct(r.marginSaran)}), atau tekan HPP maksimal ke <strong>${mgxFormatRp(r.hppMaks)}</strong> (hemat <strong>${mgxFormatRp(r.hematHpp)}/porsi</strong>).`;
}

function renderMarginOtomatis(manualRefresh = false) {
  const listEl = document.getElementById('mgx-list');
  if (!listEl) return;

  const { rows: allRows, fromSalesFallback } = mgxAmbilSemuaMenu();
  const targetFC = mgxTargetFoodCost();
  mgxState.lastRows = allRows;

  mgxRenderKpi(allRows, targetFC);
  mgxUpdateFilterPills(allRows);

  const noteEl = document.getElementById('mgx-source-note');
  if (noteEl) {
    if (fromSalesFallback) {
      noteEl.hidden = false;
      noteEl.textContent = 'Catatan: Daftar master menu tidak ditemukan di database, data di atas diambil otomatis dari riwayat transaksi penjualan.';
    } else {
      noteEl.hidden = true;
    }
  }

  const query = mgxNormalisasiNama(document.getElementById('mgx-search')?.value || '');
  const sortMode = document.getElementById('mgx-sort')?.value || 'margin_asc';

  let filtered = allRows.filter(r => {
    if (mgxState.filter !== 'semua' && r.status !== mgxState.filter) return false;
    if (query && !mgxNormalisasiNama(r.nama).includes(query) && !mgxNormalisasiNama(r.kategori).includes(query)) return false;
    return true;
  });

  filtered.sort((a, b) => {
    switch (sortMode) {
      case 'margin_desc': return b.margin - a.margin;
      case 'laba_desc':   return b.laba - a.laba;
      case 'qty_desc':    return b.qtyTerjual - a.qtyTerjual || b.laba - a.laba;
      case 'harga_desc':  return b.harga - a.harga;
      default:            return a.margin - b.margin;
    }
  });

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="mgx-empty">${
      allRows.length === 0
        ? 'Belum ada data menu. Tambahkan menu di modul Produk/Resep atau lakukan transaksi di Kasir.'
        : 'Tidak ada menu yang cocok dengan filter atau pencarian.'
    }</div>`;
    if (manualRefresh) mgxNotif('Data margin menu diperbarui.', 'info', 'Margin Menu');
    return;
  }

  const tickPos = Math.min(98, Math.max(2, targetFC));
  listEl.innerHTML = filtered.map(r => {
    const keySafe = mgxEsc(String(r.key));
    const isOpen = mgxState.expandedKey === String(r.key);
    const barW = Math.min(100, Math.max(0, r.foodCost));
    const topBadge = r.isTopSeller ? `<span class="mgx-tag top">Terlaris</span>` : '';
    const terjualText = r.qtyTerjual > 0 ? ` &bull; Terjual ${r.qtyTerjual}x` : '';

    return `
      <div class="mgx-item ${isOpen ? 'expanded' : ''}">
        <button type="button" class="mgx-item-btn" data-mgx-key="${keySafe}" onclick="toggleDetailMarginMenu(this.dataset.mgxKey)">
          <span class="mgx-avatar ${r.status}">${mgxEsc(mgxInisial(r.nama))}</span>
          <div class="mgx-main">
            <div class="mgx-name-row">
              <span class="mgx-name">${mgxEsc(r.nama)}</span>
              <span class="mgx-tag ${r.status}">${r.statusLabel}</span>
              ${topBadge}
            </div>
            <div class="mgx-sub">HPP ${mgxFormatRp(r.hpp)} &bull; Laba ${mgxFormatRp(r.laba)}${terjualText}</div>
            <div class="mgx-bar-wrap">
              <div class="mgx-bar-track" title="Food Cost ${mgxPct(r.foodCost)} vs Target ${r.targetFC}%">
                <div class="mgx-bar-fill ${r.status}" style="width:${barW}%"></div>
                <span class="mgx-target-tick" style="left:${tickPos}%"></span>
              </div>
              <span class="mgx-fc-label">FC ${mgxPct(r.foodCost)}</span>
            </div>
          </div>
          <div class="mgx-right">
            <span class="mgx-price">${mgxFormatRp(r.harga)}</span>
            <span class="mgx-margin-pct ${r.status}">Margin ${mgxPct(r.margin)}</span>
          </div>
        </button>

        <div class="mgx-detail" ${isOpen ? '' : 'hidden'}>
          <div class="mgx-detail-grid">
            <div class="mgx-detail-cell"><span>Harga Jual</span><strong>${mgxFormatRp(r.harga)}</strong></div>
            <div class="mgx-detail-cell"><span>HPP / Porsi</span><strong>${mgxFormatRp(r.hpp)}</strong></div>
            <div class="mgx-detail-cell"><span>Laba / Porsi</span><strong>${mgxFormatRp(r.laba)}</strong></div>
            <div class="mgx-detail-cell"><span>Estimasi Omzet</span><strong>${mgxFormatRp(r.omzetTrx)}</strong></div>
          </div>
          <div class="mgx-bd-grid">
            <div class="mgx-bd-card bbb">
                <div class="mgx-bd-title">
                <span>BBB (Bahan Baku)</span>
                <span class="mgx-bd-total">${mgxFormatRp(r.bbb)}</span>
                </div>
                ${r.bbbItems && r.bbbItems.length
                ? `<ul class="mgx-bd-list">${r.bbbItems.map(it => `
                    <li class="mgx-bd-row">
                        <span class="mgx-bd-name">${mgxEsc(it.nama)}<small>${mgxEsc(it.detail)}</small></span>
                        <span class="mgx-bd-val">${mgxFormatRp(it.nilai)}</span>
                    </li>`).join('')}</ul>`
                : `<div class="mgx-bd-empty">Belum ada rincian bahan baku di resep.</div>`
                }
            </div>

            <div class="mgx-bd-card btkl">
                <div class="mgx-bd-title">
                <span>BTKL (Tenaga Kerja)</span>
                <span class="mgx-bd-total">${mgxFormatRp(r.btkl)}</span>
                </div>
                ${r.btklItems && r.btklItems.length
                ? `<ul class="mgx-bd-list">${r.btklItems.map(it => `
                    <li class="mgx-bd-row">
                        <span class="mgx-bd-name">${mgxEsc(it.nama)}<small>${mgxEsc(it.detail)}</small></span>
                        <span class="mgx-bd-val">${mgxFormatRp(it.nilai)}</span>
                    </li>`).join('')}</ul>`
                : `<div class="mgx-bd-empty">Belum ada data jumlah pegawai &amp; upah.</div>`
                }
            </div>

            <div class="mgx-bd-card bop">
                <div class="mgx-bd-title">
                <span>BOP (Overhead)</span>
                <span class="mgx-bd-total">${mgxFormatRp(r.bop)}</span>
                </div>
                ${r.bopItems && r.bopItems.length
                ? `<ul class="mgx-bd-list">${r.bopItems.map(it => `
                    <li class="mgx-bd-row">
                        <span class="mgx-bd-name">${mgxEsc(it.nama)}<small>${mgxEsc(it.detail)}</small></span>
                        <span class="mgx-bd-val">${mgxFormatRp(it.nilai)}</span>
                    </li>`).join('')}</ul>`
                : `<div class="mgx-bd-empty">Belum ada rincian gas, listrik, atau kemasan.</div>`
                }
            </div>
          </div>
          <div class="mgx-advice ${r.status}">${mgxBangunSaran(r)}</div>
        </div>
    `;
  }).join('');

  if (manualRefresh) mgxNotif(`Margin ${allRows.length} menu berhasil diperbarui.`, 'success', 'Margin Menu');
}

function setFilterMarginOtomatis(filter) {
  mgxState.filter = ['semua', 'kritis', 'waspada', 'sehat'].includes(filter) ? filter : 'semua';
  renderMarginOtomatis();
}

function toggleDetailMarginMenu(key) {
  const k = String(key ?? '');
  mgxState.expandedKey = mgxState.expandedKey === k ? null : k;
  renderMarginOtomatis();
}

function mgxCsvCell(val, isText = false) {
  let s = String(val ?? '');
  if (isText && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

function eksporMarginCSV() {
  const rows = mgxState.lastRows;
  if (!rows || rows.length === 0) {
    mgxNotif('Belum ada data margin menu untuk diekspor.', 'warning', 'Data Kosong');
    return;
  }

  const header = [
    'Nama Menu', 'Harga Jual (Rp)', 'HPP (Rp)', 'Laba/Porsi (Rp)',
    'Margin (%)', 'Food Cost (%)', 'Target FC (%)', 'Status',
    'Qty Terjual', 'Saran Harga Ideal (Rp)', 'Target HPP Maks (Rp)'
  ].map(h => mgxCsvCell(h, true)).join(';');

  const lines = rows.map(r => [
    mgxCsvCell(r.nama, true),
    r.harga,
    r.hpp,
    r.laba,
    r.margin.toFixed(1).replace('.', ','),
    r.foodCost.toFixed(1).replace('.', ','),
    r.targetFC.toFixed(1).replace('.', ','),
    mgxCsvCell(r.statusLabel, true),
    r.qtyTerjual,
    r.hargaSaran,
    r.hppMaks
  ].join(';'));

  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  const tgl = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  const blob = new Blob(['\uFEFF' + [header, ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ringkasan-margin-menu-${tgl}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  if (typeof catatAuditLog === 'function') {
    catatAuditLog('Ekspor Margin Menu', `Mengekspor CSV ringkasan margin (${rows.length} menu)`, 'info');
  }
  mgxNotif('Tabel margin menu (.csv) berhasil diunduh.', 'success', 'Ekspor Berhasil');
}

function mgxBukaShortcut(tujuan) {
  const kataKunci = tujuan === 'persediaan' ? ['persediaan', 'bahan', 'stok'] : ['laba rugi', 'labarugi', 'laporan'];
  const tombolList = Array.from(document.querySelectorAll('nav button, nav a, aside button, aside a, .sidebar button, .sidebar a, [data-tab], [data-page]'));

  const cocok = tombolList.find(el => {
    if (el.closest('#margin-otomatis-card')) return false;
    const teks = (el.textContent + ' ' + (el.dataset.tab || '') + ' ' + (el.dataset.page || '') + ' ' + (el.getAttribute('onclick') || '')).toLowerCase();
    return kataKunci.some(k => teks.includes(k));
  });

  if (cocok) {
    cocok.click();
  } else {
    mgxNotif(
      `Silakan buka menu ${tujuan === 'persediaan' ? 'Persediaan Bahan' : 'Laporan Laba Rugi'} dari navigasi samping.`,
      'info',
      'Pintasan Menu'
    );
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('mgx-list')) {
    renderMarginOtomatis();
  }
});

/* ===== SISTEM NOTIFIKASI & KONFIRMASI GLOBAL PREMIUM ===== */
(() => {
  const NTF_CONFIG = {
    success: {
      badge: 'Berhasil',
      title: 'Berhasil',
      duration: 4800,
      icon: `<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>`
    },
    error: {
      badge: 'Gagal',
      title: 'Terjadi Kesalahan',
      duration: 6800,
      icon: `<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`
    },
    warning: {
      badge: 'Peringatan',
      title: 'Perlu Perhatian',
      duration: 6000,
      icon: `<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`
    },
    info: {
      badge: 'Informasi',
      title: 'Info Sistem',
      duration: 4800,
      icon: `<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`
    }
  };

  const nativeAlert = typeof window.alert === 'function' ? window.alert.bind(window) : () => {};

  function normalisasiTipe(type) {
    const t = String(type || '').toLowerCase().trim();
    if (['success', 'ok', 'berhasil', 'sukses', 'hijau'].includes(t)) return 'success';
    if (['error', 'danger', 'err', 'gagal', 'merah'].includes(t)) return 'error';
    if (['warning', 'warn', 'peringatan', 'waspada', 'kuning'].includes(t)) return 'warning';
    return 'info';
  }

  function deteksiTipeDariTeks(msg, title = '') {
    const gabung = `${title} ${msg}`.toLowerCase();
    if (/(gagal|error|salah|ditolak|diblokir|tidak valid|nggak valid|gak valid|rugi|habis|minus)/.test(gabung)) return 'error';
    if (/(peringatan|waspada|kritis|wajib|harus|kosong|kurang|belum|periksa|hati-hati|dibatalkan)/.test(gabung)) return 'warning';
    if (/(berhasil|sukses|tersimpan|disimpan|ditambah|diperbarui|diubah|dihapus|selesai|diunduh|diekspor|tercatat|keluar akun|selamat datang)/.test(gabung)) return 'success';
    return 'info';
  }

  function pastikanStack() {
    let stack = document.getElementById('ntf-stack');
    if (!stack && document.body) {
      stack = document.createElement('div');
      stack.id = 'ntf-stack';
      stack.setAttribute('aria-label', 'Notifikasi aplikasi');
      document.body.appendChild(stack);
    }
    return stack;
  }

  function showNotifPremium(msg, type = '', title = '', options = null) {
    const pesan = msg instanceof Error ? msg.message : String(msg ?? '');
    const stack = pastikanStack();
    if (!stack) {
      nativeAlert(pesan);
      return null;
    }

    const key = type ? normalisasiTipe(type) : deteksiTipeDariTeks(pesan, title);
    const cfg = NTF_CONFIG[key];
    const judulFinal = title ? String(title) : cfg.title;
    const duration = typeof options === 'number'
      ? Math.max(1200, options)
      : (options && Number.isFinite(options.duration) ? Math.max(1200, options.duration) : cfg.duration);

    const dedupeKey = `${key}|${judulFinal}|${pesan}`;
    const existing = Array.from(stack.children).find(el => el.dataset.ntfKey === dedupeKey && !el.classList.contains('is-leaving'));
    if (existing && typeof existing._ntfBump === 'function') {
      existing._ntfBump(duration);
      return existing;
    }

    while (stack.children.length >= 4) {
      const oldest = stack.firstElementChild;
      if (oldest && typeof oldest._ntfDismiss === 'function') oldest._ntfDismiss();
      else if (oldest) oldest.remove();
    }

    const toast = document.createElement('div');
    toast.className = `ntf-toast ntf-${key}`;
    toast.dataset.ntfKey = dedupeKey;
    toast.setAttribute('role', key === 'error' || key === 'warning' ? 'alert' : 'status');
    toast.setAttribute('aria-live', key === 'error' || key === 'warning' ? 'assertive' : 'polite');

    const iconEl = document.createElement('div');
    iconEl.className = 'ntf-icon';
    iconEl.innerHTML = cfg.icon;

    const bodyEl = document.createElement('div');
    bodyEl.className = 'ntf-body';

    const metaEl = document.createElement('div');
    metaEl.className = 'ntf-meta';

    const badgeEl = document.createElement('span');
    badgeEl.className = 'ntf-badge';
    badgeEl.textContent = (options && options.badge) ? String(options.badge) : cfg.badge;

    const repeatEl = document.createElement('span');
    repeatEl.className = 'ntf-repeat';
    repeatEl.hidden = true;

    const timeEl = document.createElement('span');
    timeEl.className = 'ntf-time';
    timeEl.textContent = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

    metaEl.append(badgeEl, repeatEl, timeEl);

    const titleEl = document.createElement('h4');
    titleEl.className = 'ntf-title';
    titleEl.textContent = judulFinal;

    const msgEl = document.createElement('p');
    msgEl.className = 'ntf-message';
    msgEl.textContent = pesan;

    bodyEl.append(metaEl, titleEl, msgEl);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'ntf-close';
    closeBtn.setAttribute('aria-label', 'Tutup notifikasi');
    closeBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;

    const progressWrap = document.createElement('div');
    progressWrap.className = 'ntf-progress';
    const progressFill = document.createElement('div');
    progressFill.className = 'ntf-progress-fill';
    progressWrap.appendChild(progressFill);

    toast.append(iconEl, bodyEl, closeBtn, progressWrap);
    stack.appendChild(toast);

    let closed = false;
    let timerId = null;
    let remaining = duration;
    let startedAt = 0;
    let count = 1;

    const dismiss = () => {
      if (closed) return;
      closed = true;
      if (timerId) {
        clearTimeout(timerId);
        timerId = null;
      }
      toast.classList.remove('is-visible');
      toast.classList.add('is-leaving');
      setTimeout(() => toast.remove(), 260);
    };

    const resetAnimation = (ms) => {
      progressFill.style.animation = 'none';
      void progressFill.offsetWidth;
      progressFill.style.animation = `ntfCountdown ${ms}ms linear forwards`;
      progressFill.style.animationPlayState = 'running';
    };

    const startTimer = () => {
      if (closed) return;
      startedAt = Date.now();
      progressFill.style.animationPlayState = 'running';
      timerId = setTimeout(dismiss, remaining);
    };

    const pauseTimer = () => {
      if (closed || !timerId) return;
      clearTimeout(timerId);
      timerId = null;
      remaining = Math.max(0, remaining - (Date.now() - startedAt));
      progressFill.style.animationPlayState = 'paused';
    };

    toast._ntfDismiss = dismiss;
    toast._ntfBump = (ms) => {
      if (closed) return;
      count += 1;
      repeatEl.textContent = `${count}×`;
      repeatEl.hidden = false;
      timeEl.textContent = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      if (timerId) clearTimeout(timerId);
      remaining = ms;
      startedAt = Date.now();
      resetAnimation(ms);
      timerId = setTimeout(dismiss, ms);
      toast.classList.remove('is-pulse');
      void toast.offsetWidth;
      toast.classList.add('is-pulse');
    };

    closeBtn.addEventListener('click', dismiss);
    toast.addEventListener('mouseenter', pauseTimer);
    toast.addEventListener('mouseleave', startTimer);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        toast.classList.add('is-visible');
        resetAnimation(remaining);
        startTimer();
      });
    });

    return toast;
  }

  let activeConfirmDismiss = null;
  function konfirmasiPremium(opsiOrPesan, judulFallback = 'Konfirmasi Tindakan', tipeFallback = 'warning') {
    if (activeConfirmDismiss) activeConfirmDismiss(false);

    const cfgInput = (opsiOrPesan && typeof opsiOrPesan === 'object')
      ? opsiOrPesan
      : { message: String(opsiOrPesan ?? ''), title: judulFallback, type: tipeFallback };

    const key = normalisasiTipe(cfgInput.type || 'warning');
    const cfg = NTF_CONFIG[key];

    return new Promise(resolve => {
      const overlay = document.createElement('div');
      overlay.className = `ntf-modal-overlay ntf-${key}`;
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');

      const card = document.createElement('div');
      card.className = 'ntf-modal-card';

      const head = document.createElement('div');
      head.className = 'ntf-modal-head';

      const icon = document.createElement('div');
      icon.className = 'ntf-icon';
      icon.innerHTML = cfg.icon;

      const textWrap = document.createElement('div');
      textWrap.className = 'ntf-body';

      const titleEl = document.createElement('h3');
      titleEl.className = 'ntf-modal-title';
      titleEl.textContent = cfgInput.title || 'Konfirmasi Tindakan';

      const msgEl = document.createElement('p');
      msgEl.className = 'ntf-modal-msg';
      msgEl.textContent = cfgInput.message || 'Yakin mau lanjutin tindakan ini?';

      textWrap.append(titleEl, msgEl);
      head.append(icon, textWrap);

      const actions = document.createElement('div');
      actions.className = 'ntf-modal-actions';

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'ntf-modal-btn cancel';
      cancelBtn.textContent = cfgInput.cancelText || 'Batal';

      const okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.className = 'ntf-modal-btn confirm';
      okBtn.textContent = cfgInput.confirmText || 'Ya, Lanjutkan';

      actions.append(cancelBtn, okBtn);
      card.append(head, actions);
      overlay.appendChild(card);
      document.body.appendChild(overlay);

      let done = false;
      const close = (hasil) => {
        if (done) return;
        done = true;
        activeConfirmDismiss = null;
        document.removeEventListener('keydown', onKey);
        overlay.classList.remove('is-open');
        setTimeout(() => overlay.remove(), 220);
        resolve(Boolean(hasil));
      };

      const onKey = (e) => {
        if (e.key === 'Escape') close(false);
      };

      activeConfirmDismiss = close;
      cancelBtn.addEventListener('click', () => close(false));
      okBtn.addEventListener('click', () => close(true));
      overlay.addEventListener('click', e => {
        if (e.target === overlay) close(false);
      });
      document.addEventListener('keydown', onKey);

      requestAnimationFrame(() => {
        overlay.classList.add('is-open');
        okBtn.focus();
      });
    });
  }

  function pasangGlobalHook() {
    window.showNotifPremium = showNotifPremium;
    window.konfirmasiPremium = konfirmasiPremium;

    if (window.showNotif !== showNotifPremium) {
      window.showNotif = showNotifPremium;
    }

    ['showToast', 'tampilkanNotif', 'tampilNotif', 'showAlert', 'notify'].forEach(nama => {
      if (typeof window[nama] === 'function' && window[nama] !== showNotifPremium) {
        window[nama] = showNotifPremium;
      }
    });

    window.alert = (msg) => {
      showNotifPremium(msg, '', 'Pemberitahuan');
    };
  }

  pasangGlobalHook();
  document.addEventListener('DOMContentLoaded', pasangGlobalHook);
  window.addEventListener('load', pasangGlobalHook);
})();

const hppRincianState = { menuId: null, btkl: [], bop: [], dirty: false };

function tandaiBtklBopDiubah() {
  hppRincianState.dirty = true;
  sinkronPreviewBtklBop();
}

function hppAngka(val) {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function getBatchPorsiHpp() {
  const el = document.getElementById('btklbop-jumlah-produksi');
  return Math.max(1, parseInt(el?.value || '1', 10) || 1);
}

function getMenuAktifBtklBop() {
  if (typeof db === 'undefined' || !Array.isArray(db.menu) || !db.menu.length) return null;
  const selVal = document.getElementById('btklbop-menu-select')?.value;
  const idCari = selVal || hppRincianState.menuId;
  return db.menu.find(m => String(m.id) === String(idCari)) || null;
}

function bukaHalamanBiayaProduksi(btn, menuId = null) {
  const targetBtn = btn || document.getElementById('nav-biayaproduksi');
  if (typeof switchTab === 'function') switchTab('biayaproduksi', targetBtn);
  renderHalamanBtklBop(menuId);
}

function bukaBtklBopDariHpp() {
  const idMenu = document.getElementById('hpp-menu-id')?.value || null;
  bukaHalamanBiayaProduksi(document.getElementById('nav-biayaproduksi'), idMenu);
}

function bukaHppDariBtklBop() {
  const menuAktif = getMenuAktifBtklBop();
  if (menuAktif) {
    simpanRincianBtklBop(true);
  }
  if (typeof bukaHalamanHpp === 'function') {
    bukaHalamanHpp(document.getElementById('nav-resep'));
  }
  if (menuAktif && typeof pilihMenuUntukHpp === 'function') {
    pilihMenuUntukHpp(menuAktif.id);
  }
}

function renderHalamanBtklBop(preferredMenuId = null) {
  const sel = document.getElementById('btklbop-menu-select');
  const menus = (typeof db !== 'undefined' && Array.isArray(db.menu)) ? db.menu : [];

  if (sel) {
    if (!menus.length) {
      sel.innerHTML = `<option value="">-- Belum ada menu --</option>`;
      hppRincianState.menuId = null;
      hppRincianState.btkl = [];
      hppRincianState.bop = [];
      renderBarisBtklHpp();
      renderBarisBopHpp();
      sinkronPreviewBtklBop();
      renderTabelBtklBop();
      return;
    }

    sel.innerHTML = menus.map(m => {
      const tag = m.statusBiaya === 'belum_dinilai' ? ' (Belum Dinilai)' : '';
      return `<option value="${mgxEsc(m.id)}">${mgxEsc(m.nama)}${tag}</option>`;
    }).join('');

    const targetId = preferredMenuId ?? hppRincianState.menuId ?? menus[0].id;
    const valid = menus.find(m => String(m.id) === String(targetId)) || menus[0];
    sel.value = String(valid.id);
    pilihMenuBtklBop(valid.id);
  }

  renderTabelBtklBop();
}

function pilihMenuBtklBop(menuId) {
  const menus = (typeof db !== 'undefined' && Array.isArray(db.menu)) ? db.menu : [];
  const m = menus.find(item => String(item.id) === String(menuId));
  if (!m) return;

  hppRincianState.menuId = m.id;
  const sel = document.getElementById('btklbop-menu-select');
  if (sel && sel.value !== String(m.id)) sel.value = String(m.id);

  const porsiEl = document.getElementById('btklbop-jumlah-produksi');
  if (porsiEl) porsiEl.value = Math.max(1, parseInt(m.jumlahProduksi || m.porsiProduksi || 1, 10) || 1);

  hppRincianState.btkl = Array.isArray(m.btklList)
    ? m.btklList.map(t => ({
        nama: t.nama || t.posisi || '',
        jumlah: hppAngka(t.jumlah ?? t.pegawai ?? 1) || 1,
        upah: hppAngka(t.upah ?? t.nominal ?? 0)
      }))
    : [];

  hppRincianState.bop = Array.isArray(m.bopList)
    ? m.bopList.map(o => ({
        nama: o.nama || o.keterangan || '',
        nilai: hppAngka(o.nilai ?? o.nominal ?? o.biaya ?? 0)
      }))
    : [];

  hppRincianState.dirty = false;
  renderBarisBtklHpp();
  renderBarisBopHpp();
  sinkronPreviewBtklBop();
}

function tambahBarisBtklHpp(item = null) {
  hppRincianState.btkl.push({
    nama: item?.nama || item?.posisi || '',
    jumlah: hppAngka(item?.jumlah ?? item?.pegawai ?? 1) || 1,
    upah: hppAngka(item?.upah ?? item?.nominal ?? 0)
  });
  renderBarisBtklHpp();
  sinkronPreviewBtklBop();
}

function hapusBarisBtklHpp(idx) {
  hppRincianState.btkl.splice(idx, 1);
  renderBarisBtklHpp();
  sinkronPreviewBtklBop();
}

function updateSubtotalBtklRow(idx) {
  const row = hppRincianState.btkl[idx];
  const cell = document.getElementById(`btkl-subtotal-${idx}`);
  if (!row || !cell) return;
  cell.textContent = mgxFormatRp(hppAngka(row.jumlah) * hppAngka(row.upah));
}

function renderBarisBtklHpp() {
  const wrap = document.getElementById('hpp-btkl-rows');
  if (!wrap) return;
  if (!hppRincianState.btkl.length) {
    wrap.innerHTML = `<tr><td colspan="5" class="btklbop-empty-cell">Belum ada baris pegawai. Klik <strong>+ Pegawai</strong> untuk menambahkan.</td></tr>`;
    return;
  }
  wrap.innerHTML = hppRincianState.btkl.map((row, i) => {
    const subtotal = hppAngka(row.jumlah) * hppAngka(row.upah);
    return `
      <tr>
        <td>
          <input type="text" placeholder="Posisi (misal: Pekerja produksi 1)" value="${mgxEsc(row.nama)}"
            oninput="hppRincianState.btkl[${i}].nama=this.value;hppRincianState.dirty=true" />
        </td>
        <td>
          <input type="number" class="btklbop-num-input btklbop-center" min="1" step="1" placeholder="Org" value="${row.jumlah}"
            oninput="hppRincianState.btkl[${i}].jumlah=hppAngka(this.value)||1;updateSubtotalBtklRow(${i});tandaiBtklBopDiubah()" />
        </td>
        <td>
          <input type="number" class="btklbop-num-input text-right" min="0" step="100" placeholder="Upah/org" value="${row.upah}"
            oninput="hppRincianState.btkl[${i}].upah=hppAngka(this.value);updateSubtotalBtklRow(${i});tandaiBtklBopDiubah()" />
        </td>
        <td class="text-right btklbop-subtotal-cell" id="btkl-subtotal-${i}">${mgxFormatRp(subtotal)}</td>
        <td class="btklbop-center">
          <button type="button" class="hpp-dyn-del" onclick="hapusBarisBtklHpp(${i})" title="Hapus">✕</button>
        </td>
      </tr>
    `;
  }).join('');
}

function tambahBarisBopHpp(item = null) {
  hppRincianState.bop.push({
    nama: item?.nama || item?.keterangan || '',
    nilai: hppAngka(item?.nilai ?? item?.nominal ?? item?.biaya ?? 0)
  });
  renderBarisBopHpp();
  sinkronPreviewBtklBop();
}

function hapusBarisBopHpp(idx) {
  hppRincianState.bop.splice(idx, 1);
  renderBarisBopHpp();
  sinkronPreviewBtklBop();
}

function renderBarisBopHpp() {
  const wrap = document.getElementById('hpp-bop-rows');
  if (!wrap) return;
  if (!hppRincianState.bop.length) {
    wrap.innerHTML = `<tr><td colspan="3" class="btklbop-empty-cell">Belum ada baris BOP. Klik <strong>+ Biaya BOP</strong> untuk menambahkan.</td></tr>`;
    return;
  }
  wrap.innerHTML = hppRincianState.bop.map((row, i) => `
    <tr>
      <td>
        <input type="text" placeholder="Keterangan (misal: Gas LPG / Listrik)" value="${mgxEsc(row.nama)}"
          oninput="hppRincianState.bop[${i}].nama=this.value;hppRincianState.dirty=true" />
      </td>
      <td>
        <input type="number" class="btklbop-num-input text-right" min="0" step="100" placeholder="Biaya/batch" value="${row.nilai}"
          oninput="hppRincianState.bop[${i}].nilai=hppAngka(this.value);tandaiBtklBopDiubah()"/>
      </td>
      <td class="btklbop-center">
        <button type="button" class="hpp-dyn-del" onclick="hapusBarisBopHpp(${i})" title="Hapus">✕</button>
      </td>
    </tr>
  `).join('');
}

function sinkronTotalBtklKeFormHpp() { sinkronPreviewBtklBop(); }
function sinkronTotalBopKeFormHpp() { sinkronPreviewBtklBop(); }

function sinkronPreviewBtklBop() {
  const porsi = getBatchPorsiHpp();
  const totalBtklBatch = hppRincianState.btkl.reduce((s, r) => s + (hppAngka(r.jumlah) * hppAngka(r.upah)), 0);
  const totalBopBatch = hppRincianState.bop.reduce((s, r) => s + hppAngka(r.nilai), 0);
  const btklPorsi = Math.round(totalBtklBatch / porsi);
  const bopPorsi = Math.round(totalBopBatch / porsi);

  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setTxt('btkl-tfoot-total', mgxFormatRp(totalBtklBatch));
  setTxt('btkl-tfoot-porsi', `(${mgxFormatRp(btklPorsi)} / porsi)`);
  setTxt('bop-tfoot-total', mgxFormatRp(totalBopBatch));
  setTxt('bop-tfoot-porsi', `(${mgxFormatRp(bopPorsi)} / porsi)`);

  setTxt('btklbop-label-porsi', porsi);
  setTxt('btklbop-total-btkl-batch', mgxFormatRp(totalBtklBatch));
  setTxt('btklbop-btkl-porsi', `${mgxFormatRp(btklPorsi)} / porsi`);
  setTxt('btklbop-total-bop-batch', mgxFormatRp(totalBopBatch));
  setTxt('btklbop-bop-porsi', `${mgxFormatRp(bopPorsi)} / porsi`);
  setTxt('btklbop-total-konversi-porsi', `${mgxFormatRp(btklPorsi + bopPorsi)} / porsi`);
  setTxt('btklbop-total-konversi-batch', `Batch (${porsi} porsi): ${mgxFormatRp(totalBtklBatch + totalBopBatch)}`);
}

function simpanRincianBtklBop(silent = false) {
  const m = getMenuAktifBtklBop();
  if (!m) {
    if (!silent) mgxNotif('Pilih menu terlebih dahulu.', 'warning', 'Menu Belum Dipilih');
    return false;
  }

  const porsi = getBatchPorsiHpp();
  const btklListBersih = hppRincianState.btkl
    .filter(r => String(r.nama || '').trim() || hppAngka(r.upah) > 0)
    .map(r => {
      const jumlah = hppAngka(r.jumlah) || 1;
      const upah = hppAngka(r.upah);
      return { nama: String(r.nama || '').trim(), jumlah, upah, subtotal: jumlah * upah };
    });

  const bopListBersih = hppRincianState.bop
    .filter(r => String(r.nama || '').trim() || hppAngka(r.nilai) > 0)
    .map(r => ({ nama: String(r.nama || '').trim(), nilai: hppAngka(r.nilai) }));

  const totalBtklBatch = btklListBersih.reduce((s, r) => s + r.subtotal, 0);
  const totalBopBatch = bopListBersih.reduce((s, r) => s + r.nilai, 0);
  const btklPerPorsi = Math.round(totalBtklBatch / porsi);
  const bopPerPorsi = Math.round(totalBopBatch / porsi);
  const totalBBB = typeof hitungTotalBBBMenu === 'function' ? hitungTotalBBBMenu(m) : 0;

  m.btklList = btklListBersih;
  m.bopList = bopListBersih;
  m.btkl = btklPerPorsi;
  m.bop = bopPerPorsi;
  m.jumlahProduksi = porsi;
  m.porsiProduksi = porsi;
  m.hpp = totalBBB + btklPerPorsi + bopPerPorsi;
  m.btklBopDiatur = true;
  hppRincianState.btkl = btklListBersih.map(({ nama, jumlah, upah }) => ({ nama, jumlah, upah }));
  hppRincianState.bop = bopListBersih.map(({ nama, nilai }) => ({ nama, nilai }));
  renderBarisBtklHpp();
  renderBarisBopHpp();
  sinkronPreviewBtklBop();

  if (typeof catatAuditLog === 'function' && !silent) {
    catatAuditLog(
      'Simpan BTKL & BOP',
      'Input BTKL & BOP',
      `Menyimpan BTKL (${mgxFormatRp(btklPerPorsi)}/porsi) & BOP (${mgxFormatRp(bopPerPorsi)}/porsi) untuk "${m.nama}" (batch ${porsi} porsi)`,
      'success'
    );
  }

  if (typeof saveDB === 'function') saveDB();
  if (typeof renderMarginOtomatis === 'function') renderMarginOtomatis();
  m.btklBopDiatur = true;
  hppRincianState.dirty = false;
  hppRincianState.btkl = btklListBersih.map(({ nama, jumlah, upah }) => ({ nama, jumlah, upah }));
  hppRincianState.bop = bopListBersih.map(({ nama, nilai }) => ({ nama, nilai }));
  renderBarisBtklHpp();
  renderBarisBopHpp();
  sinkronPreviewBtklBop();

  if (typeof catatAuditLog === 'function' && !silent) {
    catatAuditLog(
      'Simpan BTKL & BOP',
      'Input BTKL & BOP',
      `Menyimpan BTKL (${mgxFormatRp(btklPerPorsi)}/porsi) & BOP (${mgxFormatRp(bopPerPorsi)}/porsi) untuk "${m.nama}" (batch ${porsi} porsi)`,
      'success'
    );
  }

  if (typeof hitungUlangSemuaHPP === 'function') hitungUlangSemuaHPP();
  if (typeof saveDB === 'function') saveDB();
  if (typeof renderKalkulasiHPP === 'function') renderKalkulasiHPP();
  if (typeof renderMarginOtomatis === 'function') renderMarginOtomatis();
  renderTabelBtklBop();

  if (!silent) {
    mgxNotif(
      `BTKL (${mgxFormatRp(btklPerPorsi)}/porsi) dan BOP (${mgxFormatRp(bopPerPorsi)}/porsi) untuk "${m.nama}" berhasil disimpan & disinkronkan ke Kalkulasi HPP.`,
      'success',
      'BTKL & BOP Tersimpan'
    );
  }
  return true;
}

function renderTabelBtklBop() {
  const tbody = document.getElementById('tabel-btklbop-menu');
  if (!tbody) return;
  const menus = (typeof db !== 'undefined' && Array.isArray(db.menu)) ? db.menu : [];

  if (!menus.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:18px;">Belum ada menu dari Bagian Operasional.</td></tr>`;
    return;
  }

  tbody.innerHTML = menus.map(m => {
    const porsi = Math.max(1, parseInt(m.jumlahProduksi || m.porsiProduksi || 1, 10) || 1);
    const btklPorsi = Math.max(0, Number(m.btkl) || 0);
    const bopPorsi = Math.max(0, Number(m.bop) || 0);
    const jmlBtkl = Array.isArray(m.btklList) ? m.btklList.length : 0;
    const jmlBop = Array.isArray(m.bopList) ? m.bopList.length : 0;
    const btklBatch = jmlBtkl
      ? m.btklList.reduce((s, r) => s + ((hppAngka(r.jumlah) || 1) * hppAngka(r.upah)), 0)
      : btklPorsi * porsi;
    const bopBatch = jmlBop
      ? m.bopList.reduce((s, r) => s + hppAngka(r.nilai), 0)
      : bopPorsi * porsi;

    return `
      <tr>
        <td>
          <strong>${mgxEsc(m.nama)}</strong>
          <div class="menu-batch-meta">Batch ${porsi} porsi • ${jmlBtkl} BTKL • ${jmlBop} BOP</div>
        </td>
        <td class="text-right">
          <div>${mgxFormatRp(btklPorsi)}<small class="btklbop-subval">/porsi</small></div>
          <small class="btklbop-subval">Batch ${mgxFormatRp(btklBatch)}</small>
        </td>
        <td class="text-right">
          <div>${mgxFormatRp(bopPorsi)}<small class="btklbop-subval">/porsi</small></div>
          <small class="btklbop-subval">Batch ${mgxFormatRp(bopBatch)}</small>
        </td>
        <td class="text-right"><strong>${mgxFormatRp(btklPorsi + bopPorsi)}</strong></td>
        <td class="text-right" style="white-space:nowrap;">
          <button type="button" class="btn btn-outline btn-sm" onclick="pilihMenuBtklBop(${JSON.stringify(m.id).replace(/"/g, '&quot;')})">Atur</button>
        </td>
      </tr>
    `;
  }).join('');
}