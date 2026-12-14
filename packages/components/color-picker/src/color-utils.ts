import { clamp } from '@leve-ui/utils';

/** Supported string serialization formats for `ColorPicker`. */
export type ColorFormat = 'hex' | 'rgb' | 'hsl' | 'hsb';

/** Individual numeric channels editable by `ChannelSlider`, `Area`, or `ChannelInput`. */
export type ColorChannel =
  | 'hue'
  | 'saturation'
  | 'brightness'
  | 'lightness'
  | 'red'
  | 'green'
  | 'blue'
  | 'alpha';

/** Channel modes accepted by `ColorPicker.ChannelInput`. */
export type ColorInputChannel =
  | 'hue'
  | 'saturation'
  | 'brightness'
  | 'lightness'
  | 'red'
  | 'green'
  | 'blue'
  | 'alpha'
  | 'hex'
  | 'value';

/** Color space used to interpret `saturation` and 2D/1D channel operations. */
export type ColorSpace = 'hsb' | 'hsl';

/** Lossless internal color state storing synchronized HSB, HSL, RGB, and Alpha channels. */
export interface InternalColor {
  /** Hue in degrees (`0`–`360`). */
  h: number;
  /** Saturation in HSB/HSV (`0`–`100`). */
  sb: number;
  /** Brightness / Value in HSB/HSV (`0`–`100`). */
  b: number;
  /** Saturation in HSL (`0`–`100`). */
  sl: number;
  /** Lightness in HSL (`0`–`100`). */
  l: number;
  /** Red channel (`0`–`255`). */
  r: number;
  /** Green channel (`0`–`255`). */
  g: number;
  /** Blue channel (`0`–`255`). */
  bl: number;
  /** Alpha opacity (`0`–`1`). */
  a: number;
}

/** Bounds and stepping metadata for a numeric color channel. */
export interface ChannelRange {
  min: number;
  max: number;
  step: number;
  largeStep: number;
}

const CHANNEL_RANGES: Record<ColorChannel, ChannelRange> = {
  hue: { min: 0, max: 360, step: 1, largeStep: 10 },
  saturation: { min: 0, max: 100, step: 1, largeStep: 10 },
  brightness: { min: 0, max: 100, step: 1, largeStep: 10 },
  lightness: { min: 0, max: 100, step: 1, largeStep: 10 },
  red: { min: 0, max: 255, step: 1, largeStep: 10 },
  green: { min: 0, max: 255, step: 1, largeStep: 10 },
  blue: { min: 0, max: 255, step: 1, largeStep: 10 },
  alpha: { min: 0, max: 1, step: 0.01, largeStep: 0.1 },
};

const CHANNEL_LABELS: Record<ColorInputChannel, string> = {
  hue: 'Hue',
  saturation: 'Saturation',
  brightness: 'Brightness',
  lightness: 'Lightness',
  red: 'Red',
  green: 'Green',
  blue: 'Blue',
  alpha: 'Alpha',
  hex: 'Hex',
  value: 'Color',
};

/** Returns the default bounds and step increments for a numeric channel. */
export function getChannelRange(channel: ColorChannel): ChannelRange {
  return CHANNEL_RANGES[channel];
}

/** Returns a human-readable English label for a channel (used as fallback `aria-label`). */
export function getChannelLabel(channel: ColorInputChannel): string {
  return CHANNEL_LABELS[channel];
}

function getDecimalPlaces(num: number): number {
  const str = String(num);
  if (str.includes('e-')) {
    const [base, exp] = str.split('e-');
    const baseDecimals = base.includes('.') ? base.split('.')[1].length : 0;
    return baseDecimals + Number(exp);
  }
  const parts = str.split('.');
  return parts[1] ? parts[1].length : 0;
}

