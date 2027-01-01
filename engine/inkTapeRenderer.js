/**
 * InkTape Studio — Multi-Ratio Five-Color Guofeng Financial Infographic Vector Renderer
 * Strictly enforces:
 *   - Frozen Xuan-paper (#FBF9F4) base + Song woodblock double border
 *   - Frozen Market Color Semantics: US (Jade Up #2B463C / Vermilion Down #823B2A) vs CN (Vermilion Up / Jade Down)
 *   - Multi-platform aspect ratios: X (1280x720), Xiaohongshu (900x1200), WeChat Cover (1175x500)
 */
import { niceTicks } from './quantMath.js';

export const CANVAS_RATIOS = Object.freeze({
  x_16_9:       { id: 'x_16_9',       labelZh: 'X / 推特 (16:9)',   labelEn: 'X / Twitter (16:9)', width: 1280, height: 720 },
  xhs_3_4:      { id: 'xhs_3_4',      labelZh: '小红书书卷 (3:4)',   labelEn: 'Portrait Card (3:4)', width: 900,  height: 1200 },
  wechat_cover: { id: 'wechat_cover', labelZh: '公众号封面 (2.35:1)', labelEn: 'Wide Banner (2.35:1)', width: 1175, height: 500 },
});

const MINERAL_THEMES = {
  moyun:    { accent: '#823B2A', secondary: '#789A90', gold: '#C2A066', mist: '#2B463C' },
  qinglv:   { accent: '#2F5D73', secondary: '#4E8270', gold: '#A57850', mist: '#2F5D73' },
  dunhuang: { accent: '#9A4530', secondary: '#3F6E7D', gold: '#C49A45', mist: '#9A4530' },
  qingci:   { accent: '#3E6A64', secondary: '#6C86A0', gold: '#B89A62', mist: '#3E6A64' },
};

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fmtNum(v, unit = '') {
  if (!Number.isFinite(v)) return '0';
  const abs = Math.abs(v);
  const s = abs >= 1000 ? v.toLocaleString('en-US', { maximumFractionDigits: 1 })
    : abs >= 10 ? v.toFixed(2)
      : v.toFixed(2);
  return unit === '$' ? `$${s}` : `${s}${unit}`;
}

function fmtSignedPct(v) {
  if (!Number.isFinite(v)) return '0.0%';
  return `${v >= 0 ? '+' : ''}${v.toFixed(1)}%`;
}

