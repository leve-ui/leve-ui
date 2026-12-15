/** value を [min, max] の範囲に収めます */
export const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

/**
 * [min, max] の範囲での value の割合を 0〜100 で返します。
 * 範囲外の値は丸め、max <= min のときは 0 を返します。
 */
export const valueToPercent = (value: number, min: number, max: number): number => {
  if (max <= min) return 0;
  return ((clamp(value, min, max) - min) / (max - min)) * 100;
};

/**
 * Returns the number of decimal places in a finite number, accounting for scientific notation.
 */
export function getDecimalPlaces(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const str = String(value).toLowerCase();
  const [coeff, expStr] = str.split('e');
  const dotIndex = coeff.indexOf('.');
  const fracDigits = dotIndex === -1 ? 0 : coeff.length - dotIndex - 1;
  const exp = expStr ? Number.parseInt(expStr, 10) : 0;
  return Math.max(0, fracDigits - exp);
}

/**
 * Rounds `value` to the specified number of decimal places while normalizing `-0` to `0`.
 */
export function roundToDecimals(value: number, decimals: number): number {
  if (!Number.isFinite(value)) return value;
  let result: number;
  if (decimals <= 0) {
    result = Math.round(value);
  } else {
    const factor = 10 ** decimals;
    if (decimals <= 15 && Math.abs(value) < 1e15 / factor) {
      result = Math.round(value * factor) / factor;
    } else {
      result = Number(value.toFixed(Math.min(decimals, 20)));
    }
  }
  return Object.is(result, -0) ? 0 : result;
}

/**
 * Rounds `value` to the decimal precision implied by `step`.
 */
export function roundToPrecision(value: number, step: number): number {
  return roundToDecimals(value, getDecimalPlaces(step));
}

/**
 * Clamps `raw` to `[min, max]` and snaps it to the nearest step increment from `min`.
 */
export function snapToStep(raw: number, min: number, max: number, step: number): number {
  if (max <= min) return min;
  if (Number.isNaN(raw)) return min;
  const safeStep = step > 0 && Number.isFinite(step) ? step : 1;
  const decimals = Math.max(getDecimalPlaces(safeStep), getDecimalPlaces(min));
  const clamped = clamp(raw, min, max);
  const steps = Math.round((clamped - min) / safeStep);
  const snapped = roundToDecimals(min + steps * safeStep, decimals);
  if (snapped > max) {
    const maxSteps = Math.floor((max - min) / safeStep);
    return Math.max(min, roundToDecimals(min + maxSteps * safeStep, decimals));
  }
  return Math.max(min, snapped);
}