function roundToPrecision(value: number, step: number): number {
  const decimals = getDecimalPlaces(step);
  if (decimals === 0) return Math.round(value);
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/** Clamps and snaps a raw numeric value to the channel step precision. */
export function snapChannelValue(raw: number, min: number, max: number, step: number): number {
  const safeStep = step > 0 ? step : 1;
  const clamped = clamp(raw, min, max);
  const steps = Math.round((clamped - min) / safeStep);
  const snapped = roundToPrecision(min + steps * safeStep, safeStep);
  if (snapped > max) {
    const maxSteps = Math.floor((max - min) / safeStep);
    return roundToPrecision(min + maxSteps * safeStep, safeStep);
  }
  return Math.max(min, snapped);
}

function roundAlpha(alpha: number): number {
  return Math.round(clamp(alpha, 0, 1) * 100) / 100;
}

function normalizeHue(rawHue: number): number {
  if (!Number.isFinite(rawHue)) return 0;
  if (rawHue === 360) return 360;
  return ((rawHue % 360) + 360) % 360;
}

/** Converts sRGB channels (`0`–`255`) and alpha (`0`–`1`) into an `InternalColor`. */
export function rgbToInternal(
  r: number,
  g: number,
  bl: number,
  a = 1,
  prev?: InternalColor,
): InternalColor {
  const red = Math.round(clamp(r, 0, 255));
  const green = Math.round(clamp(g, 0, 255));
  const blue = Math.round(clamp(bl, 0, 255));
  const alpha = roundAlpha(a);

  const rn = red / 255;
  const gn = green / 255;
  const bn = blue / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;

  let h = prev?.h ?? 0;
  if (d > 0) {
    if (max === rn) {
      h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
    } else if (max === gn) {
      h = ((bn - rn) / d + 2) * 60;
    } else {
      h = ((rn - gn) / d + 4) * 60;
    }
  }

  const b = max * 100;
  const sb = max === 0 ? (prev?.sb ?? 0) : (d / max) * 100;
  const l = ((max + min) / 2) * 100;
  const sl =
    d === 0
      ? l === 0 || l === 100
        ? (prev?.sl ?? 0)
        : 0
      : (d / (1 - Math.abs(2 * (l / 100) - 1))) * 100;

  return { h, sb, b, sl, l, r: red, g: green, bl: blue, a: alpha };
}

function hsbChannel(n: number, hMod: number, s: number, v: number): number {
  const k = (n + hMod / 60) % 6;
  return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
}

function hslChannel(n: number, hMod: number, ln: number, amp: number): number {
  const k = (n + hMod / 30) % 12;
  return ln - amp * Math.max(-1, Math.min(k - 3, 9 - k, 1));
}

/** Converts HSB/HSV channels and alpha into an `InternalColor` while preserving hue/saturation across edge cases. */
export function hsbToInternal(
  h: number,
  sb: number,
  b: number,
  a = 1,
  prev?: InternalColor,
): InternalColor {
  const hue = clamp(h, 0, 360);
  const satB = clamp(sb, 0, 100);
  const bright = clamp(b, 0, 100);
  const alpha = roundAlpha(a);

  const s = satB / 100;
  const v = bright / 100;
  const hMod = ((hue % 360) + 360) % 360;

  const r = Math.round(hsbChannel(5, hMod, s, v) * 255);
  const g = Math.round(hsbChannel(3, hMod, s, v) * 255);
  const bl = Math.round(hsbChannel(1, hMod, s, v) * 255);

  const l = bright * (1 - satB / 200);
  const sl =
    l === 0 || l === 100 ? (prev?.sl ?? satB) : ((bright - l) / Math.min(l, 100 - l)) * 100;

  return { h: hue, sb: satB, b: bright, sl, l, r, g, bl, a: alpha };
}

/** Converts HSL channels and alpha into an `InternalColor` while preserving hue/saturation across edge cases. */
export function hslToInternal(
  h: number,
  sl: number,
  l: number,
  a = 1,
  prev?: InternalColor,
): InternalColor {
  const hue = clamp(h, 0, 360);
  const satL = clamp(sl, 0, 100);
  const light = clamp(l, 0, 100);
  const alpha = roundAlpha(a);

  const s = satL / 100;
  const ln = light / 100;
  const hMod = ((hue % 360) + 360) % 360;
  const amp = s * Math.min(ln, 1 - ln);

  const r = Math.round(hslChannel(0, hMod, ln, amp) * 255);
  const g = Math.round(hslChannel(8, hMod, ln, amp) * 255);
  const bl = Math.round(hslChannel(4, hMod, ln, amp) * 255);

  const b = light + (satL / 100) * Math.min(light, 100 - light);
  const sb = b === 0 ? (prev?.sb ?? satL) : 200 * (1 - light / b);

  return { h: hue, sb, b, sl: satL, l: light, r, g, bl, a: alpha };
}

function parsePercentageOrNumber(token: string, maxIfPercent: number): number | null {
  const trimmed = token.trim();
  if (!trimmed) return null;
  if (trimmed.endsWith('%')) {
    const n = Number(trimmed.slice(0, -1));
    return Number.isFinite(n) ? (n / 100) * maxIfPercent : null;
  }
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

function parseHueToken(token: string): number | null {
  const trimmed = token.trim().toLowerCase();
  if (!trimmed) return null;
  if (trimmed.endsWith('deg')) {
    const n = Number(trimmed.slice(0, -3));
    return Number.isFinite(n) ? normalizeHue(n) : null;
  }
  if (trimmed.endsWith('turn')) {
    const n = Number(trimmed.slice(0, -4));
    return Number.isFinite(n) ? normalizeHue(n * 360) : null;
  }
  if (trimmed.endsWith('rad')) {
    const n = Number(trimmed.slice(0, -3));
    return Number.isFinite(n) ? normalizeHue((n * 180) / Math.PI) : null;
  }
  if (trimmed.endsWith('grad')) {
    const n = Number(trimmed.slice(0, -4));
    return Number.isFinite(n) ? normalizeHue(n * 0.9) : null;
  }
  const n = Number(trimmed);
  return Number.isFinite(n) ? normalizeHue(n) : null;
}

function splitFunctionArgs(body: string): { parts: string[]; alphaToken?: string } | null {
  const slashParts = body.split('/');
  if (slashParts.length > 2) return null;
  const main = slashParts[0].trim();
  const alphaToken = slashParts[1]?.trim();
  if (slashParts.length === 2 && !alphaToken) return null;

  if (main.includes(',')) {
    const commaParts = main.split(',').map((part) => part.trim());
    if (alphaToken) return null;
    if (commaParts.length === 4) {
      return { parts: commaParts.slice(0, 3), alphaToken: commaParts[3] };
    }
    if (commaParts.length === 3) {
      return { parts: commaParts };
    }
    return null;
  }

  const spaceParts = main.split(/\s+/).filter(Boolean);
  if (spaceParts.length !== 3) return null;
  return { parts: spaceParts, alphaToken };
}

/** Parses `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa` (optionally without `#` when `allowBare`). */
export function parseHexColor(
  input: string,
  prev?: InternalColor,
  allowBare = false,
): InternalColor | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (!allowBare && !trimmed.startsWith('#')) return null;

  const hex = trimmed.startsWith('#') ? trimmed.slice(1) : trimmed;
  if (!/^[0-9a-fA-F]+$/.test(hex)) return null;

  if (hex.length === 3 || hex.length === 4) {
    const r = Number.parseInt(hex[0] + hex[0], 16);
    const g = Number.parseInt(hex[1] + hex[1], 16);
    const bl = Number.parseInt(hex[2] + hex[2], 16);
    const a = hex.length === 4 ? Number.parseInt(hex[3] + hex[3], 16) / 255 : (prev?.a ?? 1);
    return rgbToInternal(r, g, bl, a, prev);
  }

  if (hex.length === 6 || hex.length === 8) {
    const r = Number.parseInt(hex.slice(0, 2), 16);
    const g = Number.parseInt(hex.slice(2, 4), 16);
    const bl = Number.parseInt(hex.slice(4, 6), 16);
    const a = hex.length === 8 ? Number.parseInt(hex.slice(6, 8), 16) / 255 : (prev?.a ?? 1);
    return rgbToInternal(r, g, bl, a, prev);
  }

  return null;
}

/** Parses any supported color string (`hex`, `rgb`/`rgba`, `hsl`/`hsla`, `hsb`/`hsba`, `hsv`/`hsva`). */
export function parseColor(input: string, prev?: InternalColor): InternalColor | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('#')) {
    return parseHexColor(trimmed, prev ? { ...prev, a: 1 } : undefined, false);
  }

  const fnMatch = trimmed.match(/^(rgba?|hsla?|hsba?|hsva?)\(\s*([^)]+)\s*\)$/i);
  if (!fnMatch) return null;

  const fn = fnMatch[1].toLowerCase();
  const parsedArgs = splitFunctionArgs(fnMatch[2]);
  if (!parsedArgs) return null;

  let alpha = 1;
  if (parsedArgs.alphaToken !== undefined) {
    const parsedAlpha = parsePercentageOrNumber(parsedArgs.alphaToken, 1);
    if (parsedAlpha === null) return null;
    alpha = clamp(parsedAlpha, 0, 1);
  }

  const [c1, c2, c3] = parsedArgs.parts;
  if (fn === 'rgb' || fn === 'rgba') {
    const r = parsePercentageOrNumber(c1, 255);
    const g = parsePercentageOrNumber(c2, 255);
    const bl = parsePercentageOrNumber(c3, 255);
    if (r === null || g === null || bl === null) return null;
    return rgbToInternal(r, g, bl, alpha, prev);
  }

  const h = parseHueToken(c1);
  const p2 = parsePercentageOrNumber(c2, 100);
  const p3 = parsePercentageOrNumber(c3, 100);
  if (h === null || p2 === null || p3 === null) return null;

  if (fn === 'hsl' || fn === 'hsla') {
    return hslToInternal(h, p2, p3, alpha, prev);
  }

  return hsbToInternal(h, p2, p3, alpha, prev);
}

