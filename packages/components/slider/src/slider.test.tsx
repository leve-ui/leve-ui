import { $, component$, type Signal, useSignal } from '@builder.io/qwik';
import { renderToString } from '@builder.io/qwik/server';
import { createDOM } from '@builder.io/qwik/testing';
import { Field } from '@leve-ui/field';
import { snapToStep } from '@leve-ui/utils';
import { describe, expect, it } from 'vitest';
import { Slider } from './index';
import { clampThumbValue, findNearestThumbIndex, getThumbBounds } from './slider-utils';

describe('Slider', () => {
  it('renders all parts with data-leve-slider* attributes and default ARIA attributes', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Slider.Root defaultValue={[40]}>
        <Slider.Track>
          <Slider.Range />
          <Slider.Thumb aria-label="Volume" />
        </Slider.Track>
        <Slider.HiddenInput name="volume" />
      </Slider.Root>,
    );

    const root = screen.querySelector('[data-leve-slider]');
    const track = screen.querySelector('[data-leve-slider-track]');
    const range = screen.querySelector('[data-leve-slider-range]');
    const thumb = screen.querySelector('[data-leve-slider-thumb]');
    const hiddenInput = screen.querySelector('[data-leve-slider-hidden-input]');

    expect(root).not.toBeNull();
    expect(root?.getAttribute('data-state')).toBe('idle');
    expect(root?.getAttribute('data-orientation')).toBe('horizontal');

    expect(track).not.toBeNull();
    expect(track?.getAttribute('data-orientation')).toBe('horizontal');

    expect(range).not.toBeNull();
    expect(range?.getAttribute('style')).toContain('--leve-slider-range-start:0%');
    expect(range?.getAttribute('style')).toContain('--leve-slider-range-size:40%');

    expect(thumb).not.toBeNull();
    expect(thumb?.getAttribute('role')).toBe('slider');
    expect(thumb?.getAttribute('tabindex')).toBe('0');
    expect(thumb?.getAttribute('aria-valuenow')).toBe('40');
    expect(thumb?.getAttribute('aria-valuemin')).toBe('0');
    expect(thumb?.getAttribute('aria-valuemax')).toBe('100');
    expect(thumb?.getAttribute('aria-orientation')).toBe('horizontal');
    expect(thumb?.getAttribute('aria-label')).toBe('Volume');
    expect(thumb?.getAttribute('data-state')).toBe('idle');
    expect(thumb?.getAttribute('data-index')).toBe('0');
    expect(thumb?.getAttribute('style')).toContain('--leve-slider-thumb-percent:40%');

    expect(hiddenInput).not.toBeNull();
    expect(hiddenInput?.getAttribute('type')).toBe('number');
    expect(hiddenInput?.getAttribute('aria-hidden')).toBe('true');
    expect(hiddenInput?.getAttribute('tabindex')).toBe('-1');
    expect((hiddenInput as HTMLInputElement).value).toBe('40');
  });

  it('supports multi-thumb dynamic bounds and range CSS variables', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Slider.Root defaultValue={[20, 80]} min={0} max={100} step={5} minStepsBetweenThumbs={2}>
        <Slider.Track>
          <Slider.Range />
          <Slider.Thumb index={0} aria-label="Minimum price" />
          <Slider.Thumb index={1} aria-label="Maximum price" />
        </Slider.Track>
      </Slider.Root>,
    );

    const thumbs = Array.from(screen.querySelectorAll('[data-leve-slider-thumb]'));
    expect(thumbs).toHaveLength(2);

    expect(thumbs[0]?.getAttribute('aria-valuenow')).toBe('20');
    expect(thumbs[0]?.getAttribute('aria-valuemin')).toBe('0');
    expect(thumbs[0]?.getAttribute('aria-valuemax')).toBe('70');

    expect(thumbs[1]?.getAttribute('aria-valuenow')).toBe('80');
    expect(thumbs[1]?.getAttribute('aria-valuemin')).toBe('30');
    expect(thumbs[1]?.getAttribute('aria-valuemax')).toBe('100');

    const range = screen.querySelector('[data-leve-slider-range]');
    expect(range?.getAttribute('style')).toContain('--leve-slider-range-start:20%');
    expect(range?.getAttribute('style')).toContain('--leve-slider-range-size:60%');
  });

  it('applies disabled, readOnly, invalid, and vertical orientation attributes', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Slider.Root defaultValue={[50]} orientation="vertical" disabled readOnly invalid>
        <Slider.Track>
          <Slider.Range />
          <Slider.Thumb aria-label="Level" />
        </Slider.Track>
        <Slider.HiddenInput name="level" />
      </Slider.Root>,
    );

    const root = screen.querySelector('[data-leve-slider]');
    const track = screen.querySelector('[data-leve-slider-track]');
    const range = screen.querySelector('[data-leve-slider-range]');
    const thumb = screen.querySelector('[data-leve-slider-thumb]');
    const hiddenInput = screen.querySelector('[data-leve-slider-hidden-input]');

    expect(root?.getAttribute('data-orientation')).toBe('vertical');
    expect(root?.hasAttribute('data-disabled')).toBe(true);
    expect(root?.hasAttribute('data-readonly')).toBe(true);
    expect(root?.hasAttribute('data-invalid')).toBe(true);

    expect(track?.getAttribute('data-orientation')).toBe('vertical');
    expect(track?.hasAttribute('data-disabled')).toBe(true);
    expect(track?.hasAttribute('data-readonly')).toBe(true);

    expect(range?.getAttribute('data-orientation')).toBe('vertical');
    expect(range?.hasAttribute('data-disabled')).toBe(true);

    expect(thumb?.getAttribute('tabindex')).toBe('-1');
    expect(thumb?.getAttribute('aria-orientation')).toBe('vertical');
    expect(thumb?.getAttribute('aria-disabled')).toBe('true');
    expect(thumb?.getAttribute('aria-readonly')).toBe('true');
    expect(thumb?.getAttribute('aria-invalid')).toBe('true');
    expect(thumb?.hasAttribute('data-disabled')).toBe(true);
    expect(thumb?.hasAttribute('data-readonly')).toBe(true);
    expect(thumb?.hasAttribute('data-invalid')).toBe(true);

    expect((hiddenInput as HTMLInputElement).disabled).toBe(true);
  });

  it('supports controlled bind:value', async () => {
    const Controlled = component$(() => {
      const value = useSignal([25]);
      return (
        <>
          <Slider.Root bind:value={value}>
            <Slider.Track>
              <Slider.Range />
              <Slider.Thumb aria-label="Controlled" />
            </Slider.Track>
          </Slider.Root>
          <button
            type="button"
            data-testid="update"
            onClick$={$(() => {
              value.value = [75];
            })}
          >
            Set 75
          </button>
        </>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<Controlled />);

    const thumb = screen.querySelector('[data-leve-slider-thumb]');
    expect(thumb?.getAttribute('aria-valuenow')).toBe('25');

    await userEvent('[data-testid="update"]', 'click');
    expect(thumb?.getAttribute('aria-valuenow')).toBe('75');
    expect(thumb?.getAttribute('style')).toContain('--leve-slider-thumb-percent:75%');
  });

  it('integrates with Field for label, description, error message, and state', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Field.Root invalid required hasDescription>
        <Field.Label>Brightness</Field.Label>
        <Slider.Root defaultValue={[60]}>
          <Slider.Track>
            <Slider.Range />
            <Slider.Thumb />
          </Slider.Track>
          <Slider.HiddenInput name="brightness" />
        </Slider.Root>
        <Field.Description>Adjust screen brightness.</Field.Description>
        <Field.ErrorMessage>Value is out of range.</Field.ErrorMessage>
      </Field.Root>,
    );

    const label = screen.querySelector('[data-leve-field-label]');
    const description = screen.querySelector('[data-leve-field-description]');
    const error = screen.querySelector('[data-leve-field-error-message]');
    const thumb = screen.querySelector('[data-leve-slider-thumb]');
    const hiddenInput = screen.querySelector('[data-leve-slider-hidden-input]');

    expect(thumb?.getAttribute('aria-labelledby')).toBe(label?.getAttribute('id'));
    const describedBy = thumb?.getAttribute('aria-describedby') ?? '';
    expect(describedBy).toContain(description?.getAttribute('id') ?? '');
    expect(describedBy).toContain(error?.getAttribute('id') ?? '');
    expect(thumb?.getAttribute('aria-invalid')).toBe('true');
    expect((hiddenInput as HTMLInputElement).required).toBe(true);
  });

  it('passes arbitrary props while preserving required ARIA and data attributes', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Slider.Root class="custom-root" data-testid="slider-root" defaultValue={[30]}>
        <Slider.Track class="custom-track">
          <Slider.Range class="custom-range" />
          <Slider.Thumb class="custom-thumb" aria-label="Custom" />
        </Slider.Track>
      </Slider.Root>,
    );

    const root = screen.querySelector('[data-leve-slider]');
    const thumb = screen.querySelector('[data-leve-slider-thumb]');
    expect(root?.getAttribute('class')).toBe('custom-root');
    expect(root?.getAttribute('data-testid')).toBe('slider-root');
    expect(thumb?.getAttribute('class')).toBe('custom-thumb');
    expect(thumb?.getAttribute('role')).toBe('slider');
  });
});

