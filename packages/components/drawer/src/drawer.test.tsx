import { $, component$, type PropsOf, Slot, useSignal } from '@builder.io/qwik';
import { createDOM } from '@builder.io/qwik/testing';
import { describe, expect, it } from 'vitest';
import { computeDrawerDrag, mergeHandleStyle, normalizeDragThreshold } from './drawer-drag';
import { Drawer } from './index';

function query(screen: HTMLElement, part: string) {
  return screen.querySelector<HTMLElement>(
    part ? `[data-leve-drawer-${part}]` : '[data-leve-drawer]',
  );
}

function createMockDragEnv() {
  const originalWindow = (globalThis as { window?: unknown }).window;
  const originalRaf = globalThis.requestAnimationFrame;
  const originalCancelRaf = globalThis.cancelAnimationFrame;

  class MockWindow extends EventTarget {
    private entries: Array<{
      type: string;
      listener: EventListenerOrEventListenerObject;
      capture: boolean;
    }> = [];
    onListenerAdded?: (type: string, listener: EventListenerOrEventListenerObject) => void;

    private normalizeCapture(options?: boolean | EventListenerOptions | AddEventListenerOptions) {
      if (typeof options === 'boolean') return options;
      return Boolean(options?.capture);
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
      this.onListenerAdded?.(type, listener);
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
      type: 'pointermove' | 'pointerup' | 'pointercancel',
      clientX = 0,
      clientY = 0,
      pointerId = 1,
    ) {
      const event = new Event(type);
      Object.defineProperty(event, 'clientX', { value: clientX });
      Object.defineProperty(event, 'clientY', { value: clientY });
      Object.defineProperty(event, 'pointerId', { value: pointerId });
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

function mockRect(el: Element | null, width = 320, height = 400) {
  if (!el) return;
  (el as HTMLElement).getBoundingClientRect = () =>
    ({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: width,
      bottom: height,
      width,
      height,
      toJSON: () => ({}),
    }) as DOMRect;
}

async function flushRender(
  userEvent: Awaited<ReturnType<typeof createDOM>>['userEvent'],
  screen: HTMLElement,
) {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await userEvent(screen, 'noop');
}

describe('Drawer', () => {
  it('各パーツが正しい要素と data 属性で描画される', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Drawer.Root>
        <Drawer.Trigger>Open</Drawer.Trigger>
        <Drawer.Content>
          <Drawer.Title>Title</Drawer.Title>
          <Drawer.Description>Description</Drawer.Description>
          <Drawer.Close>Close</Drawer.Close>
        </Drawer.Content>
      </Drawer.Root>,
    );

    expect(query(screen, '')?.tagName).toBe('DIV');
    expect(query(screen, 'trigger')?.tagName).toBe('BUTTON');
    expect(query(screen, 'content')?.tagName).toBe('DIALOG');
    expect(query(screen, 'title')?.tagName).toBe('H2');
    expect(query(screen, 'description')?.tagName).toBe('P');
    expect(query(screen, 'close')?.tagName).toBe('BUTTON');
    expect(query(screen, 'trigger')?.getAttribute('type')).toBe('button');
    expect(query(screen, 'close')?.getAttribute('type')).toBe('button');
  });

  it('Trigger と Content の ARIA 属性が関連付けられる', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Drawer.Root>
        <Drawer.Trigger>Open</Drawer.Trigger>
        <Drawer.Content>
          <Drawer.Title>Title</Drawer.Title>
          <Drawer.Description>Description</Drawer.Description>
        </Drawer.Content>
      </Drawer.Root>,
    );

    const trigger = query(screen, 'trigger');
    const content = query(screen, 'content');
    const title = query(screen, 'title');
    const description = query(screen, 'description');

    expect(trigger?.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
    expect(trigger?.getAttribute('aria-controls')).toBe(content?.id);
    expect(content?.getAttribute('tabindex')).toBe('-1');
    expect(content?.hasAttribute('aria-modal')).toBe(false);
    expect(content?.getAttribute('aria-labelledby')).toBe(title?.id);
    expect(content?.getAttribute('aria-describedby')).toBe(description?.id);
  });

  it('Content の aria-label / aria-labelledby / aria-describedby / tabIndex を維持する', async () => {
    const { screen, render } = await createDOM();
    await render(
      <>
        <Drawer.Root>
          <Drawer.Content aria-label="Custom drawer" aria-describedby="custom-desc" tabIndex={0}>
            <Drawer.Title>Ignored title</Drawer.Title>
            <Drawer.Description>Ignored description</Drawer.Description>
          </Drawer.Content>
        </Drawer.Root>
        <Drawer.Root>
          <Drawer.Content aria-labelledby="custom-label">
            <Drawer.Title>Ignored title</Drawer.Title>
          </Drawer.Content>
        </Drawer.Root>
      </>,
    );

    const [first, second] = screen.querySelectorAll('[data-leve-drawer-content]');
    expect(first.getAttribute('aria-label')).toBe('Custom drawer');
    expect(first.hasAttribute('aria-labelledby')).toBe(false);
    expect(first.getAttribute('aria-describedby')).toBe('custom-desc');
    expect(first.getAttribute('tabindex')).toBe('0');
    expect(second.getAttribute('aria-labelledby')).toBe('custom-label');
  });

  it('閉じた状態では data-state="closed" で、<dialog> に open 属性が付かない', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Drawer.Root>
        <Drawer.Trigger>Open</Drawer.Trigger>
        <Drawer.Content>Content</Drawer.Content>
      </Drawer.Root>,
    );

    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
    expect(query(screen, 'trigger')?.getAttribute('data-state')).toBe('closed');
    expect(query(screen, 'content')?.getAttribute('data-state')).toBe('closed');
    expect(query(screen, 'content')?.hasAttribute('open')).toBe(false);
  });

  it('Trigger のクリックで開き、Close のクリックで閉じる', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <Drawer.Root>
        <Drawer.Trigger>Open</Drawer.Trigger>
        <Drawer.Content>
          <Drawer.Close>Close</Drawer.Close>
        </Drawer.Content>
      </Drawer.Root>,
    );

    await userEvent('[data-leve-drawer-trigger]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
    expect(query(screen, 'trigger')?.getAttribute('aria-expanded')).toBe('true');
    expect(query(screen, 'content')?.getAttribute('data-state')).toBe('open');

    await userEvent('[data-leve-drawer-close]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
  });

  it('開いているときに Trigger を押すと閉じる', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <Drawer.Root defaultOpen>
        <Drawer.Trigger>Open</Drawer.Trigger>
        <Drawer.Content>Content</Drawer.Content>
      </Drawer.Root>,
    );

    await userEvent('[data-leve-drawer-trigger]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
  });

  it('既定は非モーダルで popover="manual" を、modal では aria-modal="true" を出力する', async () => {
    const { screen, render } = await createDOM();
    await render(
      <>
        <Drawer.Root>
          <Drawer.Content>Non-modal</Drawer.Content>
        </Drawer.Root>
        <Drawer.Root modal>
          <Drawer.Content>Modal</Drawer.Content>
        </Drawer.Root>
      </>,
    );

    const [nonModal, modal] = screen.querySelectorAll('[data-leve-drawer-content]');
    expect(nonModal.getAttribute('popover')).toBe('manual');
    expect(nonModal.hasAttribute('aria-modal')).toBe(false);
    expect(modal.hasAttribute('popover')).toBe(false);
    expect(modal.getAttribute('aria-modal')).toBe('true');
  });

  it('side を Root と Content の data-side に出力する（既定は right）', async () => {
    const { screen, render } = await createDOM();
    await render(
      <>
        <Drawer.Root>
          <Drawer.Content>Right</Drawer.Content>
        </Drawer.Root>
        <Drawer.Root side="left">
          <Drawer.Content>Left</Drawer.Content>
        </Drawer.Root>
      </>,
    );

    const [right, left] = screen.querySelectorAll('[data-leve-drawer]');
    const [rightContent, leftContent] = screen.querySelectorAll('[data-leve-drawer-content]');
    expect(right.getAttribute('data-side')).toBe('right');
    expect(rightContent.getAttribute('data-side')).toBe('right');
    expect(left.getAttribute('data-side')).toBe('left');
    expect(leftContent.getAttribute('data-side')).toBe('left');
    expect(left.hasAttribute('side')).toBe(false);
  });

  it('defaultOpen で開いた状態から始まる', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Drawer.Root defaultOpen>
        <Drawer.Content>Content</Drawer.Content>
      </Drawer.Root>,
    );

    expect(query(screen, 'content')?.getAttribute('data-state')).toBe('open');
  });

  it('bind:open で制御でき、onOpenChange$ が呼ばれる', async () => {
    const changes: boolean[] = [];
    const Controlled = component$(() => {
      const open = useSignal(false);
      return (
        <>
          <button type="button" id="external" onClick$={() => (open.value = true)}>
            External
          </button>
          <span id="value">{String(open.value)}</span>
          <Drawer.Root bind:open={open} onOpenChange$={(value) => changes.push(value)}>
            <Drawer.Trigger>Open</Drawer.Trigger>
            <Drawer.Content>
              <Drawer.Close>Close</Drawer.Close>
            </Drawer.Content>
          </Drawer.Root>
        </>
      );
    });
    const { screen, render, userEvent } = await createDOM();
    await render(<Controlled />);

    await userEvent('#external', 'click');
    expect(query(screen, 'content')?.getAttribute('data-state')).toBe('open');

    await userEvent('[data-leve-drawer-close]', 'click');
    expect(screen.querySelector('#value')?.textContent).toBe('false');
    expect(changes).toEqual([false]);
  });

  it('Root の ids で各パーツの ID を上書きできる', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Drawer.Root ids={{ trigger: 't', content: 'c', title: 'ti', description: 'd' }}>
        <Drawer.Trigger>Open</Drawer.Trigger>
        <Drawer.Content>
          <Drawer.Title>Title</Drawer.Title>
          <Drawer.Description>Description</Drawer.Description>
        </Drawer.Content>
      </Drawer.Root>,
    );

    expect(query(screen, 'trigger')?.id).toBe('t');
    expect(query(screen, 'content')?.id).toBe('c');
    expect(query(screen, 'title')?.id).toBe('ti');
    expect(query(screen, 'description')?.id).toBe('d');
  });

  it('任意の props が要素に渡り、独自の props は属性として出力されない', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Drawer.Root class="root">
        <Drawer.Trigger class="trigger">Open</Drawer.Trigger>
        <Drawer.Content class="content" closeOnEscape={false}>
          <Drawer.Title class="title">Title</Drawer.Title>
          <Drawer.Close aria-label="Close">x</Drawer.Close>
        </Drawer.Content>
      </Drawer.Root>,
    );

    expect(query(screen, '')?.className).toBe('root');
    expect(query(screen, 'trigger')?.className).toBe('trigger');
    expect(query(screen, 'content')?.className).toBe('content');
    expect(query(screen, 'title')?.className).toBe('title');
    expect(query(screen, 'close')?.getAttribute('aria-label')).toBe('Close');
    expect(query(screen, 'content')?.hasAttribute('closeonescape')).toBe(false);
    expect(query(screen, '')?.hasAttribute('defaultopen')).toBe(false);
  });

  it('利用者が指定しても role 関連の必須属性は上書きされない', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Drawer.Root modal>
        <Drawer.Trigger aria-haspopup="menu">Open</Drawer.Trigger>
        <Drawer.Content aria-modal="false">Content</Drawer.Content>
      </Drawer.Root>,
    );

    expect(query(screen, 'trigger')?.getAttribute('aria-haspopup')).toBe('dialog');
    expect(query(screen, 'content')?.getAttribute('aria-modal')).toBe('true');
  });

  it('Trigger / Close に as で Qwik コンポーネントを渡すと属性とハンドラが合成される', async () => {
    type CustomButtonProps = PropsOf<'button'> & {
      variant?: string;
    };

    const CustomButton = component$<CustomButtonProps>(({ variant, onClick$, ...props }) => {
      const internalClicks = useSignal(0);

      return (
        <button
          type="button"
          {...props}
          data-variant={variant}
          data-internal-clicks={internalClicks.value}
          onClick$={[
            $(() => {
              internalClicks.value += 1;
            }),
            onClick$,
          ]}
        >
          <Slot />
        </button>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(
      <Drawer.Root>
        <Drawer.Trigger as={CustomButton} variant="primary">
          Open
        </Drawer.Trigger>
        <Drawer.Content>
          <Drawer.Close as={CustomButton} variant="secondary">
            Close
          </Drawer.Close>
        </Drawer.Content>
      </Drawer.Root>,
    );

    const trigger = query(screen, 'trigger');
    const content = query(screen, 'content');
    const close = query(screen, 'close');
    expect(trigger?.getAttribute('data-variant')).toBe('primary');
    expect(trigger?.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger?.getAttribute('aria-controls')).toBe(content?.id);
    expect(close?.getAttribute('data-variant')).toBe('secondary');

    await userEvent('[data-leve-drawer-trigger]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
    expect(trigger?.getAttribute('aria-expanded')).toBe('true');
    expect(trigger?.getAttribute('data-internal-clicks')).toBe('1');

    await userEvent('[data-leve-drawer-close]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
    expect(close?.getAttribute('data-internal-clicks')).toBe('1');
  });

  describe('drag math helpers', () => {
    it('normalizeDragThreshold と mergeHandleStyle が期待どおりに動作する', () => {
      expect(normalizeDragThreshold(undefined)).toBe(80);
      expect(normalizeDragThreshold(Number.NaN)).toBe(80);
      expect(normalizeDragThreshold(-10)).toBe(0);
      expect(normalizeDragThreshold(0)).toBe(0);
      expect(normalizeDragThreshold(120)).toBe(120);
      expect(normalizeDragThreshold(Number.POSITIVE_INFINITY)).toBe(Number.POSITIVE_INFINITY);

      expect(mergeHandleStyle(undefined, false)).toEqual({ touchAction: 'none' });
      expect(mergeHandleStyle({ touchAction: 'pan-y', cursor: 'grab' }, false)).toEqual({
        touchAction: 'pan-y',
        cursor: 'grab',
      });
      expect(mergeHandleStyle('cursor: grab;', false)).toBe('touch-action: none; cursor: grab;');
      expect(mergeHandleStyle('touch-action: pan-y;', false)).toBe(
        'touch-action: none; touch-action: pan-y;',
      );
      expect(mergeHandleStyle(undefined, true)).toBeUndefined();
      expect(mergeHandleStyle({ cursor: 'default' }, true)).toEqual({ cursor: 'default' });
    });

    it('computeDrawerDrag が全 4 方向・逆方向クランプ・サイズ 0 のフォールバックを正しく計算する', () => {
      const rect = { width: 320, height: 400 };

      expect(computeDrawerDrag(100, 150, 100, 50, 'bottom', rect, 80)).toEqual({
        rawDelta: 100,
        distance: 100,
        x: 0,
        y: 100,
        progress: 0.25,
      });
      expect(computeDrawerDrag(100, 10, 100, 50, 'bottom', rect, 80)).toEqual({
        rawDelta: -40,
        distance: 0,
        x: 0,
        y: 0,
        progress: 0,
      });

      const topOpposite = computeDrawerDrag(100, 150, 100, 50, 'top', rect, 80);
      expect(topOpposite.y).toBe(0);
      expect(Object.is(topOpposite.y, -0)).toBe(false);
      expect(computeDrawerDrag(100, 50, 100, 150, 'top', rect, 80)).toEqual({
        rawDelta: 100,
        distance: 100,
        x: 0,
        y: -100,
        progress: 0.25,
      });

      expect(computeDrawerDrag(200, 50, 120, 50, 'right', rect, 80)).toEqual({
        rawDelta: 80,
        distance: 80,
        x: 80,
        y: 0,
        progress: 0.25,
      });

      const leftOpposite = computeDrawerDrag(200, 50, 120, 50, 'left', rect, 80);
      expect(leftOpposite.x).toBe(0);
      expect(Object.is(leftOpposite.x, -0)).toBe(false);
      expect(computeDrawerDrag(40, 50, 120, 50, 'left', rect, 80)).toEqual({
        rawDelta: 80,
        distance: 80,
        x: -80,
        y: 0,
        progress: 0.25,
      });

      // Fallback to threshold when panel rect size is 0
      expect(computeDrawerDrag(100, 90, 100, 50, 'bottom', { width: 0, height: 0 }, 80)).toEqual({
        rawDelta: 40,
        distance: 40,
        x: 0,
        y: 40,
        progress: 0.5,
      });
      // Threshold 0 and panel size 0
      expect(
        computeDrawerDrag(100, 60, 100, 50, 'bottom', { width: 0, height: 0 }, 0).progress,
      ).toBe(1);
      // Infinite threshold with panel size 0
      expect(
        computeDrawerDrag(
          100,
          60,
          100,
          50,
          'bottom',
          { width: 0, height: 0 },
          Number.POSITIVE_INFINITY,
        ).progress,
      ).toBe(1);
    });
  });

  describe('Drawer.Handle', () => {
    it('Handle が正しい要素・data 属性・touch-action スタイルで描画され、独自 props を漏らさない', async () => {
      const { screen, render } = await createDOM();
      await render(
        <>
          <Drawer.Root side="bottom" defaultOpen>
            <Drawer.Content>
              <Drawer.Handle class="handle" aria-label="Drag handle" threshold={120}>
                grip
              </Drawer.Handle>
            </Drawer.Content>
          </Drawer.Root>
          <Drawer.Root side="left">
            <Drawer.Content>
              <Drawer.Handle disabled style={{ touchAction: 'pan-y' }}>
                disabled
              </Drawer.Handle>
            </Drawer.Content>
          </Drawer.Root>
          <Drawer.Root side="top">
            <Drawer.Content>
              <Drawer.Handle style="cursor: grab;">string-style</Drawer.Handle>
            </Drawer.Content>
          </Drawer.Root>
        </>,
      );

      const [enabled, disabled, stringStyle] = screen.querySelectorAll('[data-leve-drawer-handle]');
      expect(enabled.tagName).toBe('DIV');
      expect(enabled.getAttribute('data-state')).toBe('open');
      expect(enabled.getAttribute('data-side')).toBe('bottom');
      expect(enabled.hasAttribute('data-disabled')).toBe(false);
      expect(enabled.hasAttribute('data-drag')).toBe(false);
      expect(enabled.hasAttribute('data-dragging')).toBe(false);
      expect(enabled.hasAttribute('threshold')).toBe(false);
      expect(enabled.className).toBe('handle');
      expect(enabled.getAttribute('aria-label')).toBe('Drag handle');
      expect(enabled.getAttribute('style')).toContain('touch-action:none');

      expect(disabled.getAttribute('data-state')).toBe('closed');
      expect(disabled.getAttribute('data-side')).toBe('left');
      expect(disabled.getAttribute('data-disabled')).toBe('');
      expect(disabled.hasAttribute('disabled')).toBe(false);
      expect(disabled.getAttribute('style')).toBe('touch-action:pan-y');

      expect(stringStyle.getAttribute('style')).toBe('touch-action: none; cursor: grab;');
    });

    it('Content 本文からのドラッグではドラッグを開始せず閉じない', async () => {
      const env = createMockDragEnv();
      try {
        const { screen, render, userEvent } = await createDOM();
        await render(
          <Drawer.Root side="bottom" defaultOpen>
            <Drawer.Content>
              <Drawer.Handle>grip</Drawer.Handle>
              <p id="body">Body text</p>
            </Drawer.Content>
          </Drawer.Root>,
        );

        const content = query(screen, 'content');
        mockRect(content, 320, 400);

        await userEvent('#body', 'pointerdown', {
          button: 0,
          pointerType: 'mouse',
          clientX: 100,
          clientY: 100,
          pointerId: 1,
        });
        env.dispatchPointer('pointermove', 100, 250, 1);
        env.flushRaf();
        env.dispatchPointer('pointerup', 100, 250, 1);

        expect(env.mockWindow.totalActiveListeners()).toBe(0);
        expect(content?.getAttribute('data-state')).toBe('open');
        expect(content?.hasAttribute('data-drag')).toBe(false);
        expect(content?.hasAttribute('data-dragging')).toBe(false);
      } finally {
        env.restore();
      }
    });

    it.each([
      {
        side: 'bottom' as const,
        move: { x: 100, y: 180 },
        opposite: { x: 100, y: 20 },
        expectX: '0px',
        expectY: '80px',
        expectProgress: '0.2',
      },
      {
        side: 'top' as const,
        move: { x: 100, y: 20 },
        opposite: { x: 100, y: 180 },
        expectX: '0px',
        expectY: '-80px',
        expectProgress: '0.2',
      },
      {
        side: 'right' as const,
        move: { x: 180, y: 100 },
        opposite: { x: 20, y: 100 },
        expectX: '80px',
        expectY: '0px',
        expectProgress: '0.25',
      },
      {
        side: 'left' as const,
        move: { x: 20, y: 100 },
        opposite: { x: 180, y: 100 },
        expectX: '-80px',
        expectY: '0px',
        expectProgress: '0.25',
      },
    ])(
      'side="$side" で閉じる方向へのドラッグが CSS 変数・data 属性を更新し、しきい値到達で閉じる',
      async ({ side, move, opposite, expectX, expectY, expectProgress }) => {
        const env = createMockDragEnv();
        try {
          const changes: boolean[] = [];
          const { screen, render, userEvent } = await createDOM();
          await render(
            <Drawer.Root side={side} defaultOpen onOpenChange$={(value) => changes.push(value)}>
              <Drawer.Content>
                <Drawer.Handle>grip</Drawer.Handle>
              </Drawer.Content>
            </Drawer.Root>,
          );

          const content = query(screen, 'content');
          const handle = query(screen, 'handle');
          mockRect(content, 320, 400);

          await userEvent('[data-leve-drawer-handle]', 'pointerdown', {
            button: 0,
            pointerType: 'mouse',
            clientX: 100,
            clientY: 100,
            pointerId: 1,
          });
          // Opposite direction does not start drag or move offset
          env.dispatchPointer('pointermove', opposite.x, opposite.y, 1);
          env.flushRaf();
          expect(content?.hasAttribute('data-dragging')).toBe(false);

          // Closing direction activates drag and sets live CSS variables
          env.dispatchPointer('pointermove', move.x, move.y, 1);
          env.flushRaf();
          await flushRender(userEvent, screen);

          expect(handle?.getAttribute('data-drag')).toBe('move');
          expect(handle?.getAttribute('data-dragging')).toBe('');
          expect(content?.getAttribute('data-drag')).toBe('move');
          expect(content?.getAttribute('data-dragging')).toBe('');
          expect(content?.getAttribute('style')).toContain(`--leve-drawer-drag-x:${expectX}`);
          expect(content?.getAttribute('style')).toContain(`--leve-drawer-drag-y:${expectY}`);
          expect(content?.getAttribute('style')).toContain(
            `--leve-drawer-drag-progress:${expectProgress}`,
          );

          env.dispatchPointer('pointerup', move.x, move.y, 1);
          await flushRender(userEvent, screen);

          expect(env.mockWindow.totalActiveListeners()).toBe(0);
          expect(content?.getAttribute('data-state')).toBe('closed');
          expect(content?.getAttribute('data-drag')).toBe('end');
          expect(content?.hasAttribute('data-dragging')).toBe(false);
          expect(content?.getAttribute('style') ?? '').not.toContain('--leve-drawer-drag-x');
          expect(handle?.getAttribute('data-drag')).toBe('end');
          expect(handle?.hasAttribute('data-dragging')).toBe(false);
          expect(changes).toEqual([false]);
        } finally {
          env.restore();
        }
      },
    );

    it('しきい値未満でのリリースは cancel になって元に戻り、再オープンで data-drag が消える', async () => {
      const env = createMockDragEnv();
      try {
        const changes: boolean[] = [];
        const { screen, render, userEvent } = await createDOM();
        await render(
          <Drawer.Root side="bottom" defaultOpen onOpenChange$={(value) => changes.push(value)}>
            <Drawer.Trigger>Open</Drawer.Trigger>
            <Drawer.Content>
              <Drawer.Handle>grip</Drawer.Handle>
            </Drawer.Content>
          </Drawer.Root>,
        );

        const content = query(screen, 'content');
        const handle = query(screen, 'handle');
        mockRect(content, 320, 400);

        // Default threshold is 80px: 79px cancels
        await userEvent('[data-leve-drawer-handle]', 'pointerdown', {
          button: 0,
          pointerType: 'mouse',
          clientX: 100,
          clientY: 100,
          pointerId: 1,
        });
        env.dispatchPointer('pointermove', 100, 179, 1);
        env.flushRaf();
        env.dispatchPointer('pointerup', 100, 179, 1);
        await flushRender(userEvent, screen);

        expect(content?.getAttribute('data-state')).toBe('open');
        expect(content?.getAttribute('data-drag')).toBe('cancel');
        expect(content?.hasAttribute('data-dragging')).toBe(false);
        expect(content?.getAttribute('style') ?? '').not.toContain('--leve-drawer-drag-y');
        expect(handle?.getAttribute('data-drag')).toBe('cancel');
        expect(changes).toEqual([]);

        // Close with drag (>= 80px), then reopen to confirm stale data-drag="end" clears
        await userEvent('[data-leve-drawer-handle]', 'pointerdown', {
          button: 0,
          pointerType: 'mouse',
          clientX: 100,
          clientY: 100,
          pointerId: 1,
        });
        env.dispatchPointer('pointermove', 100, 180, 1);
        env.flushRaf();
        env.dispatchPointer('pointerup', 100, 180, 1);
        await flushRender(userEvent, screen);
        expect(content?.getAttribute('data-state')).toBe('closed');
        expect(content?.getAttribute('data-drag')).toBe('end');

        await userEvent('[data-leve-drawer-trigger]', 'click');
        expect(content?.getAttribute('data-state')).toBe('open');
        expect(content?.hasAttribute('data-drag')).toBe(false);
        expect(handle?.hasAttribute('data-drag')).toBe(false);
      } finally {
        env.restore();
      }
    });

    it('カスタム threshold と pointercancel が正しく動作する', async () => {
      const env = createMockDragEnv();
      try {
        const { screen, render, userEvent } = await createDOM();
        await render(
          <Drawer.Root side="bottom" defaultOpen>
            <Drawer.Content>
              <Drawer.Handle threshold={120}>grip</Drawer.Handle>
            </Drawer.Content>
          </Drawer.Root>,
        );

        const content = query(screen, 'content');
        mockRect(content, 320, 400);

        // 100px is below custom threshold 120px
        await userEvent('[data-leve-drawer-handle]', 'pointerdown', {
          button: 0,
          pointerType: 'mouse',
          clientX: 100,
          clientY: 100,
          pointerId: 1,
        });
        env.dispatchPointer('pointermove', 100, 200, 1);
        env.flushRaf();
        env.dispatchPointer('pointerup', 100, 200, 1);
        await flushRender(userEvent, screen);
        expect(content?.getAttribute('data-state')).toBe('open');
        expect(content?.getAttribute('data-drag')).toBe('cancel');

        // pointercancel cancels active drag even past threshold
        await userEvent('[data-leve-drawer-handle]', 'pointerdown', {
          button: 0,
          pointerType: 'mouse',
          clientX: 100,
          clientY: 100,
          pointerId: 2,
        });
        env.dispatchPointer('pointermove', 100, 260, 2);
        env.flushRaf();
        env.dispatchPointer('pointercancel', 100, 260, 2);
        await flushRender(userEvent, screen);

        expect(env.mockWindow.totalActiveListeners()).toBe(0);
        expect(content?.getAttribute('data-state')).toBe('open');
        expect(content?.getAttribute('data-drag')).toBe('cancel');
        expect(content?.hasAttribute('data-dragging')).toBe(false);
        expect(content?.getAttribute('style') ?? '').not.toContain('--leve-drawer-drag-y');

        // Reaching 120px closes
        await userEvent('[data-leve-drawer-handle]', 'pointerdown', {
          button: 0,
          pointerType: 'mouse',
          clientX: 100,
          clientY: 100,
          pointerId: 3,
        });
        env.dispatchPointer('pointermove', 100, 220, 3);
        env.flushRaf();
        env.dispatchPointer('pointerup', 100, 220, 3);
        await flushRender(userEvent, screen);
        expect(content?.getAttribute('data-state')).toBe('closed');
      } finally {
        env.restore();
      }
    });

    it('クリック未満の移動・右クリック・disabled・Handle 内インタラクティブ要素ではドラッグを開始しない', async () => {
      const env = createMockDragEnv();
      try {
        const { screen, render, userEvent } = await createDOM();
        await render(
          <>
            <Drawer.Root side="bottom" defaultOpen>
              <Drawer.Content>
                <Drawer.Handle>
                  <button type="button" id="inner-btn">
                    Action
                  </button>
                  <Drawer.Close id="inner-close">Close</Drawer.Close>
                </Drawer.Handle>
              </Drawer.Content>
            </Drawer.Root>
            <Drawer.Root side="bottom" defaultOpen>
              <Drawer.Content>
                <Drawer.Handle id="disabled-handle" disabled>
                  disabled
                </Drawer.Handle>
              </Drawer.Content>
            </Drawer.Root>
          </>,
        );

        const [firstContent, secondContent] = screen.querySelectorAll('[data-leve-drawer-content]');
        const firstHandle = screen.querySelector('[data-leve-drawer-handle]');
        if (!firstHandle) throw new Error('Expected Drawer.Handle to render');
        mockRect(firstContent, 320, 400);
        mockRect(secondContent, 320, 400);

        // Bare click (< 2px)
        await userEvent(firstHandle, 'pointerdown', {
          button: 0,
          pointerType: 'mouse',
          clientX: 100,
          clientY: 100,
          pointerId: 1,
        });
        env.dispatchPointer('pointermove', 100, 101, 1);
        env.flushRaf();
        env.dispatchPointer('pointerup', 100, 101, 1);
        await flushRender(userEvent, screen);
        expect(firstContent.hasAttribute('data-drag')).toBe(false);
        expect(firstContent.getAttribute('data-state')).toBe('open');

        // Right-click (button: 2)
        await userEvent(firstHandle, 'pointerdown', {
          button: 2,
          pointerType: 'mouse',
          clientX: 100,
          clientY: 100,
          pointerId: 2,
        });
        expect(env.mockWindow.totalActiveListeners()).toBe(0);

        // Disabled handle
        await userEvent('#disabled-handle', 'pointerdown', {
          button: 0,
          pointerType: 'mouse',
          clientX: 100,
          clientY: 100,
          pointerId: 3,
        });
        expect(env.mockWindow.totalActiveListeners()).toBe(0);

        // Interactive button inside handle (pass target explicitly because Qwik testing trigger() leaves event.target unset)
        const innerBtn = screen.querySelector('#inner-btn');
        await userEvent('#inner-btn', 'pointerdown', {
          button: 0,
          pointerType: 'mouse',
          clientX: 100,
          clientY: 100,
          pointerId: 4,
          target: innerBtn,
        });
        expect(env.mockWindow.totalActiveListeners()).toBe(0);

        // Drawer.Close inside handle still closes on click
        await userEvent('#inner-close', 'click');
        expect(firstContent.getAttribute('data-state')).toBe('closed');
      } finally {
        env.restore();
      }
    });

    it('modal モードでも非モーダルと同様にドラッグで閉じられる', async () => {
      const env = createMockDragEnv();
      try {
        const changes: boolean[] = [];
        const { screen, render, userEvent } = await createDOM();
        await render(
          <Drawer.Root modal side="right" defaultOpen onOpenChange$={(v) => changes.push(v)}>
            <Drawer.Content>
              <Drawer.Handle>grip</Drawer.Handle>
            </Drawer.Content>
          </Drawer.Root>,
        );

        const content = query(screen, 'content');
        mockRect(content, 320, 400);
        expect(content?.getAttribute('aria-modal')).toBe('true');

        await userEvent('[data-leve-drawer-handle]', 'pointerdown', {
          button: 0,
          pointerType: 'mouse',
          clientX: 100,
          clientY: 100,
          pointerId: 1,
        });
        env.dispatchPointer('pointermove', 200, 100, 1);
        env.flushRaf();
        env.dispatchPointer('pointerup', 200, 100, 1);
        await flushRender(userEvent, screen);

        expect(content?.getAttribute('data-state')).toBe('closed');
        expect(changes).toEqual([false]);
        expect(env.mockWindow.totalActiveListeners()).toBe(0);
      } finally {
        env.restore();
      }
    });

    it('bind:open で閉じるのを拒否したとき data-drag="cancel" に戻って開いたままになる', async () => {
      const env = createMockDragEnv();
      try {
        const calls: boolean[] = [];
        const VetoDrawer = component$(() => {
          const open = useSignal(true);
          return (
            <Drawer.Root
              side="bottom"
              bind:open={open}
              onOpenChange$={(next) => {
                calls.push(next);
                if (!next) {
                  open.value = true;
                }
              }}
            >
              <Drawer.Content>
                <Drawer.Handle>grip</Drawer.Handle>
              </Drawer.Content>
            </Drawer.Root>
          );
        });

        const { screen, render, userEvent } = await createDOM();
        await render(<VetoDrawer />);

        const content = query(screen, 'content');
        mockRect(content, 320, 400);

        await userEvent('[data-leve-drawer-handle]', 'pointerdown', {
          button: 0,
          pointerType: 'mouse',
          clientX: 100,
          clientY: 100,
          pointerId: 1,
        });
        env.dispatchPointer('pointermove', 100, 220, 1);
        env.flushRaf();
        env.dispatchPointer('pointerup', 100, 220, 1);
        await flushRender(userEvent, screen);

        expect(calls).toEqual([false]);
        expect(content?.getAttribute('data-state')).toBe('open');
        expect(content?.getAttribute('data-drag')).toBe('cancel');
        expect(content?.getAttribute('style') ?? '').not.toContain('--leve-drawer-drag-y');
      } finally {
        env.restore();
      }
    });

    it('ドラッグ中に外部 close / disabled 化 / side 変更 / Handle アンマウント / Root アンマウントが起きてもリスナーを残さない', async () => {
      const env = createMockDragEnv();
      try {
        const DynamicDrawer = component$(() => {
          const mounted = useSignal(true);
          const showHandle = useSignal(true);
          const open = useSignal(true);
          const disabled = useSignal(false);
          const side = useSignal<'bottom' | 'right'>('bottom');
          return (
            <>
              <button type="button" id="close" onClick$={() => (open.value = false)}>
                close
              </button>
              <button type="button" id="open" onClick$={() => (open.value = true)}>
                open
              </button>
              <button type="button" id="disable" onClick$={() => (disabled.value = true)}>
                disable
              </button>
              <button type="button" id="enable" onClick$={() => (disabled.value = false)}>
                enable
              </button>
              <button type="button" id="flip" onClick$={() => (side.value = 'right')}>
                flip
              </button>
              <button type="button" id="hide-handle" onClick$={() => (showHandle.value = false)}>
                hide
              </button>
              <button type="button" id="show-handle" onClick$={() => (showHandle.value = true)}>
                show
              </button>
              <button type="button" id="unmount" onClick$={() => (mounted.value = false)}>
                unmount
              </button>
              {mounted.value && (
                <Drawer.Root side={side.value} bind:open={open}>
                  <Drawer.Content>
                    {showHandle.value && (
                      <Drawer.Handle disabled={disabled.value}>grip</Drawer.Handle>
                    )}
                  </Drawer.Content>
                </Drawer.Root>
              )}
            </>
          );
        });

        const { screen, render, userEvent } = await createDOM();
        await render(<DynamicDrawer />);

        const startDrag = async (pointerId: number) => {
          mockRect(query(screen, 'content'), 320, 400);
          await userEvent('[data-leve-drawer-handle]', 'pointerdown', {
            button: 0,
            pointerType: 'mouse',
            clientX: 100,
            clientY: 100,
            pointerId,
          });
          env.dispatchPointer('pointermove', 100, 140, pointerId);
          env.flushRaf();
          expect(env.mockWindow.totalActiveListeners()).toBe(5);
        };

        // 1. External close
        await startDrag(1);
        await userEvent('#close', 'click');
        await flushRender(userEvent, screen);
        expect(env.mockWindow.totalActiveListeners()).toBe(0);

        // 2. Disable handle mid-drag
        await userEvent('#open', 'click');
        await startDrag(2);
        await userEvent('#disable', 'click');
        await flushRender(userEvent, screen);
        expect(env.mockWindow.totalActiveListeners()).toBe(0);

        // 3. Side change mid-drag
        await userEvent('#enable', 'click');
        await startDrag(3);
        await userEvent('#flip', 'click');
        await flushRender(userEvent, screen);
        expect(env.mockWindow.totalActiveListeners()).toBe(0);
        expect(query(screen, 'content')?.hasAttribute('data-drag')).toBe(false);

        // 4. Unmount handle mid-drag
        mockRect(query(screen, 'content'), 320, 400);
        await userEvent('[data-leve-drawer-handle]', 'pointerdown', {
          button: 0,
          pointerType: 'mouse',
          clientX: 100,
          clientY: 100,
          pointerId: 4,
        });
        env.dispatchPointer('pointermove', 140, 100, 4);
        env.flushRaf();
        expect(env.mockWindow.totalActiveListeners()).toBe(5);
        await userEvent('#hide-handle', 'click');
        await flushRender(userEvent, screen);
        expect(env.mockWindow.totalActiveListeners()).toBe(0);

        // 5. Unmount root mid-drag
        await userEvent('#show-handle', 'click');
        mockRect(query(screen, 'content'), 320, 400);
        await userEvent('[data-leve-drawer-handle]', 'pointerdown', {
          button: 0,
          pointerType: 'mouse',
          clientX: 100,
          clientY: 100,
          pointerId: 5,
        });
        env.dispatchPointer('pointermove', 140, 100, 5);
        env.flushRaf();
        expect(env.mockWindow.totalActiveListeners()).toBe(5);
        await userEvent('#unmount', 'click');
        await flushRender(userEvent, screen);
        expect(env.mockWindow.totalActiveListeners()).toBe(0);
      } finally {
        env.restore();
      }
    });

    it('sync$ バッファ中に完結した高速ドラッグも取りこぼさず閉じる', async () => {
      const env = createMockDragEnv();
      try {
        const changes: boolean[] = [];
        const { screen, render, userEvent } = await createDOM();
        await render(
          <Drawer.Root side="bottom" defaultOpen onOpenChange$={(v) => changes.push(v)}>
            <Drawer.Content>
              <Drawer.Handle>grip</Drawer.Handle>
            </Drawer.Content>
          </Drawer.Root>,
        );

        const content = query(screen, 'content');
        mockRect(content, 320, 400);

        let triggered = false;
        env.mockWindow.onListenerAdded = (type) => {
          if (type === 'pointercancel' && !triggered) {
            triggered = true;
            env.dispatchPointer('pointermove', 100, 210, 7);
            env.dispatchPointer('pointerup', 100, 210, 7);
          }
        };

        await userEvent('[data-leve-drawer-handle]', 'pointerdown', {
          button: 0,
          pointerType: 'mouse',
          clientX: 100,
          clientY: 100,
          pointerId: 7,
        });
        await flushRender(userEvent, screen);

        expect(triggered).toBe(true);
        expect(env.mockWindow.totalActiveListeners()).toBe(0);
        expect(content?.getAttribute('data-state')).toBe('closed');
        expect(content?.getAttribute('data-drag')).toBe('end');
        expect(changes).toEqual([false]);
      } finally {
        env.restore();
      }
    });
  });
});