/** Parses a color string or falls back to parsing `fallback` (default `'#000000'`). */
export function parseColorOrDefault(
  input: string | undefined,
  fallback = '#000000',
  prev?: InternalColor,
): InternalColor {
  if (input !== undefined) {
    const parsed = parseColor(input, prev);
    if (parsed) return parsed;
  }
  return parseColor(fallback, prev) ?? rgbToInternal(0, 0, 0, 1);
}

function toHexByte(channel: number): string {
  return Math.round(clamp(channel, 0, 255))
    .toString(16)
    .padStart(2, '0');
}

/** Formats an `InternalColor` into a canonical string for the requested `ColorFormat`. */
export function formatColor(color: InternalColor, format: ColorFormat): string {
  const r = Math.round(clamp(color.r, 0, 255));
  const g = Math.round(clamp(color.g, 0, 255));
  const bl = Math.round(clamp(color.bl, 0, 255));
  const h = Math.round(clamp(color.h, 0, 360));
  const sb = Math.round(clamp(color.sb, 0, 100));
  const b = Math.round(clamp(color.b, 0, 100));
  const sl = Math.round(clamp(color.sl, 0, 100));
  const l = Math.round(clamp(color.l, 0, 100));
  const a = roundAlpha(color.a);

  if (format === 'hex') {
    const base = `#${toHexByte(r)}${toHexByte(g)}${toHexByte(bl)}`;
    return a < 1 ? `${base}${toHexByte(a * 255)}` : base;
  }

  if (format === 'rgb') {
    return a < 1 ? `rgba(${r}, ${g}, ${bl}, ${a})` : `rgb(${r}, ${g}, ${bl})`;
  }

  if (format === 'hsl') {
    return a < 1 ? `hsla(${h}, ${sl}%, ${l}%, ${a})` : `hsl(${h}, ${sl}%, ${l}%)`;
  }

  return a < 1 ? `hsba(${h}, ${sb}%, ${b}%, ${a})` : `hsb(${h}, ${sb}%, ${b}%)`;
}