describe('slider-utils', () => {
  it('snaps to fractional steps without floating-point drift', () => {
    expect(snapToStep(0.30000000000000004, 0, 1, 0.1)).toBe(0.3);
    expect(snapToStep(0.67, 0, 1, 0.05)).toBe(0.65);
    expect(snapToStep(98, 0, 95, 10)).toBe(90);
  });

  it('clamps thumb values respecting minStepsBetweenThumbs', () => {
    expect(clampThumbValue(65, [20, 70], 0, 0, 100, 5, 2)).toBe(60);
    expect(clampThumbValue(25, [20, 70], 1, 0, 100, 5, 2)).toBe(30);
  });

  it('breaks ties in the direction of movement when thumbs overlap', () => {
    expect(findNearestThumbIndex([50, 50], 70)).toBe(1);
    expect(findNearestThumbIndex([50, 50], 30)).toBe(0);
  });

  it('preserves finer fractional min precision in getThumbBounds when step is coarser', () => {
    expect(getThumbBounds([0.25, 3.25], 1, 0.25, 5, 1, 1)).toEqual({ min: 1.25, max: 5 });
    expect(getThumbBounds([0.25, 3.25], 0, 0.25, 5, 1, 1)).toEqual({ min: 0.25, max: 2.25 });
    expect(clampThumbValue(1.1, [0.25, 3.25], 1, 0.25, 5, 1, 1)).toBe(1.25);
  });
});

