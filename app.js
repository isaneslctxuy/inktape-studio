import { getCurrentSolarTerm } from './design-system/solar-terms.js';
import { createCreemLicenseClient } from './monetization/creem-license.js';
import { parseMarketSeries, computeQuantAnalytics } from './engine/quantMath.js';
import { CANVAS_RATIOS, renderInkTapeSvg } from './engine/inkTapeRenderer.js';
import { INKTAPE_PRESETS } from './engine/presets.js';

const CREEM_URL = 'https://www.creem.io/product/prod_3p92vDVMt5RP7h0wMFuADT';
const license = createCreemLicenseClient({
  product: 'inktape',
  checkoutUrl: CREEM_URL,
  instanceName: 'inktape-studio',
});

const term = getCurrentSolarTerm();
const $ = (id) => document.getElementById(id);

const state = {
  presetKey: 'us_nvda',
  ratioId: 'x_16_9',
  themeId: 'moyun',
  market: 'US',
  isPro: false,
  lastSvg: '',
};

function renderPresets() {
  const host = $('presetBar');
  host.innerHTML = '';
  for (const [k, p] of Object.entries(INKTAPE_PRESETS)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'p-btn' + (state.presetKey === k ? ' active' : '');
    b.textContent = p.label;
    b.onclick = () => loadPreset(k);
    host.appendChild(b);
  }
}

function renderRatioButtons() {
  const host = $('ratioRow');
  host.innerHTML = '';
  for (const r of Object.values(CANVAS_RATIOS)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'r-btn' + (state.ratioId === r.id ? ' active' : '');
    b.textContent = r.labelZh.split(' ')[0];
    b.title = r.labelZh;
    b.onclick = () => {
      state.ratioId = r.id;
      renderRatioButtons();
      renderChart();
    };
    host.appendChild(b);
  }
}

function loadPreset(key) {
  const p = INKTAPE_PRESETS[key];
  if (!p) return;
  state.presetKey = key;
  state.ratioId = p.ratioId;
  state.themeId = p.themeId;
  state.market = p.market;

  $('inpTitle').value = p.title;
  $('inpSub').value = p.subtitle;
  $('inpUnit').value = p.unit;
  $('inpSource').value = p.source;
  $('csvInput').value = p.csv;

  document.body.dataset.gfTheme = state.themeId;
  syncControls();
  renderChart();
}

function syncControls() {
  renderPresets();
  renderRatioButtons();
  $('btnMarketUs').classList.toggle('active', state.market === 'US');
  $('btnMarketCn').classList.toggle('active', state.market === 'CN');
  document.querySelectorAll('.th-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.theme === state.themeId);
  });
  $('btnActivate').textContent = state.isPro ? 'Pro 已激活' : '激活授权码';
  $('btnUpgrade').hidden = state.isPro;
  $('btnDlPng').textContent = state.isPro ? '导出 4K PNG' : '导出 4K PNG (Pro 无水印)';
}

function renderChart() {
  const parsed = parseMarketSeries($('csvInput').value);
  if (parsed.points.length < 2) {
    $('liveStats').textContent = '请至少输入 2 行有效 CSV 数据（日期,数值）';
    return;
  }
  const analytics = computeQuantAnalytics(parsed.points);
  const ratio = CANVAS_RATIOS[state.ratioId];
  const svg = renderInkTapeSvg({
    points: parsed.points,
    analytics,
    term,
    ratioId: state.ratioId,
    themeId: state.themeId,
    market: state.market,
    title: $('inpTitle').value.trim() || 'Macro Trend',
    subtitle: $('inpSub').value.trim(),
    unit: $('inpUnit').value.trim(),
    source: $('inpSource').value.trim(),
    handle: $('inpHandle').value.trim() || '@NB_forsure',
    sealText: $('inpSeal').value.trim() || '砚盘',
    showSma: $('chkSma').checked,
    showDrawdown: $('chkDd').checked,
    isPro: state.isPro,
  });

  state.lastSvg = svg;
  $('svgHost').innerHTML = svg;
  const sign = analytics.totalReturnPct >= 0 ? '+' : '';
  $('liveStats').textContent = `${parsed.points.length} 期 · 涨跌 ${sign}${analytics.totalReturnPct.toFixed(1)}% · 最大回撤 ${analytics.maxDrawdownPct.toFixed(1)}% · Sharpe ${analytics.sharpe.toFixed(2)} · ${ratio.width}×${ratio.height}`;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportPng4k() {
  if (!state.isPro) {
    $('licenseModal').hidden = false;
    $('modalMsg').textContent = '4K 无水印高清 PNG 属于 InkTape Studio Pro（$29 买断），请先激活授权码。';
    return;
  }
  const ratio = CANVAS_RATIOS[state.ratioId];
  const scale = 3;
  const img = new Image();
  const svgUrl = URL.createObjectURL(new Blob([state.lastSvg], { type: 'image/svg+xml;charset=utf-8' }));
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = ratio.width * scale;
    c.height = ratio.height * scale;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(svgUrl);
    c.toBlob((blob) => {
      if (blob) downloadBlob(blob, `inktape-${state.presetKey}-${state.ratioId}-4k.png`);
    }, 'image/png');
  };
  img.src = svgUrl;
}

async function init() {
  $('solarLine').textContent = `当令节气：${term.name} · ${term.phenology} · 五色观财经制图终端`;
  const saved = await license.getSaved();
  state.isPro = saved.active;

  $('btnMarketUs').onclick = () => { state.market = 'US'; syncControls(); renderChart(); };
  $('btnMarketCn').onclick = () => { state.market = 'CN'; syncControls(); renderChart(); };

  document.querySelectorAll('.th-btn').forEach((b) => {
    b.onclick = () => {
      state.themeId = b.dataset.theme;
      document.body.dataset.gfTheme = state.themeId;
      syncControls();
      renderChart();
    };
  });

  for (const id of ['inpTitle', 'inpSub', 'inpHandle', 'inpSeal', 'inpUnit', 'inpSource', 'csvInput']) {
    $(id).addEventListener('input', renderChart);
  }
  $('chkSma').addEventListener('change', renderChart);
  $('chkDd').addEventListener('change', renderChart);

  $('btnCopySvg').onclick = async () => {
    await navigator.clipboard?.writeText(state.lastSvg).catch(() => {});
    $('btnCopySvg').textContent = '已复制 ✓';
    setTimeout(() => { $('btnCopySvg').textContent = '复制 SVG'; }, 1200);
  };
  $('btnDlSvg').onclick = () => {
    downloadBlob(new Blob([state.lastSvg], { type: 'image/svg+xml;charset=utf-8' }), `inktape-${state.presetKey}-${state.ratioId}.svg`);
  };
  $('btnDlPng').onclick = exportPng4k;

  $('btnActivate').onclick = () => { $('licenseModal').hidden = false; $('modalMsg').textContent = ''; $('keyInput').focus(); };
  $('btnCloseModal').onclick = () => { $('licenseModal').hidden = true; };
  $('btnVerifyKey').onclick = async () => {
    $('modalMsg').textContent = '正在核验 Creem 授权码...';
    const res = await license.activate($('keyInput').value);
    if (res.valid) {
      state.isPro = true;
      $('modalMsg').textContent = 'Pro 永久版已激活！';
      syncControls();
      renderChart();
      setTimeout(() => { $('licenseModal').hidden = true; }, 700);
    } else {
      $('modalMsg').textContent = res.error;
    }
  };

  loadPreset('us_nvda');
}

init();