/** Converts an `InternalColor` to a CSS-valid `rgb(...)` or `rgba(...)` string. */
export function toCssColor(color: InternalColor, respectAlpha = true): string {
  const r = Math.round(clamp(color.r, 0, 255));
  const g = Math.round(clamp(color.g, 0, 255));
  const bl = Math.round(clamp(color.bl, 0, 255));
  const a = roundAlpha(color.a);
  if (respectAlpha && a < 1) {
    return `rgba(${r}, ${g}, ${bl}, ${a})`;
  }
  return `rgb(${r}, ${g}, ${bl})`;
}

/** Checks whether two colors represent the same visible RGBA color. */
export function areColorsEqual(a: InternalColor, b: InternalColor): boolean {
  return (
    Math.round(a.r) === Math.round(b.r) &&
    Math.round(a.g) === Math.round(b.g) &&
    Math.round(a.bl) === Math.round(b.bl) &&
    Math.round(roundAlpha(a.a) * 100) === Math.round(roundAlpha(b.a) * 100)
  );
}

/** Reads a channel value from `InternalColor` in the given `ColorSpace`. */
export function getChannelValue(
  color: InternalColor,
  channel: ColorChannel,
  colorSpace: ColorSpace = 'hsb',
): number {
  switch (channel) {
    case 'hue':
      return Math.round(clamp(color.h, 0, 360));
    case 'saturation':
      return Math.round(clamp(colorSpace === 'hsl' ? color.sl : color.sb, 0, 100));
    case 'brightness':
      return Math.round(clamp(color.b, 0, 100));
    case 'lightness':
      return Math.round(clamp(color.l, 0, 100));
    case 'red':
      return Math.round(clamp(color.r, 0, 255));
    case 'green':
      return Math.round(clamp(color.g, 0, 255));
    case 'blue':
      return Math.round(clamp(color.bl, 0, 255));
    case 'alpha':
      return roundAlpha(color.a);
  }
}