interface TrackedMockListener {
  type: string;
  listener: EventListenerOrEventListenerObject;
  capture: boolean;
}

let deferredSliderChangeResolve: (() => void) | null = null;

function createSliderDeferredPromise(): Promise<void> {
  return new Promise<void>((resolve) => {
    deferredSliderChangeResolve = resolve;
  });
}

function resolveSliderDeferredPromise(): void {
  const resolve = deferredSliderChangeResolve;
  deferredSliderChangeResolve = null;
  resolve?.();
}

function createTrackedDragEnv() {
  const originalWindow = (globalThis as { window?: unknown }).window;
  const originalRaf = globalThis.requestAnimationFrame;
  const originalCancelRaf = globalThis.cancelAnimationFrame;

  class MockWindow extends EventTarget {
    readonly entries: TrackedMockListener[] = [];

    private normalizeCapture(
      options?: boolean | AddEventListenerOptions | EventListenerOptions,
    ): boolean {
      return typeof options === 'boolean' ? options : Boolean(options?.capture);
    }

    override addEventListener(
      type: string,
      listener: EventListenerOrEventListenerObject | null,
      options?: boolean | AddEventListenerOptions,
    ): void {
      if (!listener) return;
      const capture = this.normalizeCapture(options);
      const exists = this.entries.some(
        (entry) => entry.type === type && entry.listener === listener && entry.capture === capture,
      );
      super.addEventListener(type, listener, options);
      if (!exists) {
        this.entries.push({ type, listener, capture });
      }
    }

    override removeEventListener(
      type: string,
      listener: EventListenerOrEventListenerObject | null,
      options?: boolean | EventListenerOptions,
    ): void {
      super.removeEventListener(type, listener, options);
      if (!listener) return;
      const capture = this.normalizeCapture(options);
      const index = this.entries.findIndex(
        (entry) => entry.type === type && entry.listener === listener && entry.capture === capture,
      );
      if (index !== -1) {
        this.entries.splice(index, 1);
      }
    }

    getComputedStyle = () => ({ direction: 'ltr' }) as unknown as CSSStyleDeclaration;

    totalActiveListeners(): number {
      return this.entries.length;
    }
  }

  let nextRafId = 1;
  const rafQueue = new Map<number, FrameRequestCallback>();
  const mockWindow = new MockWindow();

  (globalThis as { window: unknown }).window = mockWindow;
  globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => {
    const id = nextRafId++;
    rafQueue.set(id, cb);
    return id;
  };
  globalThis.cancelAnimationFrame = (id: number) => {
    rafQueue.delete(id);
  };

  return {
    mockWindow,
    flushRaf() {
      const pending = Array.from(rafQueue.entries());
      rafQueue.clear();
      for (const [, cb] of pending) {
        cb(16);
      }
    },
    dispatchPointer(
      _doc: Document,
      type: 'pointermove' | 'pointerup' | 'pointercancel',
      clientX = 0,
      clientY = 0,
    ) {
      const event = new Event(type);
      Object.defineProperty(event, 'clientX', { value: clientX });
      Object.defineProperty(event, 'clientY', { value: clientY });
      mockWindow.dispatchEvent(event);
    },
    restore() {
      if (originalWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window: unknown }).window = originalWindow;
      }
      globalThis.requestAnimationFrame = originalRaf;
      globalThis.cancelAnimationFrame = originalCancelRaf;
    },
  };
}

