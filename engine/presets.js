/**
 * InkTape Studio — Real-World Financial & Macro Presets (US / Gold / Macro / CN)
 */
export const INKTAPE_PRESETS = {
  us_nvda: {
    label: '美股 · AI 算力龙头周期',
    ratioId: 'x_16_9',
    themeId: 'moyun',
    market: 'US',
    title: 'AI 算力龙头 vs 标普 500 相对强度复盘',
    subtitle: '周度收盘刻度 · 叠加均线与最大回撤阴影带（美股：黛绿涨 / 朱砂跌）',
    unit: '$',
    source: 'Market Close · Weekly',
    csv: `Date,NVDA,SPX_Norm,Note
2026-01,118.4,118.4,财报前蓄势
2026-02,126.2,120.1,
2026-03,134.8,122.0,
2026-04,121.5,119.2,关税扰动回撤
2026-05,114.9,117.8,
2026-06,128.6,121.5,
2026-07,142.3,124.8,推理需求放量
2026-08,148.0,126.1,
2026-09,139.2,125.0,
2026-10,154.6,128.4,
2026-11,168.5,131.2,新高突破
2026-12,176.2,133.8,年末收官`,
  },
  gold_macro: {
    label: '黄金 · 小红书 3:4 书卷卡',
    ratioId: 'xhs_3_4',
    themeId: 'dunhuang',
    market: 'US',
    title: '现货黄金 XAU 信用周期重估',
    subtitle: '避险溢价与央行购金趋势 · 敦煌氧化矿彩 3:4 竖版',
    unit: '$',
    source: 'COMEX Spot Monthly',
    csv: `Date,Gold,,Note
2025-Q1,2180,,破前高
2025-Q2,2330,,
2025-Q3,2580,,降息周期开启
2025-Q4,2645,,
2026-Q1,2890,,央行增持
2026-Q2,2760,,获利回吐
2026-Q3,3040,,突破三千关口
2026-Q4,3185,,高位换手`,
  },
  us10y_yield: {
    label: '宏观 · 美债 10Y 收益率',
    ratioId: 'x_16_9',
    themeId: 'qinglv',
    market: 'US',
    title: '美国 10 年期国债收益率与通胀预期',
    subtitle: '青绿千里江山矿彩 · 宏观利率中枢观察',
    unit: '%',
    source: 'FRED / US Treasury',
    csv: `Date,US10Y,US2Y,Note
Jan,4.58,4.24,通胀粘性
Feb,4.42,4.18,
Mar,4.31,4.05,
Apr,4.49,4.12,长端溢价抬升
May,4.36,3.98,
Jun,4.22,3.86,
Jul,4.08,3.74,就业降温
Aug,3.92,3.62,
Sep,3.85,3.58,首次降息落地
Oct,4.04,3.71,
Nov,4.12,3.79,
Dec,4.01,3.70,曲线陡峭化`,
  },
  cn_csi300: {
    label: 'A股 · 宽基均值回归（红涨绿跌）',
    ratioId: 'xhs_3_4',
    themeId: 'qingci',
    market: 'CN',
    title: '沪深 300 估值修复与量能周期',
    subtitle: '国内金融语义锁定：朱砂上涨 / 黛绿下跌 · 汝窑青瓷',
    unit: '',
    source: 'Index Monthly',
    csv: `Date,CSI300,,Note
2026-01,3520,,磨底缩量
2026-02,3610,,
2026-03,3580,,
2026-04,3460,,二次探底
2026-05,3690,,
2026-06,3820,,政策催化
2026-07,3780,,
2026-08,3950,,
2026-09,4180,,放量突破
2026-10,4060,,
2026-11,4210,,
2026-12,4340,,年末站稳`,
  },
};
