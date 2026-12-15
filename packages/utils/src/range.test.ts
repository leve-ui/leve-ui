import { describe, expect, it } from 'vitest';
import {
  clamp,
  getDecimalPlaces,
  roundToDecimals,
  roundToPrecision,
  snapToStep,
  valueToPercent,
} from './range';

describe('clamp', () => {
  it('範囲内の値はそのまま返す', () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it('範囲外の値は min / max に丸める', () => {
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(11, 0, 10)).toBe(10);
  });
});

describe('valueToPercent', () => {
  it('範囲に対する割合を返す', () => {
    expect(valueToPercent(25, 0, 100)).toBe(25);
    expect(valueToPercent(15, 10, 20)).toBe(50);
  });

  it('範囲外の値は 0 / 100 に丸める', () => {
    expect(valueToPercent(-5, 0, 100)).toBe(0);
    expect(valueToPercent(150, 0, 100)).toBe(100);
  });

  it('max <= min のときは 0 を返す', () => {
    expect(valueToPercent(5, 10, 10)).toBe(0);
  });
});

describe('getDecimalPlaces', () => {
  it('counts decimal places for integers, decimals, and scientific notation', () => {
    expect(getDecimalPlaces(0)).toBe(0);
    expect(getDecimalPlaces(42)).toBe(0);
    expect(getDecimalPlaces(0.1)).toBe(1);
    expect(getDecimalPlaces(0.05)).toBe(2);
    expect(getDecimalPlaces(1e-7)).toBe(7);
    expect(getDecimalPlaces(1.5e-7)).toBe(8);
    expect(getDecimalPlaces(1.5e2)).toBe(0);
    expect(getDecimalPlaces(1.5e21)).toBe(0);
  });

  it('returns 0 for non-finite numbers', () => {
    expect(getDecimalPlaces(Number.NaN)).toBe(0);
    expect(getDecimalPlaces(Number.POSITIVE_INFINITY)).toBe(0);
    expect(getDecimalPlaces(Number.NEGATIVE_INFINITY)).toBe(0);
  });
});

describe('roundToPrecision', () => {
  it('rounds values without IEEE-754 floating-point drift', () => {
    expect(roundToPrecision(0.1 + 0.2, 0.1)).toBe(0.3);
    expect(roundToPrecision(0.6500000000000001, 0.05)).toBe(0.65);
    expect(roundToPrecision(12.6, 1)).toBe(13);
    expect(roundToPrecision(1.234e-6, 1e-7)).toBe(1.2e-6);
  });

  it('normalizes -0 to 0 and preserves non-finite values', () => {
    expect(Object.is(roundToPrecision(-0.0001, 0.1), -0)).toBe(false);
    expect(roundToPrecision(-0.0001, 0.1)).toBe(0);
    expect(Number.isNaN(roundToPrecision(Number.NaN, 0.1))).toBe(true);
    expect(roundToPrecision(Number.POSITIVE_INFINITY, 0.1)).toBe(Number.POSITIVE_INFINITY);
  });
});

describe('snapToStep', () => {
  it('clamps and snaps to step without floating-point drift', () => {
    expect(snapToStep(0.30000000000000004, 0, 1, 0.1)).toBe(0.3);
    expect(snapToStep(0.67, 0, 1, 0.05)).toBe(0.65);
    expect(snapToStep(-5, 0, 100, 1)).toBe(0);
    expect(snapToStep(150, 0, 100, 1)).toBe(100);
  });

  it('respects non-divisible max, fractional min, invalid step, and max <= min', () => {
    expect(snapToStep(98, 0, 95, 10)).toBe(90);
    expect(snapToStep(1.7, 0.25, 3, 1)).toBe(1.25);
    expect(snapToStep(5.4, 0, 10, 0)).toBe(5);
    expect(snapToStep(5.4, 0, 10, -2)).toBe(5);
    expect(snapToStep(50, 10, 10, 1)).toBe(10);
    expect(snapToStep(50, 20, 10, 1)).toBe(20);
  });

  it('handles NaN and infinite raw values safely', () => {
    expect(snapToStep(Number.NaN, 5, 100, 1)).toBe(5);
    expect(snapToStep(Number.POSITIVE_INFINITY, 0, 95, 10)).toBe(90);
    expect(snapToStep(Number.NEGATIVE_INFINITY, 5, 100, 1)).toBe(5);
  });
});

describe('roundToDecimals', () => {
  it('rounds to the specified decimal places and normalizes -0', () => {
    expect(roundToDecimals(0.1 + 0.2, 1)).toBe(0.3);
    expect(roundToDecimals(1.2345, 2)).toBe(1.23);
    expect(roundToDecimals(12.6, 0)).toBe(13);
    expect(roundToDecimals(12.6, -2)).toBe(13);
    expect(roundToDecimals(1.234e-16, 17)).toBe(1.2e-16);
    expect(Object.is(roundToDecimals(-0.0001, 1), -0)).toBe(false);
    expect(roundToDecimals(-0.0001, 1)).toBe(0);
    expect(Number.isNaN(roundToDecimals(Number.NaN, 2))).toBe(true);
    expect(roundToDecimals(Number.POSITIVE_INFINITY, 2)).toBe(Number.POSITIVE_INFINITY);
  });
});
