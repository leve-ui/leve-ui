import type { ReadonlySignal } from '@builder.io/qwik';
import type { TourTarget } from './tour-context';

/**
 * Checks whether a target descriptor is a Qwik signal-like object.
 */
export function isTourTargetSignal(
  target: TourTarget | undefined,
): target is ReadonlySignal<Element | null | undefined> {
  return typeof target === 'object' && target !== null && 'value' in target;
}

/**
 * Resolves a `TourTarget` to a connected DOM `Element`, or `null` when absent/disconnected.
 *
 * **Security:** String `target` values are passed directly to `querySelector()` and must be
 * developer-controlled CSS selectors, never untrusted user input.
 */
export async function resolveTourTarget(
  target: TourTarget | undefined,
  ownerEl: HTMLElement,
): Promise<Element | null> {
  if (target == null) return null;

  if (typeof target === 'string') {
    const trimmed = target.trim();
    if (!trimmed) return null;
    try {
      const tourRoot = ownerEl.closest('[data-leve-tour]');
      const root = ownerEl.getRootNode();
      const el =
        tourRoot?.querySelector(trimmed) ??
        (root && typeof (root as Document | ShadowRoot).querySelector === 'function'
          ? (root as Document | ShadowRoot).querySelector(trimmed)
          : null) ??
        ownerEl.ownerDocument.querySelector(trimmed);
      return el?.isConnected ? el : null;
    } catch {
      return null;
    }
  }

  if (typeof target === 'function') {
    const el = await target();
    return el?.isConnected ? el : null;
  }

  if (isTourTargetSignal(target)) {
    const el = target.value;
    return el?.isConnected ? el : null;
  }

  return null;
}