/** Updates a single channel on `InternalColor` and returns a synchronized copy. */
export function setChannelValue(
  color: InternalColor,
  channel: ColorChannel,
  nextValue: number,
  colorSpace: ColorSpace = 'hsb',
): InternalColor {
  const range = getChannelRange(channel);
  const snapped = snapChannelValue(nextValue, range.min, range.max, range.step);

  switch (channel) {
    case 'hue':
      return colorSpace === 'hsl'
        ? hslToInternal(snapped, color.sl, color.l, color.a, color)
        : hsbToInternal(snapped, color.sb, color.b, color.a, color);
    case 'saturation':
      return colorSpace === 'hsl'
        ? hslToInternal(color.h, snapped, color.l, color.a, color)
        : hsbToInternal(color.h, snapped, color.b, color.a, color);
    case 'brightness':
      return hsbToInternal(color.h, color.sb, snapped, color.a, color);
    case 'lightness':
      return hslToInternal(color.h, color.sl, snapped, color.a, color);
    case 'red':
      return rgbToInternal(snapped, color.g, color.bl, color.a, color);
    case 'green':
      return rgbToInternal(color.r, snapped, color.bl, color.a, color);
    case 'blue':
      return rgbToInternal(color.r, color.g, snapped, color.a, color);
    case 'alpha':
      return { ...color, a: roundAlpha(snapped) };
  }
}

const HSB_CHANNELS = new Set<ColorChannel>(['hue', 'saturation', 'brightness']);
const HSL_CHANNELS = new Set<ColorChannel>(['hue', 'saturation', 'lightness']);
const RGB_CHANNELS = new Set<ColorChannel>(['red', 'green', 'blue']);

