import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ACCENT_HEX,
  buildThemeVariables,
  extractDominantAccentFromPixels,
  getContrastRatio,
  hexToRgb,
  pickContrastingText,
  rgbToHex,
  rgbToHsl,
  hslToRgb,
} from './themeUtils';

test('hexToRgb and rgbToHex round-trip cleanly', () => {
  assert.deepEqual(hexToRgb('#c23370'), { r: 194, g: 51, b: 112 });
  assert.equal(rgbToHex({ r: 194, g: 51, b: 112 }), '#c23370');
});

test('rgbToHsl and hslToRgb preserve hue accurately', () => {
  const hsl = rgbToHsl({ r: 22, g: 124, b: 128 });
  assert.ok(hsl.h >= 175 && hsl.h <= 190);
  const back = hslToRgb(hsl);
  assert.ok(Math.abs(back.r - 22) <= 2);
  assert.ok(Math.abs(back.g - 124) <= 2);
  assert.ok(Math.abs(back.b - 128) <= 2);
});

test('extractDominantAccentFromPixels detects saturated teal dominant hue and skips grays', () => {
  // 8 teal pixels + 4 white/gray pixels
  const pixels: number[] = [];
  for (let i = 0; i < 8; i++) pixels.push(20, 150, 145, 255);
  for (let i = 0; i < 4; i++) pixels.push(240, 240, 240, 255);
  const hex = extractDominantAccentFromPixels(pixels);
  const hsl = rgbToHsl(hexToRgb(hex));
  assert.ok(hsl.h >= 165 && hsl.h <= 190, `Expected teal hue, got ${hsl.h}`);
  assert.ok(hsl.s >= 50, `Expected vibrant saturation, got ${hsl.s}`);
});

test('extractDominantAccentFromPixels falls back to default when image is neutral', () => {
  const grayPixels = [120, 120, 120, 255, 20, 20, 20, 255, 250, 250, 250, 255];
  assert.equal(extractDominantAccentFromPixels(grayPixels), DEFAULT_ACCENT_HEX);
});

test('pickContrastingText maintains strong WCAG AA contrast on dark and light accents', () => {
  const darkAccent = { r: 25, g: 55, b: 140 };
  const lightAccent = { r: 245, g: 225, b: 120 };
  assert.equal(pickContrastingText(darkAccent), '#ffffff');
  assert.equal(pickContrastingText(lightAccent), '#111315');
  assert.ok(getContrastRatio(darkAccent, hexToRgb('#ffffff')) >= 4.5);
  assert.ok(getContrastRatio(lightAccent, hexToRgb('#111315')) >= 4.5);
});

test('buildThemeVariables exposes required CSS custom properties for default, dark, and light modes', () => {
  const defaultVars = buildThemeVariables('dark', DEFAULT_ACCENT_HEX, false, false);
  const lightVars = buildThemeVariables('light', '#1d8a8a', true, true);
  const darkTintedVars = buildThemeVariables('dark', '#1d8a8a', true, true);

  for (const vars of [defaultVars, lightVars, darkTintedVars]) {
    assert.ok(vars['--bg-surface']);
    assert.ok(vars['--bg-card']);
    assert.ok(vars['--accent-color']);
    assert.ok(vars['--text-primary']);
    assert.ok(vars['--border-subtle']);
  }

  assert.equal(defaultVars['--accent-color'], '#c12d75');
  assert.equal(defaultVars['--bg-surface'], '#222323');
  assert.ok(defaultVars['--accent-gradient']);
  assert.notEqual(lightVars['--text-primary'], darkTintedVars['--text-primary']);
  assert.ok(
    getContrastRatio(hexToRgb(lightVars['--text-primary']), { r: 245, g: 246, b: 248 }) >= 4.5,
  );
  assert.ok(
    getContrastRatio(hexToRgb(darkTintedVars['--text-primary']), { r: 28, g: 30, b: 32 }) >= 4.5,
  );
});
