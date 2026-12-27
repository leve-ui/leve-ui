/** Computed rectangle for the tour spotlight cutout in viewport coordinates. */
export interface SpotlightRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

function roundCoord(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Expands a target bounding rectangle by `padding` (clamped at 0).
 */
export function computeSpotlightRect(
  rect: Pick<DOMRectReadOnly, 'left' | 'top' | 'width' | 'height'>,
  padding: number,
): SpotlightRect {
  const pad = Math.max(0, padding);
  return {
    x: rect.left - pad,
    y: rect.top - pad,
    width: Math.max(0, rect.width + pad * 2),
    height: Math.max(0, rect.height + pad * 2),
  };
}

/**
 * Builds an SVG `path(...)` CSS `clip-path` string that covers the viewport and cuts out
 * the spotlight rectangle using the default nonzero winding rule (CW outer, CCW inner).
 */
export function buildBackdropClipPath(
  viewportWidth: number,
  viewportHeight: number,
  spotlight: SpotlightRect,
  radius: number,
): string {
  const vw = Math.max(0, roundCoord(viewportWidth));
  const vh = Math.max(0, roundCoord(viewportHeight));
  const x = roundCoord(spotlight.x);
  const y = roundCoord(spotlight.y);
  const w = Math.max(0, roundCoord(spotlight.width));
  const h = Math.max(0, roundCoord(spotlight.height));

  const outer = `M 0 0 H ${vw} V ${vh} H 0 Z`;
  if (w <= 0 || h <= 0) {
    return `path("${outer}")`;
  }

  const r = Math.max(0, Math.min(roundCoord(radius), roundCoord(w / 2), roundCoord(h / 2)));
  const x2 = roundCoord(x + w);
  const y2 = roundCoord(y + h);

  if (r <= 0) {
    const inner = `M ${x} ${y} V ${y2} H ${x2} V ${y} Z`;
    return `path("${outer} ${inner}")`;
  }

  const xR1 = roundCoord(x + r);
  const xR2 = roundCoord(x2 - r);
  const yR1 = roundCoord(y + r);
  const yR2 = roundCoord(y2 - r);

  // Counter-clockwise rounded rectangle (sweep-flag = 0) subtracts from CW outer rect
  const inner = [
    `M ${xR1} ${y}`,
    `A ${r} ${r} 0 0 0 ${x} ${yR1}`,
    `V ${yR2}`,
    `A ${r} ${r} 0 0 0 ${xR1} ${y2}`,
    `H ${xR2}`,
    `A ${r} ${r} 0 0 0 ${x2} ${yR2}`,
    `V ${yR1}`,
    `A ${r} ${r} 0 0 0 ${xR2} ${y}`,
    'Z',
  ].join(' ');

  return `path("${outer} ${inner}")`;
}

/**
 * Checks whether a bounding rectangle lies completely inside the viewport.
 */
export function isRectInViewport(
  rect: Pick<DOMRectReadOnly, 'top' | 'left' | 'bottom' | 'right'>,
  viewportWidth: number,
  viewportHeight: number,
): boolean {
  return (
    rect.top >= 0 && rect.left >= 0 && rect.bottom <= viewportHeight && rect.right <= viewportWidth
  );
}