/** Updates both X and Y channels atomically in one color-space conversion. */
export function setAreaChannelValues(
  color: InternalColor,
  xChannel: ColorChannel,
  xValue: number,
  yChannel: ColorChannel,
  yValue: number,
  colorSpace: ColorSpace = 'hsb',
): InternalColor {
  const xRange = getChannelRange(xChannel);
  const yRange = getChannelRange(yChannel);
  const nextX = snapChannelValue(xValue, xRange.min, xRange.max, xRange.step);
  const nextY = snapChannelValue(yValue, yRange.min, yRange.max, yRange.step);

  if (xChannel === yChannel) {
    return setChannelValue(color, xChannel, nextX, colorSpace);
  }

  if (colorSpace === 'hsb' && HSB_CHANNELS.has(xChannel) && HSB_CHANNELS.has(yChannel)) {
    const h = xChannel === 'hue' ? nextX : yChannel === 'hue' ? nextY : color.h;
    const sb = xChannel === 'saturation' ? nextX : yChannel === 'saturation' ? nextY : color.sb;
    const b = xChannel === 'brightness' ? nextX : yChannel === 'brightness' ? nextY : color.b;
    return hsbToInternal(h, sb, b, color.a, color);
  }

  if (colorSpace === 'hsl' && HSL_CHANNELS.has(xChannel) && HSL_CHANNELS.has(yChannel)) {
    const h = xChannel === 'hue' ? nextX : yChannel === 'hue' ? nextY : color.h;
    const sl = xChannel === 'saturation' ? nextX : yChannel === 'saturation' ? nextY : color.sl;
    const l = xChannel === 'lightness' ? nextX : yChannel === 'lightness' ? nextY : color.l;
    return hslToInternal(h, sl, l, color.a, color);
  }

  if (RGB_CHANNELS.has(xChannel) && RGB_CHANNELS.has(yChannel)) {
    const r = xChannel === 'red' ? nextX : yChannel === 'red' ? nextY : color.r;
    const g = xChannel === 'green' ? nextX : yChannel === 'green' ? nextY : color.g;
    const bl = xChannel === 'blue' ? nextX : yChannel === 'blue' ? nextY : color.bl;
    return rgbToInternal(r, g, bl, color.a, color);
  }

  const afterX = setChannelValue(color, xChannel, nextX, colorSpace);
  return setChannelValue(afterX, yChannel, nextY, colorSpace);
}

/** Formats the value displayed in `ColorPicker.ChannelInput`. */
export function formatChannelInputValue(
  color: InternalColor,
  channel: ColorInputChannel,
  format: ColorFormat,
  colorSpace: ColorSpace = 'hsb',
): string {
  if (channel === 'value') {
    return formatColor(color, format);
  }
  if (channel === 'hex') {
    const r = toHexByte(color.r);
    const g = toHexByte(color.g);
    const bl = toHexByte(color.bl);
    return `#${r}${g}${bl}`;
  }
  const value = getChannelValue(color, channel, colorSpace);
  return channel === 'alpha' ? String(roundAlpha(value)) : String(Math.round(value));
}

/** Parses user input from `ColorPicker.ChannelInput`; returns `null` if invalid. */
export function parseChannelInputValue(
  raw: string,
  color: InternalColor,
  channel: ColorInputChannel,
  colorSpace: ColorSpace = 'hsb',
): InternalColor | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (channel === 'value') {
    return parseColor(trimmed, color);
  }

  if (channel === 'hex') {
    return parseHexColor(trimmed, color, true);
  }

  if (channel === 'alpha') {
    const parsed = parsePercentageOrNumber(trimmed, 1);
    if (parsed === null) return null;
    return setChannelValue(color, 'alpha', parsed, colorSpace);
  }

  const normalized = trimmed.replace(/(deg|°|%)$/i, '').trim();
  if (!normalized) return null;
  const num = Number(normalized);
  if (!Number.isFinite(num)) return null;
  return setChannelValue(color, channel, num, colorSpace);
}

/** Formats a channel value as a human-readable `aria-valuetext` string. */
export function formatChannelAriaValueText(
  color: InternalColor,
  channel: ColorChannel,
  colorSpace: ColorSpace = 'hsb',
): string {
  const val = getChannelValue(color, channel, colorSpace);
  switch (channel) {
    case 'hue':
      return `${Math.round(val)}°`;
    case 'saturation':
    case 'brightness':
    case 'lightness':
      return `${Math.round(val)}%`;
    case 'alpha':
      return `${Math.round(val * 100)}%`;
    case 'red':
    case 'green':
    case 'blue':
      return String(Math.round(val));
  }
}