export function renderInkTapeSvg({
  points,
  analytics,
  term,
  ratioId = 'x_16_9',
  themeId = 'moyun',
  market = 'US',
  title = 'Macro Trend Review',
  subtitle = '',
  unit = '',
  source = 'Public Market Data',
  handle = '@NB_forsure',
  sealText = '砚盘',
  showSma = true,
  showDrawdown = true,
  isPro = false,
}) {
  const ratio = CANVAS_RATIOS[ratioId] || CANVAS_RATIOS.x_16_9;
  const pal = MINERAL_THEMES[themeId] || MINERAL_THEMES.moyun;
  const W = ratio.width;
  const H = ratio.height;
  const isPortrait = ratioId === 'xhs_3_4';
  const isBanner = ratioId === 'wechat_cover';

  // Frozen Financial Market Color Semantics (Five-Color Spec v2.5)
  const upColor = market === 'CN' ? '#823B2A' : '#2B463C';
  const downColor = market === 'CN' ? '#2B463C' : '#823B2A';
  const trendColor = analytics.isUp ? upColor : downColor;

  const padX = isPortrait ? 64 : 68;
  const frameInset = isBanner ? 24 : 34;

  // Layout geometry per aspect ratio
  const headerY = isBanner ? 74 : 96;
  const kpiY = isPortrait ? 276 : isBanner ? 168 : 196;
  const plotLeft = padX + 54;
  const plotRight = W - padX - 24;
  const plotTop = isPortrait ? 454 : isBanner ? 200 : 308;
  const plotBottom = isPortrait ? H - 220 : isBanner ? H - 84 : H - 118;
  const plotW = Math.max(200, plotRight - plotLeft);
  const plotH = Math.max(120, plotBottom - plotTop);

  const vals = points.map((p) => p.value);
  const benchVals = points.map((p) => p.bench).filter((v) => v !== null);
  const allVals = [...vals, ...benchVals];
  const tickInfo = niceTicks(Math.min(...allVals), Math.max(...allVals), isBanner ? 4 : 5);
  const ySpan = Math.max(1e-9, tickInfo.max - tickInfo.min);

  const xAt = (i) => plotLeft + (points.length <= 1 ? 0 : (i / (points.length - 1)) * plotW);
  const yAt = (v) => plotBottom - ((v - tickInfo.min) / ySpan) * plotH;

  // Build SVG paths
  const linePts = points.map((p, i) => `${xAt(i).toFixed(1)},${yAt(p.value).toFixed(1)}`);
  const mainLineD = linePts.length ? `M ${linePts.join(' L ')}` : '';
  const areaD = linePts.length
    ? `M ${xAt(0).toFixed(1)},${plotBottom.toFixed(1)} L ${linePts.join(' L ')} L ${xAt(points.length - 1).toFixed(1)},${plotBottom.toFixed(1)} Z`
    : '';

  // SMA Path
  let smaD = '';
  if (showSma && analytics.smaShort?.length) {
    const seg = [];
    analytics.smaShort.forEach((v, i) => {
      if (v !== null) seg.push(`${seg.length === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`);
    });
    smaD = seg.join(' ');
  }

  // Optional Benchmark Line
  let benchD = '';
  if (benchVals.length >= 2) {
    const seg = [];
    points.forEach((p, i) => {
      if (p.bench !== null) seg.push(`${seg.length === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)},${yAt(p.bench).toFixed(1)}`);
    });
    benchD = seg.join(' ');
  }

  // Y-axis gridlines & labels
  const gridSvg = tickInfo.ticks.map((tv) => {
    const y = yAt(tv);
    return `<line x1="${plotLeft}" y1="${y.toFixed(1)}" x2="${plotRight}" y2="${y.toFixed(1)}" stroke="#1A1C1A" stroke-opacity="0.08" stroke-dasharray="3,4"/>
    <text x="${plotLeft - 12}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#4A504C" font-family="PingFang SC,Microsoft YaHei,sans-serif" font-size="13">${esc(fmtNum(tv, unit))}</text>`;
  }).join('\n');

  // X-axis sparse labels (max 6)
  const stepX = Math.max(1, Math.ceil(points.length / (isPortrait ? 5 : 6)));
  const xLabelsSvg = points.map((p, i) => {
    if (i !== 0 && i !== points.length - 1 && i % stepX !== 0) return '';
    const x = xAt(i);
    return `<text x="${x.toFixed(1)}" y="${(plotBottom + 24).toFixed(1)}" text-anchor="middle" fill="#4A504C" font-family="PingFang SC,Microsoft YaHei,sans-serif" font-size="12.5">${esc(p.label)}</text>`;
  }).join('\n');

  // Max drawdown shaded band
  let ddBandSvg = '';
  if (showDrawdown && analytics.troughIdx > analytics.peakIdx && analytics.maxDrawdownPct < -1) {
    const x1 = xAt(analytics.peakIdx);
    const x2 = xAt(analytics.troughIdx);
    ddBandSvg = `<rect x="${x1.toFixed(1)}" y="${plotTop}" width="${Math.max(4, x2 - x1).toFixed(1)}" height="${plotH}" fill="${downColor}" fill-opacity="0.075"/>
    <text x="${((x1 + x2) / 2).toFixed(1)}" y="${plotTop + 18}" text-anchor="middle" fill="${downColor}" font-family="PingFang SC,Microsoft YaHei,sans-serif" font-size="12" font-weight="600">DD ${analytics.maxDrawdownPct.toFixed(1)}%</text>`;
  }

  // Event callout markers
  const notesSvg = points.map((p, i) => {
    if (!p.note) return '';
    const cx = xAt(i);
    const cy = yAt(p.value);
    const above = cy > plotTop + 44;
    const ty = above ? cy - 16 : cy + 24;
    return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4.5" fill="#FBF9F4" stroke="${pal.accent}" stroke-width="2"/>
    <text x="${cx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" fill="#1A1C1A" stroke="#FBF9F4" stroke-width="4" stroke-linejoin="round" paint-order="stroke" font-family="Noto Serif SC,Microsoft YaHei,sans-serif" font-size="12.5" font-weight="600">${esc(p.note.slice(0, 14))}</text>`;
  }).join('\n');

  // End-point callout dot
  const lastPt = points[points.length - 1];
  const lastSvg = lastPt
    ? `<circle cx="${xAt(points.length - 1).toFixed(1)}" cy="${yAt(lastPt.value).toFixed(1)}" r="5" fill="${trendColor}" stroke="#FBF9F4" stroke-width="2"/>`
    : '';

  // KPI strip (hidden on ultra-compact 2.35:1 WeChat cover to preserve >= 40% whitespace)
  const kpiSvg = isBanner
    ? `<text x="${W - padX}" y="${headerY + 28}" text-anchor="end" fill="${trendColor}" font-family="Noto Serif SC,Georgia,serif" font-size="38" font-weight="700">${esc(fmtSignedPct(analytics.totalReturnPct))}</text>`
    : (() => {
        const cardW = isPortrait ? 242 : 264;
        const gap = isPortrait ? 22 : 24;
        const items = [
          { k: '最新刻度 / LATEST', v: fmtNum(analytics.endVal, unit), c: '#1A1C1A' },
          { k: '区间涨跌 / RETURN', v: fmtSignedPct(analytics.totalReturnPct), c: trendColor, dogear: true },
          { k: '最大回撤 / MAX DD', v: `${analytics.maxDrawdownPct.toFixed(1)}%`, c: downColor },
        ];
        if (!isPortrait) {
          items.push({ k: '夏普比率 / SHARPE', v: analytics.sharpe.toFixed(2), c: pal.accent });
        }
        return items.map((it, idx) => {
          const x = padX + idx * (cardW + gap);
          const dg = it.dogear ? `<polygon points="${x + cardW - 12},${kpiY} ${x + cardW},${kpiY} ${x + cardW},${kpiY + 12}" fill="${trendColor}"/>` : '';
          return `<rect x="${x}" y="${kpiY}" width="${cardW}" height="${isPortrait ? 124 : 84}" rx="5" fill="#F4F1EB" stroke="#1A1C1A" stroke-opacity="0.09"/>
          ${dg}
          <text x="${x + 18}" y="${kpiY + 28}" fill="#4A504C" font-family="PingFang SC,Microsoft YaHei,sans-serif" font-size="12.5" letter-spacing="0.5">${esc(it.k)}</text>
          <text x="${x + 18}" y="${kpiY + (isPortrait ? 82 : 66)}" fill="${it.c}" font-family="Noto Serif SC,Georgia,serif" font-size="${isPortrait ? 36 : 30}" font-weight="700">${esc(it.v)}</text>`;
        }).join('\n');
      })();

  // Portrait poetic epigraph footer block
  const portraitNoteSvg = isPortrait
    ? `<rect x="${padX}" y="${H - 168}" width="${W - padX * 2}" height="68" rx="4" fill="#F4F1EB" stroke="#1A1C1A" stroke-opacity="0.08"/>
    <rect x="${padX}" y="${H - 168}" width="4" height="68" fill="${pal.accent}"/>
    <text x="${padX + 20}" y="${H - 138}" fill="#4A504C" font-family="PingFang SC,Microsoft YaHei,sans-serif" font-size="13">${esc(term.name)} · ${esc(term.phenology)}</text>
    <text x="${padX + 20}" y="${H - 114}" fill="#1A1C1A" font-family="Noto Serif SC,Songti SC,serif" font-size="17">${esc(term.poeticZh)}</text>`
    : '';

  const watermark = isPro
    ? `<text x="${W - padX}" y="${H - (isBanner ? 38 : 56)}" text-anchor="end" fill="#4A504C" font-family="PingFang SC,sans-serif" font-size="13">${esc(handle)} · ${esc(source)}</text>`
    : `<text x="${W - padX}" y="${H - (isBanner ? 38 : 56)}" text-anchor="end" fill="#4A504C" fill-opacity="0.72" font-family="PingFang SC,sans-serif" font-size="13">${esc(handle)} · Crafted with InkTape Studio</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(title)}">
  <defs>
    <filter id="xuanNoise">
      <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
    </filter>
    <linearGradient id="areaWash" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${trendColor}" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="${trendColor}" stop-opacity="0.01"/>
    </linearGradient>
  </defs>

  <!-- Xuan Paper Base (#FBF9F4) -->
  <rect width="${W}" height="${H}" fill="#FBF9F4"/>
  <rect width="${W}" height="${H}" filter="url(#xuanNoise)" opacity="0.042"/>

  <!-- Subtle Distant Ink Ridge -->
  <path d="M0,${H} L0,${H - 96} Q${W * 0.25},${H - 165} ${W * 0.52},${H - 108} T${W},${H - 122} L${W},${H} Z" fill="${pal.mist}" fill-opacity="0.055"/>

  <!-- Song Woodblock Double Rule Border -->
  <rect x="${frameInset}" y="${frameInset}" width="${W - frameInset * 2}" height="${H - frameInset * 2}" fill="none" stroke="#1A1C1A" stroke-opacity="0.24" stroke-width="1.8"/>
  <rect x="${frameInset + 7}" y="${frameInset + 7}" width="${W - (frameInset + 7) * 2}" height="${H - (frameInset + 7) * 2}" fill="none" stroke="#1A1C1A" stroke-opacity="0.10" stroke-width="0.9"/>

  <!-- Brand Baiwen Seal + Title -->
  <rect x="${padX}" y="${headerY - 22}" width="54" height="28" rx="2" fill="#823B2A"/>
  <text x="${padX + 27}" y="${headerY - 3}" text-anchor="middle" fill="#FBF9F4" font-family="Noto Serif SC,Songti SC,SimSun,serif" font-size="14" font-weight="700" letter-spacing="2">${esc(sealText.slice(0, 2))}</text>
  <text x="${padX + 68}" y="${headerY - 3}" fill="#4A504C" font-family="PingFang SC,Microsoft YaHei,sans-serif" font-size="13.5">${esc(market === 'CN' ? '国内语义 · 红涨绿跌' : 'US Market · Jade Up / Vermilion Down')} · ${esc(term.name)}</text>

  <text x="${padX}" y="${headerY + (isBanner ? 34 : 44)}" fill="#1A1C1A" font-family="Noto Serif SC,Songti SC,SimSun,serif" font-size="${isBanner ? 30 : isPortrait ? 38 : 34}" font-weight="700" letter-spacing="1">${esc(title)}</text>
  ${subtitle && !isBanner ? `<text x="${padX}" y="${headerY + 76}" fill="#4A504C" font-family="PingFang SC,Microsoft YaHei,sans-serif" font-size="15.5">${esc(subtitle)}</text>` : ''}

  <!-- Top-right Zhuwen Seasonal Chop Seal -->
  ${!isBanner ? `<rect x="${W - padX - 46}" y="${headerY - 24}" width="46" height="46" rx="2" fill="none" stroke="#823B2A" stroke-width="1.6"/>
  <text x="${W - padX - 23}" y="${headerY + 6}" text-anchor="middle" fill="#823B2A" font-family="Noto Serif SC,Songti SC,SimSun,serif" font-size="16" font-weight="700">${esc(term.name)}</text>` : ''}

  <!-- KPI Cards -->
  ${kpiSvg}

  <!-- Chart Plot Frame -->
  ${ddBandSvg}
  ${gridSvg}
  <line x1="${plotLeft}" y1="${plotBottom}" x2="${plotRight}" y2="${plotBottom}" stroke="#1A1C1A" stroke-opacity="0.22" stroke-width="1.2"/>
  ${xLabelsSvg}

  <!-- Ink Area & Curve -->
  <path d="${areaD}" fill="url(#areaWash)"/>
  ${benchD ? `<path d="${benchD}" fill="none" stroke="${pal.secondary}" stroke-width="2" stroke-dasharray="6,5" stroke-opacity="0.82"/>` : ''}
  ${smaD ? `<path d="${smaD}" fill="none" stroke="${pal.gold}" stroke-width="2" stroke-opacity="0.9"/>` : ''}
  <path d="${mainLineD}" fill="none" stroke="${trendColor}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
  ${notesSvg}
  ${lastSvg}

  <!-- Legend -->
  <g transform="translate(${plotLeft}, ${plotTop - 16})">
    <line x1="0" y1="0" x2="18" y2="0" stroke="${trendColor}" stroke-width="3"/>
    <text x="24" y="4" fill="#1A1C1A" font-family="PingFang SC,sans-serif" font-size="12.5" font-weight="600">主曲线</text>
    ${showSma ? `<line x1="86" y1="0" x2="104" y2="0" stroke="${pal.gold}" stroke-width="2"/><text x="110" y="4" fill="#4A504C" font-family="PingFang SC,sans-serif" font-size="12.5">SMA-${analytics.smaWindow || 5}</text>` : ''}
    ${benchD ? `<line x1="184" y1="0" x2="202" y2="0" stroke="${pal.secondary}" stroke-width="2" stroke-dasharray="5,4"/><text x="208" y="4" fill="#4A504C" font-family="PingFang SC,sans-serif" font-size="12.5">基准对照</text>` : ''}
  </g>

  ${portraitNoteSvg}

  <!-- Colophon -->
  <text x="${padX}" y="${H - (isBanner ? 38 : 56)}" fill="#4A504C" font-family="Noto Serif SC,Songti SC,serif" font-size="14" letter-spacing="3">墨分五色 · 数据有度</text>
  ${watermark}
</svg>`;
}