function mockTrackRect(track: Element | null, left = 0, width = 100) {
  if (!track) return;
  (track as HTMLElement).getBoundingClientRect = () =>
    ({
      x: left,
      y: 0,
      left,
      top: 0,
      right: left + width,
      bottom: 20,
      width,
      height: 20,
      toJSON: () => ({}),
    }) as DOMRect;
}

async function flushQwik(
  userEvent: Awaited<ReturnType<typeof createDOM>>['userEvent'],
  target: Element,
) {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await userEvent(target, 'noop');
}

describe('Slider drag lifecycle & isolation', () => {
  it('cleans up window listeners on unmount mid-drag without invoking onValueCommit$', async () => {
    const env = createTrackedDragEnv();
    try {
      const ToggleSlider = component$(() => {
        const mounted = useSignal(true);
        const committed = useSignal('none');
        return (
          <div>
            <button
              type="button"
              data-testid="unmount"
              onClick$={$(() => {
                mounted.value = false;
              })}
            >
              Unmount
            </button>
            <span data-testid="committed">{committed.value}</span>
            {mounted.value && (
              <Slider.Root
                defaultValue={[20]}
                onValueCommit$={$((val: number[]) => {
                  committed.value = String(val[0]);
                })}
              >
                <Slider.Track>
                  <Slider.Range />
                  <Slider.Thumb aria-label="Volume" />
                </Slider.Track>
              </Slider.Root>
            )}
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<ToggleSlider />);

      const track = screen.querySelector('[data-leve-slider-track]');
      const thumb = screen.querySelector('[data-leve-slider-thumb]');
      mockTrackRect(track, 0, 100);

      await userEvent(thumb, 'pointerdown', { button: 0, pointerType: 'mouse', clientX: 20 });
      expect(thumb?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      await userEvent('[data-testid="unmount"]', 'click');
      await flushQwik(userEvent, screen);

      expect(screen.querySelector('[data-leve-slider]')).toBeUndefined();
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
      expect(screen.querySelector('[data-testid="committed"]')?.textContent).toBe('none');
    } finally {
      env.restore();
    }
  });

  it('isolates active drag on Instance B when Instance A unmounts mid-drag', async () => {
    const env = createTrackedDragEnv();
    try {
      const DualSliders = component$(() => {
        const showA = useSignal(true);
        const committedA = useSignal('none');
        const committedB = useSignal('none');
        return (
          <div>
            <button
              type="button"
              data-testid="unmount-a"
              onClick$={$(() => {
                showA.value = false;
              })}
            >
              Unmount A
            </button>
            <span data-testid="committed-a">{committedA.value}</span>
            <span data-testid="committed-b">{committedB.value}</span>
            {showA.value && (
              <Slider.Root
                data-testid="slider-a"
                defaultValue={[10]}
                onValueCommit$={$((v: number[]) => {
                  committedA.value = String(v[0]);
                })}
              >
                <Slider.Track data-testid="track-a">
                  <Slider.Range />
                  <Slider.Thumb data-testid="thumb-a" aria-label="Slider A" />
                </Slider.Track>
              </Slider.Root>
            )}
            <Slider.Root
              data-testid="slider-b"
              defaultValue={[20]}
              onValueCommit$={$((v: number[]) => {
                committedB.value = String(v[0]);
              })}
            >
              <Slider.Track data-testid="track-b">
                <Slider.Range />
                <Slider.Thumb data-testid="thumb-b" aria-label="Slider B" />
              </Slider.Track>
            </Slider.Root>
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<DualSliders />);

      const trackB = screen.querySelector('[data-testid="track-b"]');
      const thumbB = screen.querySelector('[data-testid="thumb-b"]');
      mockTrackRect(trackB, 0, 100);

      // Start dragging Instance B, then unmount Instance A while B is dragging
      await userEvent(thumbB, 'pointerdown', { button: 0, pointerType: 'mouse', clientX: 20 });
      expect(screen.querySelector('[data-testid="slider-b"]')?.getAttribute('data-state')).toBe(
        'dragging',
      );
      expect(thumbB?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      await userEvent('[data-testid="unmount-a"]', 'click');
      await flushQwik(userEvent, screen);

      // Instance A is gone, Instance B stays dragging and retains its listeners
      expect(screen.querySelector('[data-testid="slider-a"]')).toBeUndefined();
      expect(screen.querySelector('[data-testid="slider-b"]')?.getAttribute('data-state')).toBe(
        'dragging',
      );
      expect(thumbB?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      // Instance B still responds to pointermove and commits on pointerup
      env.dispatchPointer(screen.ownerDocument, 'pointermove', 75, 10);
      env.flushRaf();
      await flushQwik(userEvent, screen);
      expect(thumbB?.getAttribute('aria-valuenow')).toBe('75');

      env.dispatchPointer(screen.ownerDocument, 'pointerup', 75, 10);
      await flushQwik(userEvent, screen);

      expect(screen.querySelector('[data-testid="slider-b"]')?.getAttribute('data-state')).toBe(
        'idle',
      );
      expect(thumbB?.getAttribute('data-state')).toBe('idle');
      expect(screen.querySelector('[data-testid="committed-b"]')?.textContent).toBe('75');
      expect(screen.querySelector('[data-testid="committed-a"]')?.textContent).toBe('none');
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
    } finally {
      env.restore();
    }
  });

  it('flushes rapid pointermove + pointerup before rAF and handles thumb switching', async () => {
    const env = createTrackedDragEnv();
    try {
      const RapidSlider = component$(() => {
        const committed = useSignal('none');
        return (
          <div>
            <span data-testid="committed">{committed.value}</span>
            <Slider.Root
              defaultValue={[20, 80]}
              onValueCommit$={$((v: number[]) => {
                committed.value = v.join(',');
              })}
            >
              <Slider.Track>
                <Slider.Range />
                <Slider.Thumb index={0} aria-label="Min" />
                <Slider.Thumb index={1} aria-label="Max" />
              </Slider.Track>
            </Slider.Root>
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<RapidSlider />);

      const track = screen.querySelector('[data-leve-slider-track]');
      const thumbs = Array.from(screen.querySelectorAll('[data-leve-slider-thumb]'));
      mockTrackRect(track, 0, 100);

      // Start dragging thumb 0, then switch straight to thumb 1 (testing same-owner replacement)
      await userEvent(thumbs[0], 'pointerdown', { button: 0, pointerType: 'mouse', clientX: 20 });
      expect(thumbs[0]?.getAttribute('data-state')).toBe('dragging');

      await userEvent(thumbs[1], 'pointerdown', { button: 0, pointerType: 'mouse', clientX: 80 });
      expect(thumbs[0]?.getAttribute('data-state')).toBe('idle');
      expect(thumbs[1]?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      // Rapid move + pointerup before rAF runs must still flush 90 and commit [20, 90]
      env.dispatchPointer(screen.ownerDocument, 'pointermove', 90, 10);
      env.dispatchPointer(screen.ownerDocument, 'pointerup', 90, 10);
      await flushQwik(userEvent, screen);

      expect(thumbs[1]?.getAttribute('aria-valuenow')).toBe('90');
      expect(thumbs[1]?.getAttribute('data-state')).toBe('idle');
      expect(screen.querySelector('[data-testid="committed"]')?.textContent).toBe('20,90');
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
    } finally {
      env.restore();
    }
  });

  it('starts track-click drag synchronously even when onValueChange$ is still pending and cleans up on early pointerup', async () => {
    const env = createTrackedDragEnv();
    deferredSliderChangeResolve = null;
    try {
      const TrackRaceSlider = component$(() => {
        const committed = useSignal('none');
        return (
          <div>
            <span data-testid="committed">{committed.value}</span>
            <Slider.Root
              defaultValue={[10]}
              onValueChange$={$(async () => {
                await createSliderDeferredPromise();
              })}
              onValueCommit$={$((v: number[]) => {
                committed.value = String(v[0]);
              })}
            >
              <Slider.Track>
                <Slider.Range />
                <Slider.Thumb aria-label="Volume" />
              </Slider.Track>
            </Slider.Root>
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<TrackRaceSlider />);

      const track = screen.querySelector('[data-leve-slider-track]');
      const thumb = screen.querySelector('[data-leve-slider-thumb]');
      mockTrackRect(track, 0, 100);

      // Kick off track pointerdown WITHOUT awaiting completion yet
      const pointerDownPromise = userEvent(track, 'pointerdown', {
        button: 0,
        pointerType: 'mouse',
        clientX: 60,
      });
      await flushQwik(userEvent, screen);

      expect(thumb?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      // Release pointer BEFORE onValueChange$ resolves
      env.dispatchPointer(screen.ownerDocument, 'pointerup', 60, 10);
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
      expect(screen.querySelector('[data-testid="committed"]')?.textContent).toBe('none');

      resolveSliderDeferredPromise();
      await pointerDownPromise;
      await flushQwik(userEvent, screen);

      expect(thumb?.getAttribute('data-state')).toBe('idle');
      expect(thumb?.getAttribute('aria-valuenow')).toBe('60');
      expect(screen.querySelector('[data-testid="committed"]')?.textContent).toBe('60');
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
    } finally {
      resolveSliderDeferredPromise();
      env.restore();
    }
  });

  it('preserves consumer ref Signal on Slider.Root and still cleans up drag on unmount', async () => {
    const env = createTrackedDragEnv();
    try {
      const RefSlider = component$(() => {
        const mounted = useSignal(true);
        const userRef = useSignal<HTMLElement>() as Signal<Element | undefined>;
        return (
          <div>
            <button
              type="button"
              data-testid="unmount"
              onClick$={$(() => {
                mounted.value = false;
              })}
            >
              Unmount
            </button>
            <span data-testid="ref-bound">
              {(userRef.value as HTMLElement | undefined)?.getAttribute('data-testid') ?? 'none'}
            </span>
            {mounted.value && (
              <Slider.Root ref={userRef} data-testid="custom-root" defaultValue={[25]}>
                <Slider.Track>
                  <Slider.Range />
                  <Slider.Thumb aria-label="Volume" />
                </Slider.Track>
              </Slider.Root>
            )}
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<RefSlider />);

      expect(screen.querySelector('[data-testid="ref-bound"]')?.textContent).toBe('custom-root');

      const track = screen.querySelector('[data-leve-slider-track]');
      const thumb = screen.querySelector('[data-leve-slider-thumb]');
      mockTrackRect(track, 0, 100);

      await userEvent(thumb, 'pointerdown', { button: 0, pointerType: 'mouse', clientX: 25 });
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      await userEvent('[data-testid="unmount"]', 'click');
      await flushQwik(userEvent, screen);
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
    } finally {
      env.restore();
    }
  });

  it('cancels active drag when disabled or readOnly becomes true mid-drag', async () => {
    const env = createTrackedDragEnv();
    try {
      const DisableMidDragSlider = component$(() => {
        const disabled = useSignal(false);
        const readOnly = useSignal(false);
        const committed = useSignal('none');
        return (
          <div>
            <button
              type="button"
              data-testid="disable"
              onClick$={$(() => {
                disabled.value = true;
              })}
            >
              Disable
            </button>
            <button
              type="button"
              data-testid="enable"
              onClick$={$(() => {
                disabled.value = false;
              })}
            >
              Enable
            </button>
            <button
              type="button"
              data-testid="readonly"
              onClick$={$(() => {
                readOnly.value = true;
              })}
            >
              ReadOnly
            </button>
            <span data-testid="committed">{committed.value}</span>
            <Slider.Root
              defaultValue={[30]}
              disabled={disabled.value}
              readOnly={readOnly.value}
              onValueCommit$={$((v: number[]) => {
                committed.value = String(v[0]);
              })}
            >
              <Slider.Track>
                <Slider.Range />
                <Slider.Thumb aria-label="Volume" />
              </Slider.Track>
            </Slider.Root>
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<DisableMidDragSlider />);

      const track = screen.querySelector('[data-leve-slider-track]');
      const thumb = screen.querySelector('[data-leve-slider-thumb]');
      mockTrackRect(track, 0, 100);

      await userEvent(thumb, 'pointerdown', { button: 0, pointerType: 'mouse', clientX: 30 });
      expect(thumb?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      await userEvent('[data-testid="disable"]', 'click');
      await flushQwik(userEvent, screen);

      expect(thumb?.getAttribute('data-state')).toBe('idle');
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
      expect(screen.querySelector('[data-testid="committed"]')?.textContent).toBe('none');

      // Re-enable, start dragging again, and switch to readOnly mid-drag
      await userEvent('[data-testid="enable"]', 'click');
      await userEvent(thumb, 'pointerdown', { button: 0, pointerType: 'mouse', clientX: 30 });
      expect(thumb?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      await userEvent('[data-testid="readonly"]', 'click');
      await flushQwik(userEvent, screen);

      expect(thumb?.getAttribute('data-state')).toBe('idle');
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
      expect(screen.querySelector('[data-testid="committed"]')?.textContent).toBe('none');
    } finally {
      env.restore();
    }
  });

  it('preserves external controlled sibling thumb updates mid-drag in multi-thumb Slider', async () => {
    const env = createTrackedDragEnv();
    try {
      const ControlledDualThumb = component$(() => {
        const value = useSignal([20, 80]);
        return (
          <div>
            <button
              type="button"
              data-testid="bump-second"
              onClick$={$(() => {
                value.value = [value.value[0], 90];
              })}
            >
              Bump Second
            </button>
            <Slider.Root bind:value={value} minStepsBetweenThumbs={10}>
              <Slider.Track>
                <Slider.Range />
                <Slider.Thumb index={0} aria-label="Min" />
                <Slider.Thumb index={1} aria-label="Max" />
              </Slider.Track>
            </Slider.Root>
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<ControlledDualThumb />);

      const track = screen.querySelector('[data-leve-slider-track]');
      const thumbs = Array.from(screen.querySelectorAll('[data-leve-slider-thumb]'));
      mockTrackRect(track, 0, 100);

      await userEvent(thumbs[0], 'pointerdown', { button: 0, pointerType: 'mouse', clientX: 20 });
      await userEvent('[data-testid="bump-second"]', 'click');
      await flushQwik(userEvent, screen);
      expect(thumbs[1]?.getAttribute('aria-valuenow')).toBe('90');

      // Moving thumb 0 to 80 succeeds against updated sibling 90 and preserves 90
      env.dispatchPointer(screen.ownerDocument, 'pointermove', 80, 10);
      env.flushRaf();
      await flushQwik(userEvent, screen);

      expect(thumbs[0]?.getAttribute('aria-valuenow')).toBe('80');
      expect(thumbs[1]?.getAttribute('aria-valuenow')).toBe('90');

      env.dispatchPointer(screen.ownerDocument, 'pointerup', 80, 10);
      await flushQwik(userEvent, screen);
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
    } finally {
      env.restore();
    }
  });

  it('resets state and cleans up listeners on pointercancel without calling onValueCommit$', async () => {
    const env = createTrackedDragEnv();
    try {
      const CancelSlider = component$(() => {
        const committed = useSignal('none');
        return (
          <div>
            <span data-testid="committed">{committed.value}</span>
            <Slider.Root
              defaultValue={[20]}
              onValueCommit$={$((v: number[]) => {
                committed.value = String(v[0]);
              })}
            >
              <Slider.Track>
                <Slider.Range />
                <Slider.Thumb aria-label="Volume" />
              </Slider.Track>
            </Slider.Root>
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<CancelSlider />);

      const track = screen.querySelector('[data-leve-slider-track]');
      const thumb = screen.querySelector('[data-leve-slider-thumb]');
      mockTrackRect(track, 0, 100);

      await userEvent(thumb, 'pointerdown', { button: 0, pointerType: 'mouse', clientX: 20 });
      expect(thumb?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      env.dispatchPointer(screen.ownerDocument, 'pointermove', 70, 10);
      env.dispatchPointer(screen.ownerDocument, 'pointercancel', 70, 10);
      await flushQwik(userEvent, screen);

      expect(thumb?.getAttribute('data-state')).toBe('idle');
      expect(screen.querySelector('[data-testid="committed"]')?.textContent).toBe('none');
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
    } finally {
      env.restore();
    }
  });

  it('renders cleanly in SSR via renderToString without registering window listeners', async () => {
    const env = createTrackedDragEnv();
    try {
      const { html } = await renderToString(
        <Slider.Root defaultValue={[40]}>
          <Slider.Track>
            <Slider.Range />
            <Slider.Thumb aria-label="Volume" />
          </Slider.Track>
        </Slider.Root>,
        {
          containerTagName: 'div',
          symbolMapper: (symbolName) => [symbolName, 'test.js'],
        },
      );
      expect(html).toContain('data-leve-slider');
      expect(html).toContain('data-state="idle"');
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
    } finally {
      env.restore();
    }
  });
});

describe('Slider form reset', () => {
  async function dispatchReset(
    form: HTMLFormElement,
    screen: HTMLElement,
    userEvent: Awaited<ReturnType<typeof createDOM>>['userEvent'],
  ) {
    const event = form.ownerDocument.createEvent('Event');
    event.initEvent('reset', true, true);
    // Mirror qwikloader's capture-phase document broadcast for on-document:reset (createDOM does not load qwikloader).
    const doc = form.ownerDocument;
    function listener(ev: Event) {
      for (const el of Array.from(screen.querySelectorAll('[on-document\\:reset]'))) {
        const li = (
          el as Element & {
            _qc_?: {
              li?: Array<
                [
                  string,
                  {
                    getFn: (
                      args: unknown[],
                      isConnected: () => boolean,
                    ) => (e: Event, node: Element) => unknown;
                  },
                ]
              >;
            };
          }
        )._qc_?.li;
        for (const [name, qrl] of li ?? []) {
          if (name === 'on-document:reset') {
            void qrl.getFn([el, ev], () => el.isConnected)(ev, el);
          }
        }
      }
    }
    doc.addEventListener('reset', listener, true);
    try {
      form.dispatchEvent(event);
    } finally {
      doc.removeEventListener('reset', listener, true);
    }
    await new Promise<void>((resolve) => setTimeout(resolve, 25));
    await userEvent(screen, 'noop');
  }

  it('resets uncontrolled multi-thumb slider values, range styles, and hidden inputs on form reset', async () => {
    const ResetDemo = component$(() => {
      const log = useSignal<number[][]>([]);
      return (
        <div>
          <form id="slider-reset-form">
            <Slider.Root
              defaultValue={[20, 80]}
              step={5}
              onValueChange$={$((next: number[]) => {
                log.value = [...log.value, next];
              })}
            >
              <Slider.Track>
                <Slider.Range />
                <Slider.Thumb index={0} aria-label="Min" />
                <Slider.Thumb index={1} aria-label="Max" />
              </Slider.Track>
              <Slider.HiddenInput index={0} name="min" />
              <Slider.HiddenInput index={1} name="max" />
            </Slider.Root>
          </form>
          <output class="log">{JSON.stringify(log.value)}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<ResetDemo />);

    const form = screen.querySelector('#slider-reset-form') as HTMLFormElement;
    const thumbs = Array.from(screen.querySelectorAll('[data-leve-slider-thumb]'));
    const hiddens = Array.from(
      screen.querySelectorAll<HTMLInputElement>('[data-leve-slider-hidden-input]'),
    );
    const range = screen.querySelector('[data-leve-slider-range]');

    await userEvent(thumbs[0], 'keydown', { key: 'ArrowRight' });
    expect(thumbs[0]?.getAttribute('aria-valuenow')).toBe('25');
    expect(hiddens[0]?.value).toBe('25');
    expect(range?.getAttribute('style')).toContain('--leve-slider-range-start:25%');

    // Simulate browser clearing hidden inputs during native reset
    hiddens[0].value = '';
    hiddens[1].value = '';
    await dispatchReset(form, screen, userEvent);

    expect(thumbs[0]?.getAttribute('aria-valuenow')).toBe('20');
    expect(thumbs[1]?.getAttribute('aria-valuenow')).toBe('80');
    expect(hiddens[0]?.value).toBe('20');
    expect(hiddens[1]?.value).toBe('80');
    expect(range?.getAttribute('style')).toContain('--leve-slider-range-start:20%');
    expect(range?.getAttribute('style')).toContain('--leve-slider-range-size:60%');
    expect(screen.querySelector('.log')?.textContent).toBe('[[25,80],[20,80]]');
  });

  it('preserves controlled bind:value and re-syncs hidden input value on form reset', async () => {
    const ControlledReset = component$(() => {
      const value = useSignal([45]);
      return (
        <form id="slider-controlled-reset-form">
          <Slider.Root bind:value={value}>
            <Slider.Track>
              <Slider.Range />
              <Slider.Thumb aria-label="Volume" />
            </Slider.Track>
            <Slider.HiddenInput name="volume" />
          </Slider.Root>
        </form>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<ControlledReset />);

    const form = screen.querySelector('#slider-controlled-reset-form') as HTMLFormElement;
    const thumb = screen.querySelector('[data-leve-slider-thumb]');
    const hidden = screen.querySelector('[data-leve-slider-hidden-input]') as HTMLInputElement;

    hidden.value = '';
    await dispatchReset(form, screen, userEvent);

    expect(thumb?.getAttribute('aria-valuenow')).toBe('45');
    expect(hidden.value).toBe('45');
  });

  it('handles external form attribute and respects preventDefault() on reset', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <div>
        <form id="external-slider-form" />
        <Slider.Root defaultValue={[30]} step={10}>
          <Slider.Track>
            <Slider.Range />
            <Slider.Thumb aria-label="Level" />
          </Slider.Track>
          <Slider.HiddenInput name="level" form="external-slider-form" />
        </Slider.Root>
      </div>,
    );

    const form = screen.querySelector('#external-slider-form') as HTMLFormElement;
    const thumb = screen.querySelector('[data-leve-slider-thumb]');
    const hidden = screen.querySelector('[data-leve-slider-hidden-input]') as HTMLInputElement;

    await userEvent(thumb, 'keydown', { key: 'ArrowRight' });
    expect(thumb?.getAttribute('aria-valuenow')).toBe('40');
    expect(hidden.value).toBe('40');

    let shouldPrevent = true;
    form.addEventListener('reset', (event) => {
      if (shouldPrevent) event.preventDefault();
    });
    await dispatchReset(form, screen, userEvent);
    expect(thumb?.getAttribute('aria-valuenow')).toBe('40');
    expect(hidden.value).toBe('40');

    shouldPrevent = false;
    await dispatchReset(form, screen, userEvent);
    expect(thumb?.getAttribute('aria-valuenow')).toBe('30');
    expect(hidden.value).toBe('30');
  });
});