/** Generates the CSS gradient value for `--leve-color-picker-area-background`. */
export function getAreaBackground(
  color: InternalColor,
  xChannel: ColorChannel,
  yChannel: ColorChannel,
  colorSpace: ColorSpace,
): string {
  const hue = Math.round(clamp(color.h, 0, 360));

  if (colorSpace === 'hsb') {
    if (xChannel === 'saturation' && yChannel === 'brightness') {
      return `linear-gradient(to top, #000000, transparent), linear-gradient(to right, #ffffff, hsl(${hue}, 100%, 50%))`;
    }
    if (xChannel === 'brightness' && yChannel === 'saturation') {
      return `linear-gradient(to right, #000000, transparent), linear-gradient(to top, #ffffff, hsl(${hue}, 100%, 50%))`;
    }
  }

  if (colorSpace === 'hsl') {
    if (xChannel === 'saturation' && yChannel === 'lightness') {
      return `linear-gradient(to top, #000000 0%, transparent 50%, #ffffff 100%), linear-gradient(to right, #808080, hsl(${hue}, 100%, 50%))`;
    }
    if (xChannel === 'lightness' && yChannel === 'saturation') {
      return `linear-gradient(to right, #000000 0%, transparent 50%, #ffffff 100%), linear-gradient(to top, #808080, hsl(${hue}, 100%, 50%))`;
    }
  }

  const xRange = getChannelRange(xChannel);
  const yRange = getChannelRange(yChannel);
  const xStart = toCssColor(setChannelValue(color, xChannel, xRange.min, colorSpace), false);
  const xEnd = toCssColor(setChannelValue(color, xChannel, xRange.max, colorSpace), false);
  const yStart = toCssColor(setChannelValue(color, yChannel, yRange.min, colorSpace), false);
  const yEnd = toCssColor(setChannelValue(color, yChannel, yRange.max, colorSpace), false);
  return `linear-gradient(to top, ${yStart}, ${yEnd}), linear-gradient(to right, ${xStart}, ${xEnd})`;
}

/** Generates the CSS gradient value for `--leve-color-picker-channel-background`. */
export function getChannelBackground(
  color: InternalColor,
  channel: ColorChannel,
  orientation: 'horizontal' | 'vertical',
  colorSpace: ColorSpace,
): string {
  const dir = orientation === 'vertical' ? 'to top' : 'to right';
  const hue = Math.round(clamp(color.h, 0, 360));
  const r = Math.round(clamp(color.r, 0, 255));
  const g = Math.round(clamp(color.g, 0, 255));
  const bl = Math.round(clamp(color.bl, 0, 255));

  switch (channel) {
    case 'hue':
      return `linear-gradient(${dir}, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)`;
    case 'alpha':
      return `linear-gradient(${dir}, rgba(${r}, ${g}, ${bl}, 0), rgba(${r}, ${g}, ${bl}, 1))`;
    case 'saturation': {
      const start = toCssColor(setChannelValue(color, 'saturation', 0, colorSpace), false);
      const end = toCssColor(setChannelValue(color, 'saturation', 100, colorSpace), false);
      return `linear-gradient(${dir}, ${start}, ${end})`;
    }
    case 'brightness': {
      const end = toCssColor(hsbToInternal(hue, color.sb, 100, 1, color), false);
      return `linear-gradient(${dir}, #000000, ${end})`;
    }
    case 'lightness':
      return `linear-gradient(${dir}, #000000 0%, hsl(${hue}, ${Math.round(color.sl)}%, 50%) 50%, #ffffff 100%)`;
    case 'red':
      return `linear-gradient(${dir}, rgb(0, ${g}, ${bl}), rgb(255, ${g}, ${bl}))`;
    case 'green':
      return `linear-gradient(${dir}, rgb(${r}, 0, ${bl}), rgb(${r}, 255, ${bl}))`;
    case 'blue':
      return `linear-gradient(${dir}, rgb(${r}, ${g}, 0), rgb(${r}, ${g}, 255))`;
  }
}

/** Returns the CSS color representing the current thumb preview (`--leve-color-picker-channel-color`). */
export function getChannelThumbColor(color: InternalColor, channel: ColorChannel): string {
  if (channel === 'hue') {
    return `hsl(${Math.round(clamp(color.h, 0, 360))}, 100%, 50%)`;
  }
  return toCssColor(color, channel === 'alpha');
}
