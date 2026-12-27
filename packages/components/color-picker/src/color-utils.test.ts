import { describe, expect, it } from 'vitest';
import {
  areColorsEqual,
  formatChannelAriaValueText,
  formatChannelInputValue,
  formatColor,
  getAreaBackground,
  getChannelBackground,
  getChannelThumbColor,
  getChannelValue,
  hsbToInternal,
  hslToInternal,
  parseChannelInputValue,
  parseColor,
  rgbToInternal,
  setAreaChannelValues,
  setChannelValue,
  snapChannelValue,
  toCssColor,
} from './color-utils';

describe('color-utils', () => {
  describe('parseColor', () => {
    it('parses 3, 4, 6, and 8 digit hex strings', () => {
      const hex3 = parseColor('#f80');
      expect(hex3).not.toBeNull();
      expect(hex3?.r).toBe(255);
      expect(hex3?.g).toBe(136);
      expect(hex3?.bl).toBe(0);
      expect(hex3?.a).toBe(1);

      const hex4 = parseColor('#f008');
      expect(hex4?.r).toBe(255);
      expect(hex4?.g).toBe(0);
      expect(hex4?.bl).toBe(0);
      expect(hex4?.a).toBeCloseTo(0.53, 2);

      const hex6 = parseColor('  #009DFD ');
      expect(hex6?.r).toBe(0);
      expect(hex6?.g).toBe(157);
      expect(hex6?.bl).toBe(253);
      expect(hex6?.a).toBe(1);

      const hex8 = parseColor('#009dfd80');
      expect(hex8?.r).toBe(0);
      expect(hex8?.g).toBe(157);
      expect(hex8?.bl).toBe(253);
      expect(hex8?.a).toBe(0.5);
    });

    it('parses rgb/rgba in comma and CSS Color 4 space/slash syntax', () => {
      const c1 = parseColor('rgb(0, 157, 253)');
      expect(c1?.r).toBe(0);
      expect(c1?.g).toBe(157);
      expect(c1?.bl).toBe(253);
      expect(c1?.a).toBe(1);

      const c2 = parseColor('rgba(255, 0, 0, 0.25)');
      expect(c2?.r).toBe(255);
      expect(c2?.a).toBe(0.25);

      const c3 = parseColor('rgb(100% 0% 50% / 40%)');
      expect(c3?.r).toBe(255);
      expect(c3?.g).toBe(0);
      expect(c3?.bl).toBe(128);
      expect(c3?.a).toBe(0.4);
    });

    it('parses hsl/hsla with angle units and alpha', () => {
      const c1 = parseColor('hsl(120, 100%, 50%)');
      expect(c1?.r).toBe(0);
      expect(c1?.g).toBe(255);
      expect(c1?.bl).toBe(0);
      expect(c1?.a).toBe(1);

      const c2 = parseColor('hsla(240deg 100% 50% / 0.5)');
      expect(c2?.r).toBe(0);
      expect(c2?.g).toBe(0);
      expect(c2?.bl).toBe(255);
      expect(c2?.a).toBe(0.5);

      const c3 = parseColor('hsl(0.5turn, 100%, 50%)');
      expect(Math.round(c3?.h ?? 0)).toBe(180);
      expect(c3?.r).toBe(0);
      expect(c3?.g).toBe(255);
      expect(c3?.bl).toBe(255);

      const c360 = parseColor('hsl(360, 100%, 50%)');
      expect(c360?.h).toBe(360);
      expect(c360?.r).toBe(255);
    });

    it('parses hsb/hsba and hsv/hsva aliases', () => {
      const c1 = parseColor('hsb(200, 100%, 100%)');
      expect(c1?.h).toBe(200);
      expect(c1?.sb).toBe(100);
      expect(c1?.b).toBe(100);
      expect(c1?.r).toBe(0);
      expect(c1?.g).toBe(170);
      expect(c1?.bl).toBe(255);

      const c2 = parseColor('hsva(0, 100%, 100%, 0.75)');
      expect(c2?.r).toBe(255);
      expect(c2?.g).toBe(0);
      expect(c2?.bl).toBe(0);
      expect(c2?.a).toBe(0.75);
    });

    it('returns null for invalid inputs', () => {
      expect(parseColor('')).toBeNull();
      expect(parseColor('not-a-color')).toBeNull();
      expect(parseColor('#12')).toBeNull();
      expect(parseColor('#12345')).toBeNull();
      expect(parseColor('#zzzzzz')).toBeNull();
      expect(parseColor('rgb(1, 2)')).toBeNull();
      expect(parseColor('hsl(10, 20%, 30% / 40% / 50%)')).toBeNull();
    });

    it('rejects overly long and unclosed whitespace inputs without backtracking', () => {
      const unclosedWhitespace = `rgb(${' '.repeat(50_000)}`;
      const start = performance.now();
      expect(parseColor(unclosedWhitespace)).toBeNull();
      expect(parseColor(`rgb(${' '.repeat(50_000)}1, 2, 3)`)).toBeNull();
      expect(parseColor(`#${'0'.repeat(300)}`)).toBeNull();
      expect(performance.now() - start).toBeLessThan(200);
    });
  });

  describe('formatColor & toCssColor', () => {
    it('formats opaque and translucent colors in all 4 formats', () => {
      const opaque = rgbToInternal(0, 157, 253, 1);
      expect(formatColor(opaque, 'hex')).toBe('#009dfd');
      expect(formatColor(opaque, 'rgb')).toBe('rgb(0, 157, 253)');
      expect(formatColor(opaque, 'hsl')).toBe('hsl(203, 100%, 50%)');
      expect(formatColor(opaque, 'hsb')).toBe('hsb(203, 100%, 99%)');
      expect(toCssColor(opaque, true)).toBe('rgb(0, 157, 253)');

      const translucent = rgbToInternal(0, 157, 253, 0.5);
      expect(formatColor(translucent, 'hex')).toBe('#009dfd80');
      expect(formatColor(translucent, 'rgb')).toBe('rgba(0, 157, 253, 0.5)');
      expect(formatColor(translucent, 'hsl')).toBe('hsla(203, 100%, 50%, 0.5)');
      expect(formatColor(translucent, 'hsb')).toBe('hsba(203, 100%, 99%, 0.5)');
      expect(toCssColor(translucent, true)).toBe('rgba(0, 157, 253, 0.5)');
      expect(toCssColor(translucent, false)).toBe('rgb(0, 157, 253)');
    });
  });

  describe('lossless hue and saturation preservation', () => {
    it('preserves hue and saturation when stepping brightness or lightness to 0 or 100', () => {
      const vividCyan = hsbToInternal(180, 75, 80, 1);
      const black = setChannelValue(vividCyan, 'brightness', 0, 'hsb');
      expect(black.r).toBe(0);
      expect(black.g).toBe(0);
      expect(black.bl).toBe(0);
      expect(black.h).toBe(180);
      expect(black.sb).toBe(75);
      expect(black.b).toBe(0);

      // Adjusting Hue while at black keeps hue for the area background and restores vivid color later
      const hueMoved = setChannelValue(black, 'hue', 240, 'hsb');
      expect(hueMoved.h).toBe(240);
      expect(hueMoved.sb).toBe(75);
      const restored = setChannelValue(hueMoved, 'brightness', 100, 'hsb');
      expect(restored.h).toBe(240);
      expect(restored.sb).toBe(75);
      expect(restored.b).toBe(100);

      const hslWhite = hslToInternal(300, 60, 100, 1);
      expect(hslWhite.h).toBe(300);
      expect(hslWhite.sl).toBe(60);
      expect(hslWhite.l).toBe(100);
    });

    it('updates both 2D channels atomically via setAreaChannelValues', () => {
      const start = hsbToInternal(210, 20, 30, 0.7);
      const next = setAreaChannelValues(start, 'saturation', 85, 'brightness', 65, 'hsb');
      expect(next.h).toBe(210);
      expect(next.sb).toBe(85);
      expect(next.b).toBe(65);
      expect(next.a).toBe(0.7);
    });
  });

  describe('channel inputs, equality, and CSS gradient helpers', () => {
    it('formats and parses channel inputs accurately', () => {
      const base = rgbToInternal(0, 157, 253, 0.5);
      expect(formatChannelInputValue(base, 'value', 'hex')).toBe('#009dfd80');
      expect(formatChannelInputValue(base, 'hex', 'hex')).toBe('#009dfd');
      expect(formatChannelInputValue(base, 'alpha', 'hex')).toBe('0.5');
      expect(formatChannelInputValue(base, 'red', 'rgb')).toBe('0');
      expect(formatChannelInputValue(base, 'blue', 'rgb')).toBe('253');

      // 6-digit hex input keeps existing alpha, 8-digit replaces it
      const hex6Update = parseChannelInputValue('ff0000', base, 'hex', 'hsb');
      expect(hex6Update?.r).toBe(255);
      expect(hex6Update?.a).toBe(0.5);

      const hex8Update = parseChannelInputValue('#00ff00ff', base, 'hex', 'hsb');
      expect(hex8Update?.g).toBe(255);
      expect(hex8Update?.a).toBe(1);

      const alphaPct = parseChannelInputValue('25%', base, 'alpha', 'hsb');
      expect(alphaPct?.a).toBe(0.25);

      expect(parseChannelInputValue('invalid', base, 'red', 'hsb')).toBeNull();
    });

    it('formats aria-valuetext and equality properly', () => {
      const color = hsbToInternal(120, 50, 75, 0.5);
      expect(formatChannelAriaValueText(color, 'hue')).toBe('120°');
      expect(formatChannelAriaValueText(color, 'saturation')).toBe('50%');
      expect(formatChannelAriaValueText(color, 'alpha')).toBe('50%');
      expect(formatChannelAriaValueText(color, 'red')).toBe(String(Math.round(color.r)));

      const reparsed = parseColor(formatColor(color, 'rgb'));
      expect(reparsed).not.toBeNull();
      if (reparsed) {
        expect(areColorsEqual(color, reparsed)).toBe(true);
      }
      expect(areColorsEqual(color, rgbToInternal(0, 0, 0, 1))).toBe(false);
    });

    it('snaps channel values cleanly with floating-point alpha step', () => {
      expect(snapChannelValue(0.30000000004, 0, 1, 0.01)).toBe(0.3);
      expect(snapChannelValue(1.5, 0, 1, 0.01)).toBe(1);
      expect(snapChannelValue(-5, 0, 100, 1)).toBe(0);
    });

    it('builds valid CSS gradient strings for Area and ChannelSlider', () => {
      const color = hsbToInternal(200, 100, 100, 0.5);
      expect(getAreaBackground(color, 'saturation', 'brightness', 'hsb')).toContain(
        'hsl(200, 100%, 50%)',
      );
      expect(getAreaBackground(color, 'saturation', 'lightness', 'hsl')).toContain('#808080');
      expect(getChannelBackground(color, 'hue', 'horizontal', 'hsb')).toContain('to right');
      expect(getChannelBackground(color, 'alpha', 'vertical', 'hsb')).toContain('to top');
      expect(getChannelThumbColor(color, 'hue')).toBe('hsl(200, 100%, 50%)');
      expect(getChannelThumbColor(color, 'alpha')).toContain('rgba(');
      expect(getChannelValue(color, 'saturation', 'hsb')).toBe(100);
    });
  });
});
