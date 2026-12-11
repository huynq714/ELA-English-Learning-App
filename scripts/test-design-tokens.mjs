import assert from 'node:assert/strict';
import test from 'node:test';
import { colors, spacing, layout } from '../src/theme/tokens.ts';

function luminance(hex) {
  const channels = hex.slice(1).match(/../g).map(value => parseInt(value, 16) / 255)
    .map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
  return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
}
function contrast(a, b) {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + .05) / (values[1] + .05);
}

test('actual foreground/background pairs meet normal-text WCAG AA contrast', () => {
  const pairs = [
    ['ink', 'screen'], ['textSupporting', 'screen'], ['textSecondary', 'surface'], ['muted', 'screen'], ['muted', 'surface'],
    ['surface', 'primary'], ['surface', 'primaryPressed'], ['primary', 'primarySurface'], ['muted', 'primarySurface'],
    ['success', 'successSurface'], ['errorText', 'errorSurface'], ['warning', 'warningSurface'],
    ['mintInk', 'mintSurface'], ['peachInk', 'peachSurface'], ['blueInk', 'blueSurface'], ['roseInk', 'roseSurface'],
    ['textSupporting', 'disabledSurface'],
    ['onDeep', 'deepIndigo'], ['onDeepSecondary', 'deepIndigo'], ['accentLavender', 'deepIndigo'],
    ['successSurface', 'deepIndigo'], ['errorSurface', 'deepIndigo'],
    ['primaryStrong', 'primarySurface'], ['ink', 'accent'], ['primaryStrong', 'accent'],
    ['textSupporting', 'accentSurface'], ['accentStrong', 'accentSurface'], ['infoStrong', 'infoSurface'],
    ['onPrimary', 'primary'], ['onPrimarySecondary', 'primary'], ['ink', 'primaryLight'],
    ['ink', 'primarySurface'], ['muted', 'primarySurface'],
    ['error', 'screen'], ['error', 'surface'], ['surface', 'error'],
    ['errorText', 'primarySurface'],
    ['primary', 'surfaceSecondary'], ['primary', 'surface'], ['muted', 'surfaceSecondary'],
  ];
  const failing = pairs.filter(([foreground, background]) => contrast(colors[foreground], colors[background]) < 4.5)
    .map(([foreground, background]) => `${foreground} on ${background}: ${contrast(colors[foreground], colors[background]).toFixed(2)}:1`);
  assert.deepEqual(failing, []);
  for (const background of ['surface', 'screen']) {
    assert.ok(contrast(colors.controlBorder, colors[background]) >= 3, `control boundary on ${background}`);
  }
});
test('V4 brand and semantic tokens preserve the supplied identity contract', () => {
  const locked = {
    primary: '#4F46E5', primaryLight: '#818CF8', primarySurface: '#E8E7FF',
    primaryPressed: '#4338CA', primaryStrong: '#3730A3', accent: '#2DD4BF',
    accentSurface: '#CCFBF1', accentStrong: '#0F766E', background: '#F7F8FC',
    surface: '#FFFFFF', surfaceSecondary: '#F1F5F9', textPrimary: '#1E293B',
    textSecondary: '#64748B', border: '#E2E8F0', success: '#15803D',
    successSurface: '#DCFCE7', warning: '#B45309', warningSurface: '#FEF3C7',
    error: '#DC2626', errorSurface: '#FEE2E2', info: '#2563EB', infoSurface: '#DBEAFE',
  };
  for (const [name, value] of Object.entries(locked)) assert.equal(colors[name], value, name);
});
test('spacing respects the 4-point grid and interactive target baseline', () => {
  for (const value of Object.values(spacing)) assert.equal(value % 4, 0);
  assert.ok(layout.touchTarget >= 48);
});
