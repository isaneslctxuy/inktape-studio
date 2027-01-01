import test from 'node:test';
import assert from 'node:assert/strict';

import { getCurrentSolarTerm } from '../design-system/solar-terms.js';
import { parseMarketSeries, computeQuantAnalytics, niceTicks } from '../engine/quantMath.js';
import { CANVAS_RATIOS, renderInkTapeSvg } from '../engine/inkTapeRenderer.js';
import { INKTAPE_PRESETS } from '../engine/presets.js';

test('parseMarketSeries & computeQuantAnalytics calculate accurate return, drawdown, and Heckbert ticks', () => {
  const parsed = parseMarketSeries(INKTAPE_PRESETS.us_nvda.csv);
  assert.equal(parsed.points.length, 12);
  assert.equal(parsed.hasBenchmark, true);

  const stats = computeQuantAnalytics(parsed.points);
  assert.ok(stats.totalReturnPct > 45);
  assert.ok(stats.maxDrawdownPct < -10);
  assert.equal(stats.isUp, true);

  const ticks = niceTicks(110, 180, 5);
  assert.ok(ticks.ticks.length >= 4);
  assert.ok(ticks.min <= 110 && ticks.max >= 180);
});

test('renderInkTapeSvg produces valid NaN-free vector cards across all 3 platform ratios & both markets', () => {
  const term = getCurrentSolarTerm(new Date('2027-01-01T12:00:00Z'));
  const parsed = parseMarketSeries(INKTAPE_PRESETS.gold_macro.csv);
  const analytics = computeQuantAnalytics(parsed.points);

  for (const ratioId of Object.keys(CANVAS_RATIOS)) {
    for (const market of ['US', 'CN']) {
      const svg = renderInkTapeSvg({
        points: parsed.points,
        analytics,
        term,
        ratioId,
        themeId: 'dunhuang',
        market,
        title: '现货黄金 XAU',
        subtitle: '测试副标题',
        unit: '$',
        isPro: true,
      });
      assert.match(svg, /^<svg /);
      assert.match(svg, /#FBF9F4/);
      assert.ok(!svg.includes('NaN'));
      // Verify frozen market color semantics
      const expectedTrend = market === 'CN' ? '#823B2A' : '#2B463C';
      assert.ok(svg.includes(expectedTrend));
    }
  }
});
