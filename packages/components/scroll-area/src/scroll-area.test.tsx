import { $, component$, useSignal } from '@builder.io/qwik';
import { createDOM } from '@builder.io/qwik/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ScrollArea, type ScrollAreaEdge } from './index';
import {
  computeAxisMetrics,
  computeDragScroll,
  computeEdgeState,
  computeTrackJumpScroll,
  getEnteredEdges,
  isScrollbarVisible,
  mergeViewportStyle,
} from './scroll-area-math';
import { cleanupScrollAreaRuntime } from './scroll-area-runtime';

async function flush(userEvent: Awaited<ReturnType<typeof createDOM>>['userEvent']) {
  await userEvent('[data-leve-scroll-area-content]', 'noop');
  await new Promise((resolve) => setTimeout(resolve, 0));
  await userEvent('[data-leve-scroll-area-content]', 'noop');
}

async function flushFakeTimers(userEvent: Awaited<ReturnType<typeof createDOM>>['userEvent']) {
  await userEvent('[data-leve-scroll-area-content]', 'noop');
  vi.advanceTimersByTime(0);
  await userEvent('[data-leve-scroll-area-content]', 'noop');
}

function dispatchNativeEvent(
  target: EventTarget,
  doc: Document,
  type: string,
  props?: Record<string, unknown>,
) {
  const event = doc.createEvent('Event');
  event.initEvent(type, false, false);
  if (props) {
    Object.assign(event, props);
  }
  target.dispatchEvent(event);
}

interface MockResizeObserverEntry {
  callback: ResizeObserverCallback;
  targets: Set<Element>;
}

function installMockResizeObserver() {
  const original = globalThis.ResizeObserver;
  const instances: MockResizeObserverEntry[] = [];

  class MockResizeObserver implements ResizeObserver {
    private entry: MockResizeObserverEntry;

    constructor(callback: ResizeObserverCallback) {
      this.entry = { callback, targets: new Set() };
      instances.push(this.entry);
    }

    observe(target: Element): void {
      this.entry.targets.add(target);
    }

    unobserve(target: Element): void {
      this.entry.targets.delete(target);
    }

    disconnect(): void {
      this.entry.targets.clear();
    }
  }

  globalThis.ResizeObserver = MockResizeObserver;

  return {
    triggerAll() {
      for (const instance of instances) {
        if (instance.targets.size > 0) {
          instance.callback([], {} as ResizeObserver);
        }
      }
    },
    restore() {
      globalThis.ResizeObserver = original;
    },
  };
}

function mockBoxDimensions(
  element: Element | null,
  dims: Partial<
    Record<
      | 'clientHeight'
      | 'scrollHeight'
      | 'clientWidth'
      | 'scrollWidth'
      | 'offsetWidth'
      | 'offsetHeight',
      number
    >
  >,
) {
  if (!element) throw new Error('Expected element to mock dimensions');
  for (const [key, value] of Object.entries(dims)) {
    Object.defineProperty(element, key, {
      configurable: true,
      get: () => value,
    });
  }
}

function mockBoundingRect(
  element: Element | null,
  rect: { left: number; top: number; width: number; height: number },
) {
  if (!element) throw new Error('Expected element to mock bounding rect');
  Object.defineProperty(element, 'getBoundingClientRect', {
    configurable: true,
    value: () => ({
      left: rect.left,
      top: rect.top,
      right: rect.left + rect.width,
      bottom: rect.top + rect.height,
      width: rect.width,
      height: rect.height,
      x: rect.left,
      y: rect.top,
      toJSON: () => ({}),
    }),
  });
}

const activeScreens: HTMLElement[] = [];

function cleanupTrackedDOMs() {
  while (activeScreens.length > 0) {
    const screen = activeScreens.pop();
    if (!screen) continue;
    for (const root of Array.from(
      screen.querySelectorAll<HTMLElement>('[data-leve-scroll-area]'),
    )) {
      cleanupScrollAreaRuntime(root);
    }
  }
}

async function createScrollAreaDOM() {
  cleanupTrackedDOMs();
  const dom = await createDOM();
  activeScreens.push(dom.screen);
  return dom;
}

describe('ScrollArea', () => {
  afterEach(cleanupTrackedDOMs);
  it('renders all parts with data-leve-scroll-area* attributes and forwards arbitrary props', async () => {
    const clicked = { count: 0 };
    const { screen, render, userEvent } = await createScrollAreaDOM();

    await render(
      <ScrollArea.Root class="custom-root" data-testid="sa-root" type="always">
        <ScrollArea.Viewport
          class="custom-viewport"
          aria-label="Notifications"
          style={{ maxHeight: '200px' }}
          onClick$={$(() => {
            clicked.count++;
          })}
        >
          <ScrollArea.Content class="custom-content">Content body</ScrollArea.Content>
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar orientation="vertical" class="custom-vbar">
          <ScrollArea.Thumb class="custom-vthumb" />
        </ScrollArea.Scrollbar>
        <ScrollArea.Scrollbar orientation="horizontal" class="custom-hbar">
          <ScrollArea.Thumb class="custom-hthumb" />
        </ScrollArea.Scrollbar>
        <ScrollArea.Corner class="custom-corner" />
      </ScrollArea.Root>,
    );

    const root = screen.querySelector('[data-leve-scroll-area]');
    const viewport = screen.querySelector('[data-leve-scroll-area-viewport]');
    const content = screen.querySelector('[data-leve-scroll-area-content]');
    const scrollbars = Array.from(screen.querySelectorAll('[data-leve-scroll-area-scrollbar]'));
    const thumbs = Array.from(screen.querySelectorAll('[data-leve-scroll-area-thumb]'));
    const corner = screen.querySelector('[data-leve-scroll-area-corner]');

    expect(root?.getAttribute('class')).toBe('custom-root');
    expect(root?.getAttribute('data-testid')).toBe('sa-root');
    expect(root?.getAttribute('style')).toContain('--leve-scroll-area-corner-width:0px');
    expect(root?.getAttribute('style')).toContain('--leve-scroll-area-corner-height:0px');

    expect(viewport?.getAttribute('class')).toBe('custom-viewport');
    expect(viewport?.getAttribute('aria-label')).toBe('Notifications');
    expect(viewport?.getAttribute('style')).toContain('max-height:200px');
    expect(viewport?.getAttribute('style')).toContain('scrollbar-width:none');
    expect(viewport?.hasAttribute('tabindex')).toBe(false);

    expect(content?.getAttribute('class')).toBe('custom-content');
    expect(content?.textContent).toBe('Content body');

    expect(scrollbars).toHaveLength(2);
    expect(scrollbars[0]?.getAttribute('data-orientation')).toBe('vertical');
    expect(scrollbars[0]?.getAttribute('data-state')).toBe('visible');
    expect(scrollbars[1]?.getAttribute('data-orientation')).toBe('horizontal');
    expect(scrollbars[1]?.getAttribute('data-state')).toBe('visible');

    expect(thumbs).toHaveLength(2);
    expect(thumbs[0]?.getAttribute('data-orientation')).toBe('vertical');
    expect(thumbs[0]?.getAttribute('data-state')).toBe('idle');
    expect(thumbs[1]?.getAttribute('data-orientation')).toBe('horizontal');
    expect(thumbs[1]?.getAttribute('data-state')).toBe('idle');

    expect(corner?.getAttribute('class')).toBe('custom-corner');
    expect(corner?.getAttribute('data-state')).toBe('visible');
    expect(corner?.hasAttribute('hidden')).toBe(false);

    await userEvent('[data-leve-scroll-area-viewport]', 'click');
    expect(clicked.count).toBe(1);
  });

  it('sets tabindex="0" on Viewport only when overflowing and preserves explicit tabIndex', async () => {
    const ro = installMockResizeObserver();
    try {
      const { screen, render, userEvent } = await createScrollAreaDOM();
      await render(
        <ScrollArea.Root type="auto">
          <ScrollArea.Viewport>
            <ScrollArea.Content>Items</ScrollArea.Content>
          </ScrollArea.Viewport>
          <ScrollArea.Scrollbar orientation="vertical">
            <ScrollArea.Thumb />
          </ScrollArea.Scrollbar>
        </ScrollArea.Root>,
      );

      const viewport = screen.querySelector('[data-leve-scroll-area-viewport]');
      const scrollbar = screen.querySelector('[data-leve-scroll-area-scrollbar]');
      expect(viewport?.hasAttribute('tabindex')).toBe(false);
      expect(scrollbar?.hasAttribute('hidden')).toBe(true);

      mockBoxDimensions(viewport, { clientHeight: 100, scrollHeight: 400 });
      mockBoxDimensions(scrollbar, { clientHeight: 100, offsetWidth: 8 });
      ro.triggerAll();
      await flush(userEvent);

      expect(viewport?.getAttribute('tabindex')).toBe('0');
      expect(viewport?.hasAttribute('data-overflow-y')).toBe(true);
      expect(viewport?.hasAttribute('data-overflow-y-start')).toBe(false);
      expect(viewport?.hasAttribute('data-overflow-y-end')).toBe(true);
      expect(scrollbar?.hasAttribute('hidden')).toBe(false);
      expect(scrollbar?.getAttribute('data-state')).toBe('visible');
      expect(scrollbar?.getAttribute('style')).toContain('--leve-scroll-area-thumb-height:25px');

      const explicit = await createScrollAreaDOM();
      await explicit.render(
        <ScrollArea.Root>
          <ScrollArea.Viewport tabIndex={-1}>
            <ScrollArea.Content>Explicit</ScrollArea.Content>
          </ScrollArea.Viewport>
        </ScrollArea.Root>,
      );
      expect(
        explicit.screen.querySelector('[data-leve-scroll-area-viewport]')?.getAttribute('tabindex'),
      ).toBe('-1');
    } finally {
      ro.restore();
    }
  });

  it('handles hover, scroll, auto, and always visibility modes with scrollHideDelay', async () => {
    vi.useFakeTimers();
    const ro = installMockResizeObserver();
    try {
      // Hover mode
      const hoverDom = await createScrollAreaDOM();
      await hoverDom.render(
        <ScrollArea.Root type="hover" scrollHideDelay={300}>
          <ScrollArea.Viewport>
            <ScrollArea.Content>Long text</ScrollArea.Content>
          </ScrollArea.Viewport>
          <ScrollArea.Scrollbar orientation="vertical">
            <ScrollArea.Thumb />
          </ScrollArea.Scrollbar>
        </ScrollArea.Root>,
      );
      const hoverViewport = hoverDom.screen.querySelector('[data-leve-scroll-area-viewport]');
      const hoverBar = hoverDom.screen.querySelector('[data-leve-scroll-area-scrollbar]');
      mockBoxDimensions(hoverViewport, { clientHeight: 100, scrollHeight: 300 });
      mockBoxDimensions(hoverBar, { clientHeight: 100 });
      ro.triggerAll();
      await flushFakeTimers(hoverDom.userEvent);

      expect(hoverBar?.getAttribute('data-state')).toBe('hidden');
      expect(hoverBar?.hasAttribute('hidden')).toBe(false);

      // Touch pointerenter should not trigger hover visibility
      await hoverDom.userEvent('[data-leve-scroll-area]', 'pointerenter', {
        pointerType: 'touch',
      });
      expect(hoverBar?.getAttribute('data-state')).toBe('hidden');

      await hoverDom.userEvent('[data-leve-scroll-area]', 'pointerenter', {
        pointerType: 'mouse',
      });
      expect(hoverBar?.getAttribute('data-state')).toBe('visible');

      await hoverDom.userEvent('[data-leve-scroll-area]', 'pointerleave', {
        pointerType: 'mouse',
      });
      expect(hoverBar?.getAttribute('data-state')).toBe('visible');

      vi.advanceTimersByTime(300);
      await flushFakeTimers(hoverDom.userEvent);
      expect(hoverBar?.getAttribute('data-state')).toBe('hidden');

      // Scroll mode
      const scrollDom = await createScrollAreaDOM();
      await scrollDom.render(
        <ScrollArea.Root type="scroll" scrollHideDelay={400}>
          <ScrollArea.Viewport>
            <ScrollArea.Content>Long text</ScrollArea.Content>
          </ScrollArea.Viewport>
          <ScrollArea.Scrollbar orientation="vertical">
            <ScrollArea.Thumb />
          </ScrollArea.Scrollbar>
        </ScrollArea.Root>,
      );
      const scrollViewport = scrollDom.screen.querySelector<HTMLElement>(
        '[data-leve-scroll-area-viewport]',
      );
      const scrollBar = scrollDom.screen.querySelector('[data-leve-scroll-area-scrollbar]');
      mockBoxDimensions(scrollViewport, { clientHeight: 100, scrollHeight: 400 });
      mockBoxDimensions(scrollBar, { clientHeight: 100 });
      ro.triggerAll();
      await flushFakeTimers(scrollDom.userEvent);

      await scrollDom.userEvent('[data-leve-scroll-area]', 'pointerenter', {
        pointerType: 'mouse',
      });
      expect(scrollBar?.getAttribute('data-state')).toBe('hidden');

      if (!scrollViewport) throw new Error('Expected scrollViewport');
      scrollViewport.scrollTop = 80;
      dispatchNativeEvent(scrollViewport, scrollViewport.ownerDocument, 'scroll');
      await flushFakeTimers(scrollDom.userEvent);
      expect(scrollBar?.getAttribute('data-state')).toBe('visible');
      expect(scrollBar?.hasAttribute('data-scrolling')).toBe(true);
      expect(scrollViewport.hasAttribute('data-overflow-y-start')).toBe(true);
      expect(scrollViewport.hasAttribute('data-overflow-y-end')).toBe(true);

      // Hovering over the visible scrollbar pauses hiding
      await scrollDom.userEvent('[data-leve-scroll-area-scrollbar]', 'pointerenter', {
        pointerType: 'mouse',
      });
      vi.advanceTimersByTime(500);
      await flushFakeTimers(scrollDom.userEvent);
      expect(scrollBar?.getAttribute('data-state')).toBe('visible');
      expect(scrollBar?.hasAttribute('data-scrolling')).toBe(false);

      await scrollDom.userEvent('[data-leve-scroll-area-scrollbar]', 'pointerleave', {
        pointerType: 'mouse',
      });
      vi.advanceTimersByTime(400);
      await flushFakeTimers(scrollDom.userEvent);
      expect(scrollBar?.getAttribute('data-state')).toBe('hidden');
    } finally {
      vi.useRealTimers();
      ro.restore();
    }
  });

  it('shows Corner and exposes corner dimensions only when both axes overflow in auto mode', async () => {
    const ro = installMockResizeObserver();
    try {
      const { screen, render, userEvent } = await createScrollAreaDOM();
      await render(
        <ScrollArea.Root type="auto">
          <ScrollArea.Viewport>
            <ScrollArea.Content>Wide & tall content</ScrollArea.Content>
          </ScrollArea.Viewport>
          <ScrollArea.Scrollbar orientation="vertical">
            <ScrollArea.Thumb />
          </ScrollArea.Scrollbar>
          <ScrollArea.Scrollbar orientation="horizontal">
            <ScrollArea.Thumb />
          </ScrollArea.Scrollbar>
          <ScrollArea.Corner />
        </ScrollArea.Root>,
      );

      const root = screen.querySelector('[data-leve-scroll-area]');
      const viewport = screen.querySelector('[data-leve-scroll-area-viewport]');
      const scrollbars = Array.from(screen.querySelectorAll('[data-leve-scroll-area-scrollbar]'));
      const corner = screen.querySelector('[data-leve-scroll-area-corner]');

      // Only vertical overflow initially
      mockBoxDimensions(viewport, {
        clientHeight: 100,
        scrollHeight: 300,
        clientWidth: 200,
        scrollWidth: 200,
      });
      mockBoxDimensions(scrollbars[0], { clientHeight: 100, offsetWidth: 10 });
      mockBoxDimensions(scrollbars[1], { clientWidth: 200, offsetHeight: 10 });
      ro.triggerAll();
      await flush(userEvent);

      expect(corner?.hasAttribute('hidden')).toBe(true);
      expect(root?.getAttribute('style')).toContain('--leve-scroll-area-corner-width:0px');

      // Add horizontal overflow
      mockBoxDimensions(viewport, {
        clientHeight: 100,
        scrollHeight: 300,
        clientWidth: 200,
        scrollWidth: 500,
      });
      ro.triggerAll();
      await flush(userEvent);

      expect(viewport?.hasAttribute('data-overflow-x')).toBe(true);
      expect(scrollbars[1]?.hasAttribute('hidden')).toBe(false);
      expect(corner?.hasAttribute('hidden')).toBe(false);
      expect(corner?.getAttribute('data-state')).toBe('visible');
      expect(root?.getAttribute('style')).toContain('--leve-scroll-area-corner-width:10px');
      expect(root?.getAttribute('style')).toContain('--leve-scroll-area-corner-height:10px');
    } finally {
      ro.restore();
    }
  });

  it('supports dynamic content size changes, track click jumping, and pointer dragging including RTL', async () => {
    const ro = installMockResizeObserver();
    try {
      const DynamicDemo = component$(() => {
        const expanded = useSignal(false);
        return (
          <div>
            <button
              type="button"
              data-testid="toggle"
              onClick$={$(() => {
                expanded.value = !expanded.value;
              })}
            >
              Toggle
            </button>
            <div dir="rtl">
              <ScrollArea.Root type="auto">
                <ScrollArea.Viewport>
                  <ScrollArea.Content>{expanded.value ? 'Expanded' : 'Compact'}</ScrollArea.Content>
                </ScrollArea.Viewport>
                <ScrollArea.Scrollbar orientation="vertical">
                  <ScrollArea.Thumb />
                </ScrollArea.Scrollbar>
                <ScrollArea.Scrollbar orientation="horizontal">
                  <ScrollArea.Thumb />
                </ScrollArea.Scrollbar>
              </ScrollArea.Root>
            </div>
          </div>
        );
      });

      const { screen, render, userEvent } = await createScrollAreaDOM();
      await render(<DynamicDemo />);

      const root = screen.querySelector('[data-leve-scroll-area]');
      const viewport = screen.querySelector<HTMLElement>('[data-leve-scroll-area-viewport]');
      const scrollbars = Array.from(screen.querySelectorAll('[data-leve-scroll-area-scrollbar]'));
      const thumbs = Array.from(screen.querySelectorAll('[data-leve-scroll-area-thumb]'));
      if (!root || !viewport) throw new Error('Expected root and viewport');

      mockBoxDimensions(viewport, {
        clientHeight: 100,
        scrollHeight: 400,
        clientWidth: 200,
        scrollWidth: 800,
      });
      mockBoxDimensions(scrollbars[0], { clientHeight: 100, offsetWidth: 8 });
      mockBoxDimensions(scrollbars[1], { clientWidth: 200, offsetHeight: 8 });
      mockBoundingRect(scrollbars[0], { left: 0, top: 0, width: 8, height: 100 });
      mockBoundingRect(scrollbars[1], { left: 0, top: 92, width: 200, height: 8 });

      await userEvent('[data-testid="toggle"]', 'click');
      ro.triggerAll();
      await flush(userEvent);

      // Track click near bottom of vertical scrollbar jumps scrollTop
      await userEvent(
        '[data-leve-scroll-area-scrollbar][data-orientation="vertical"]',
        'pointerdown',
        {
          button: 0,
          pointerType: 'mouse',
          clientX: 4,
          clientY: 75,
        },
      );
      expect(viewport.scrollTop).toBeGreaterThan(200);
      expect(thumbs[0]?.getAttribute('data-state')).toBe('dragging');

      dispatchNativeEvent(root.ownerDocument, root.ownerDocument, 'pointerup');
      await flush(userEvent);
      expect(thumbs[0]?.getAttribute('data-state')).toBe('idle');

      // Drag horizontal thumb leftward in RTL -> scrollLeft becomes negative
      viewport.scrollLeft = 0;
      await userEvent(
        '[data-leve-scroll-area-thumb][data-orientation="horizontal"]',
        'pointerdown',
        {
          button: 0,
          pointerType: 'mouse',
          clientX: 175,
          clientY: 96,
        },
      );
      expect(thumbs[1]?.getAttribute('data-state')).toBe('dragging');

      dispatchNativeEvent(root.ownerDocument, root.ownerDocument, 'pointermove', {
        clientX: 100,
        clientY: 96,
      });
      await flush(userEvent);

      expect(viewport.scrollLeft).toBeLessThan(0);
      expect(scrollbars[1]?.getAttribute('style')).toContain('--leve-scroll-area-thumb-offset-x:-');

      dispatchNativeEvent(root.ownerDocument, root.ownerDocument, 'pointerup');
      await flush(userEvent);
      expect(thumbs[1]?.getAttribute('data-state')).toBe('idle');
    } finally {
      ro.restore();
    }
  });

  it('invokes onReachEdge$ only on edge entry transitions and respects edgeThreshold', async () => {
    const ro = installMockResizeObserver();
    try {
      const log = { edges: [] as ScrollAreaEdge[] };
      const { screen, render, userEvent } = await createScrollAreaDOM();

      await render(
        <ScrollArea.Root
          type="auto"
          edgeThreshold={50}
          onReachEdge$={$((edge: ScrollAreaEdge) => {
            log.edges.push(edge);
          })}
        >
          <ScrollArea.Viewport>
            <ScrollArea.Content>Items</ScrollArea.Content>
          </ScrollArea.Viewport>
          <ScrollArea.Scrollbar orientation="vertical">
            <ScrollArea.Thumb />
          </ScrollArea.Scrollbar>
        </ScrollArea.Root>,
      );

      const viewport = screen.querySelector<HTMLElement>('[data-leve-scroll-area-viewport]');
      const scrollbar = screen.querySelector('[data-leve-scroll-area-scrollbar]');
      if (!viewport) throw new Error('Expected viewport');

      // Initial mount and ResizeObserver transition to overflowing must not trigger onReachEdge$
      expect(log.edges).toEqual([]);
      mockBoxDimensions(viewport, { clientHeight: 100, scrollHeight: 400 }); // maxScroll = 300
      mockBoxDimensions(scrollbar, { clientHeight: 100 });
      ro.triggerAll();
      await flush(userEvent);
      expect(log.edges).toEqual([]);

      // Above threshold (maxScroll - 60 = 240 < 250): must not fire 'bottom'
      viewport.scrollTop = 240;
      dispatchNativeEvent(viewport, viewport.ownerDocument, 'scroll');
      await flush(userEvent);
      expect(log.edges).toEqual([]);

      // Enters bottom threshold (maxScroll - 50 = 250): fires 'bottom' once
      viewport.scrollTop = 250;
      dispatchNativeEvent(viewport, viewport.ownerDocument, 'scroll');
      await flush(userEvent);
      expect(log.edges).toEqual(['bottom']);

      // Further scrolling within the bottom zone must not re-fire 'bottom'
      viewport.scrollTop = 300;
      dispatchNativeEvent(viewport, viewport.ownerDocument, 'scroll');
      await flush(userEvent);
      expect(log.edges).toEqual(['bottom']);

      // Simulating appended items via ResizeObserver resets bottom state cleanly
      mockBoxDimensions(viewport, { clientHeight: 100, scrollHeight: 600 }); // maxScroll = 500
      ro.triggerAll();
      await flush(userEvent);
      expect(log.edges).toEqual(['bottom']);

      // Reaching the new bottom threshold fires 'bottom' again
      viewport.scrollTop = 450;
      dispatchNativeEvent(viewport, viewport.ownerDocument, 'scroll');
      await flush(userEvent);
      expect(log.edges).toEqual(['bottom', 'bottom']);

      // Returning to top fires 'top'
      viewport.scrollTop = 0;
      dispatchNativeEvent(viewport, viewport.ownerDocument, 'scroll');
      await flush(userEvent);
      expect(log.edges).toEqual(['bottom', 'bottom', 'top']);
    } finally {
      ro.restore();
    }
  });

  it('does not double-fire on track jump + native scroll and detects LTR/RTL horizontal edges', async () => {
    const ro = installMockResizeObserver();
    try {
      // Vertical track click jump followed by native scroll at same position
      const trackLog = { edges: [] as ScrollAreaEdge[] };
      const trackDom = await createScrollAreaDOM();
      await trackDom.render(
        <ScrollArea.Root
          type="auto"
          onReachEdge$={$((edge: ScrollAreaEdge) => {
            trackLog.edges.push(edge);
          })}
        >
          <ScrollArea.Viewport>
            <ScrollArea.Content>Items</ScrollArea.Content>
          </ScrollArea.Viewport>
          <ScrollArea.Scrollbar orientation="vertical">
            <ScrollArea.Thumb />
          </ScrollArea.Scrollbar>
        </ScrollArea.Root>,
      );

      const vViewport = trackDom.screen.querySelector<HTMLElement>(
        '[data-leve-scroll-area-viewport]',
      );
      const vBar = trackDom.screen.querySelector('[data-leve-scroll-area-scrollbar]');
      if (!vViewport) throw new Error('Expected vertical viewport');

      mockBoxDimensions(vViewport, { clientHeight: 100, scrollHeight: 400 });
      mockBoxDimensions(vBar, { clientHeight: 100 });
      mockBoundingRect(vBar, { left: 0, top: 0, width: 8, height: 100 });
      ro.triggerAll();
      await flush(trackDom.userEvent);

      await trackDom.userEvent('[data-leve-scroll-area-scrollbar]', 'pointerdown', {
        button: 0,
        pointerType: 'mouse',
        clientX: 4,
        clientY: 98,
      });
      await flush(trackDom.userEvent);
      expect(vViewport.scrollTop).toBe(300);
      expect(trackLog.edges).toEqual(['bottom']);

      // Browser scroll event arriving afterwards at same scrollTop must not duplicate 'bottom'
      dispatchNativeEvent(vViewport, vViewport.ownerDocument, 'scroll');
      await flush(trackDom.userEvent);
      expect(trackLog.edges).toEqual(['bottom']);

      // Horizontal LTR 'end' and 'start'
      const ltrLog = { edges: [] as ScrollAreaEdge[] };
      const ltrDom = await createScrollAreaDOM();
      await ltrDom.render(
        <ScrollArea.Root
          type="auto"
          onReachEdge$={$((edge: ScrollAreaEdge) => {
            ltrLog.edges.push(edge);
          })}
        >
          <ScrollArea.Viewport>
            <ScrollArea.Content>Wide LTR</ScrollArea.Content>
          </ScrollArea.Viewport>
          <ScrollArea.Scrollbar orientation="horizontal">
            <ScrollArea.Thumb />
          </ScrollArea.Scrollbar>
        </ScrollArea.Root>,
      );
      const ltrViewport = ltrDom.screen.querySelector<HTMLElement>(
        '[data-leve-scroll-area-viewport]',
      );
      const ltrBar = ltrDom.screen.querySelector('[data-leve-scroll-area-scrollbar]');
      if (!ltrViewport) throw new Error('Expected LTR viewport');
      mockBoxDimensions(ltrViewport, { clientWidth: 100, scrollWidth: 400 });
      mockBoxDimensions(ltrBar, { clientWidth: 100 });
      ro.triggerAll();
      await flush(ltrDom.userEvent);

      ltrViewport.scrollLeft = 300;
      dispatchNativeEvent(ltrViewport, ltrViewport.ownerDocument, 'scroll');
      await flush(ltrDom.userEvent);
      expect(ltrLog.edges).toEqual(['end']);

      ltrViewport.scrollLeft = 0;
      dispatchNativeEvent(ltrViewport, ltrViewport.ownerDocument, 'scroll');
      await flush(ltrDom.userEvent);
      expect(ltrLog.edges).toEqual(['end', 'start']);

      // Horizontal RTL 'end' and 'start' with negative scrollLeft
      const rtlLog = { edges: [] as ScrollAreaEdge[] };
      const rtlDom = await createScrollAreaDOM();
      await rtlDom.render(
        <div dir="rtl">
          <ScrollArea.Root
            type="auto"
            onReachEdge$={$((edge: ScrollAreaEdge) => {
              rtlLog.edges.push(edge);
            })}
          >
            <ScrollArea.Viewport>
              <ScrollArea.Content>Wide RTL</ScrollArea.Content>
            </ScrollArea.Viewport>
            <ScrollArea.Scrollbar orientation="horizontal">
              <ScrollArea.Thumb />
            </ScrollArea.Scrollbar>
          </ScrollArea.Root>
        </div>,
      );
      const rtlViewport = rtlDom.screen.querySelector<HTMLElement>(
        '[data-leve-scroll-area-viewport]',
      );
      const rtlBar = rtlDom.screen.querySelector('[data-leve-scroll-area-scrollbar]');
      if (!rtlViewport) throw new Error('Expected RTL viewport');
      mockBoxDimensions(rtlViewport, { clientWidth: 100, scrollWidth: 400 });
      mockBoxDimensions(rtlBar, { clientWidth: 100 });
      ro.triggerAll();
      await flush(rtlDom.userEvent);

      rtlViewport.scrollLeft = -300;
      dispatchNativeEvent(rtlViewport, rtlViewport.ownerDocument, 'scroll');
      await flush(rtlDom.userEvent);
      expect(rtlLog.edges).toEqual(['end']);

      rtlViewport.scrollLeft = 0;
      dispatchNativeEvent(rtlViewport, rtlViewport.ownerDocument, 'scroll');
      await flush(rtlDom.userEvent);
      expect(rtlLog.edges).toEqual(['end', 'start']);
    } finally {
      ro.restore();
    }
  });

  it('isolates state and onReachEdge$ callbacks between nested ScrollArea instances', async () => {
    const ro = installMockResizeObserver();
    try {
      const outerLog = { edges: [] as ScrollAreaEdge[] };
      const innerLog = { edges: [] as ScrollAreaEdge[] };
      const { screen, render, userEvent } = await createScrollAreaDOM();

      await render(
        <ScrollArea.Root
          data-testid="outer-root"
          type="auto"
          onReachEdge$={$((edge: ScrollAreaEdge) => {
            outerLog.edges.push(edge);
          })}
        >
          <ScrollArea.Viewport data-testid="outer-viewport">
            <ScrollArea.Content>
              <ScrollArea.Root
                data-testid="inner-root"
                type="auto"
                onReachEdge$={$((edge: ScrollAreaEdge) => {
                  innerLog.edges.push(edge);
                })}
              >
                <ScrollArea.Viewport data-testid="inner-viewport">
                  <ScrollArea.Content>Inner items</ScrollArea.Content>
                </ScrollArea.Viewport>
                <ScrollArea.Scrollbar data-testid="inner-bar" orientation="vertical">
                  <ScrollArea.Thumb />
                </ScrollArea.Scrollbar>
              </ScrollArea.Root>
            </ScrollArea.Content>
          </ScrollArea.Viewport>
          <ScrollArea.Scrollbar data-testid="outer-bar" orientation="vertical">
            <ScrollArea.Thumb />
          </ScrollArea.Scrollbar>
        </ScrollArea.Root>,
      );

      const outerRoot = screen.querySelector('[data-testid="outer-root"]');
      const innerRoot = screen.querySelector('[data-testid="inner-root"]');
      const outerViewport = screen.querySelector<HTMLElement>('[data-testid="outer-viewport"]');
      const innerViewport = screen.querySelector<HTMLElement>('[data-testid="inner-viewport"]');
      const outerBar = screen.querySelector('[data-testid="outer-bar"]');
      const innerBar = screen.querySelector('[data-testid="inner-bar"]');
      if (!outerViewport || !innerViewport) throw new Error('Expected nested viewports');

      mockBoxDimensions(outerViewport, { clientHeight: 200, scrollHeight: 600 });
      mockBoxDimensions(innerViewport, { clientHeight: 100, scrollHeight: 300 });
      mockBoxDimensions(outerBar, { clientHeight: 200 });
      mockBoxDimensions(innerBar, { clientHeight: 100 });
      ro.triggerAll();
      await flush(userEvent);

      innerViewport.scrollTop = 200;
      dispatchNativeEvent(innerViewport, innerViewport.ownerDocument, 'scroll');
      await flush(userEvent);

      expect(innerLog.edges).toEqual(['bottom']);
      expect(outerLog.edges).toEqual([]);
      expect(innerRoot?.hasAttribute('data-scrolling')).toBe(true);
      expect(outerRoot?.hasAttribute('data-scrolling')).toBe(false);
    } finally {
      ro.restore();
    }
  });
});

describe('scroll-area-math', () => {
  it('computes LTR and RTL axis metrics with minimum thumb clamping and edge flags', () => {
    const ltrMid = computeAxisMetrics({
      viewportSize: 100,
      contentSize: 500,
      scrollPos: 200,
      trackSize: 100,
      isRtl: false,
    });
    expect(ltrMid).toEqual({
      hasOverflow: true,
      overflowStart: true,
      overflowEnd: true,
      maxScroll: 400,
      logicalScroll: 200,
      thumbSize: 20,
      thumbOffset: 40,
      signedThumbOffset: 40,
    });

    const tinyThumb = computeAxisMetrics({
      viewportSize: 50,
      contentSize: 5000,
      scrollPos: 0,
      trackSize: 100,
      minThumbSize: 18,
    });
    expect(tinyThumb.thumbSize).toBe(18);
    expect(tinyThumb.overflowStart).toBe(false);
    expect(tinyThumb.overflowEnd).toBe(true);

    const rtlEnd = computeAxisMetrics({
      viewportSize: 100,
      contentSize: 500,
      scrollPos: -400,
      trackSize: 100,
      isRtl: true,
    });
    expect(rtlEnd.logicalScroll).toBe(400);
    expect(rtlEnd.overflowStart).toBe(true);
    expect(rtlEnd.overflowEnd).toBe(false);
    expect(rtlEnd.signedThumbOffset).toBe(-80);
  });

  it('computes edge states with threshold handling and detects entered edges', () => {
    const noOverflow = computeAxisMetrics({
      viewportSize: 200,
      contentSize: 200,
      scrollPos: 0,
      trackSize: 200,
    });
    const yMid = computeAxisMetrics({
      viewportSize: 100,
      contentSize: 400, // maxScroll = 300
      scrollPos: 249,
      trackSize: 100,
    });
    expect(
      computeEdgeState({ metricsY: noOverflow, metricsX: noOverflow, edgeThreshold: 50 }),
    ).toEqual({
      top: false,
      bottom: false,
      start: false,
      end: false,
    });

    // At 249 with threshold 50 (boundary = 250): bottom is false; at 250: bottom is true
    expect(computeEdgeState({ metricsY: yMid, metricsX: noOverflow, edgeThreshold: 50 })).toEqual({
      top: false,
      bottom: false,
      start: false,
      end: false,
    });

    const yBoundary = computeAxisMetrics({
      viewportSize: 100,
      contentSize: 400,
      scrollPos: 250,
      trackSize: 100,
    });
    expect(
      computeEdgeState({ metricsY: yBoundary, metricsX: noOverflow, edgeThreshold: 50 }),
    ).toEqual({
      top: false,
      bottom: true,
      start: false,
      end: false,
    });

    // Negative / NaN thresholds fall back to OVERFLOW_EPSILON (1)
    const yNearTop = computeAxisMetrics({
      viewportSize: 100,
      contentSize: 400,
      scrollPos: 1,
      trackSize: 100,
    });
    expect(
      computeEdgeState({ metricsY: yNearTop, metricsX: noOverflow, edgeThreshold: -10 }),
    ).toEqual({
      top: true,
      bottom: false,
      start: false,
      end: false,
    });
    expect(
      computeEdgeState({ metricsY: yNearTop, metricsX: noOverflow, edgeThreshold: Number.NaN }),
    ).toEqual({
      top: true,
      bottom: false,
      start: false,
      end: false,
    });

    // RTL horizontal edge detection
    const xRtlEnd = computeAxisMetrics({
      viewportSize: 100,
      contentSize: 400,
      scrollPos: -300,
      trackSize: 100,
      isRtl: true,
    });
    expect(computeEdgeState({ metricsY: noOverflow, metricsX: xRtlEnd, edgeThreshold: 0 })).toEqual(
      {
        top: false,
        bottom: false,
        start: false,
        end: true,
      },
    );

    expect(
      getEnteredEdges(
        { top: true, bottom: false, start: false, end: false },
        { top: false, bottom: true, start: true, end: true },
      ),
    ).toEqual(['bottom', 'start', 'end']);
  });

  it('computes track jump and drag scroll positions for LTR and RTL', () => {
    expect(
      computeTrackJumpScroll({
        pointerClient: 50,
        trackRectStart: 0,
        trackRectEnd: 100,
        padStart: 0,
        padEnd: 0,
        thumbSize: 20,
        maxScroll: 400,
        isRtl: false,
      }),
    ).toBe(200);

    expect(
      computeTrackJumpScroll({
        pointerClient: 10,
        trackRectStart: 0,
        trackRectEnd: 100,
        padStart: 0,
        padEnd: 0,
        thumbSize: 20,
        maxScroll: 400,
        isRtl: true,
      }),
    ).toBe(-400);

    expect(
      computeDragScroll({
        startClient: 10,
        currentClient: 50,
        startScrollPos: 0,
        trackSize: 100,
        thumbSize: 20,
        maxScroll: 400,
        isRtl: false,
      }),
    ).toBe(200);

    expect(
      computeDragScroll({
        startClient: 90,
        currentClient: 50,
        startScrollPos: 0,
        trackSize: 100,
        thumbSize: 20,
        maxScroll: 400,
        isRtl: true,
      }),
    ).toBe(-200);
  });

  it('merges functional scrollbar-width style across style prop shapes', () => {
    expect(mergeViewportStyle(undefined)).toEqual({ scrollbarWidth: 'none' });
    expect(mergeViewportStyle({ height: '200px', scrollbarWidth: 'auto' })).toEqual({
      height: '200px',
      scrollbarWidth: 'none',
    });
    expect(mergeViewportStyle('height: 200px;')).toBe('height: 200px; scrollbar-width: none');
    expect(mergeViewportStyle('')).toBe('scrollbar-width: none');
  });

  it('determines scrollbar visibility for all four modes', () => {
    expect(
      isScrollbarVisible({
        type: 'always',
        hasOverflow: false,
        hoverVisible: false,
        scrollVisible: false,
        isDragging: false,
      }),
    ).toBe(true);
    expect(
      isScrollbarVisible({
        type: 'auto',
        hasOverflow: true,
        hoverVisible: false,
        scrollVisible: false,
        isDragging: false,
      }),
    ).toBe(true);
    expect(
      isScrollbarVisible({
        type: 'scroll',
        hasOverflow: true,
        hoverVisible: true,
        scrollVisible: false,
        isDragging: false,
      }),
    ).toBe(false);
    expect(
      isScrollbarVisible({
        type: 'hover',
        hasOverflow: true,
        hoverVisible: true,
        scrollVisible: false,
        isDragging: false,
      }),
    ).toBe(true);
    expect(
      isScrollbarVisible({
        type: 'scroll',
        hasOverflow: true,
        hoverVisible: false,
        scrollVisible: false,
        isDragging: true,
      }),
    ).toBe(true);
    expect(
      isScrollbarVisible({
        type: 'auto',
        hasOverflow: false,
        hoverVisible: true,
        scrollVisible: true,
        isDragging: true,
      }),
    ).toBe(false);
  });

  it('handles zero-overflow, padding, and clamping edge cases in track jump and drag math', () => {
    expect(
      computeAxisMetrics({
        viewportSize: 200,
        contentSize: 200,
        scrollPos: 50,
        trackSize: 100,
      }),
    ).toEqual({
      hasOverflow: false,
      overflowStart: false,
      overflowEnd: false,
      maxScroll: 0,
      logicalScroll: 0,
      thumbSize: 0,
      thumbOffset: 0,
      signedThumbOffset: 0,
    });

    expect(
      computeTrackJumpScroll({
        pointerClient: 10,
        trackRectStart: 0,
        trackRectEnd: 100,
        padStart: 10,
        padEnd: 10,
        thumbSize: 20,
        maxScroll: 300,
      }),
    ).toBe(0);

    expect(
      computeTrackJumpScroll({
        pointerClient: 95,
        trackRectStart: 0,
        trackRectEnd: 100,
        padStart: 10,
        padEnd: 10,
        thumbSize: 20,
        maxScroll: 300,
      }),
    ).toBe(300);

    expect(
      computeDragScroll({
        startClient: 50,
        currentClient: 200,
        startScrollPos: 100,
        trackSize: 20,
        thumbSize: 20,
        maxScroll: 300,
      }),
    ).toBe(100);

    expect(
      computeDragScroll({
        startClient: 0,
        currentClient: 999,
        startScrollPos: 0,
        trackSize: 100,
        thumbSize: 20,
        maxScroll: 400,
      }),
    ).toBe(400);

    expect(
      computeDragScroll({
        startClient: 100,
        currentClient: -999,
        startScrollPos: 0,
        trackSize: 100,
        thumbSize: 20,
        maxScroll: 400,
        isRtl: true,
      }),
    ).toBe(-400);
  });

  it('batches scroll and drag pointermove updates with requestAnimationFrame and avoids duplicate ResizeObserver creation on mount', async () => {
    const originalRaf = globalThis.requestAnimationFrame;
    const originalCancelRaf = globalThis.cancelAnimationFrame;
    const originalRO = globalThis.ResizeObserver;

    let roConstructions = 0;
    const roInstances: MockResizeObserverEntry[] = [];
    class CountingResizeObserver implements ResizeObserver {
      private entry: MockResizeObserverEntry;
      constructor(callback: ResizeObserverCallback) {
        roConstructions += 1;
        this.entry = { callback, targets: new Set() };
        roInstances.push(this.entry);
      }
      observe(target: Element): void {
        this.entry.targets.add(target);
      }
      unobserve(target: Element): void {
        this.entry.targets.delete(target);
      }
      disconnect(): void {
        this.entry.targets.clear();
      }
    }

    let rafIdCounter = 0;
    const rafQueue = new Map<number, FrameRequestCallback>();
    globalThis.requestAnimationFrame = (cb) => {
      const id = ++rafIdCounter;
      rafQueue.set(id, cb);
      return id;
    };
    globalThis.cancelAnimationFrame = (id) => {
      rafQueue.delete(id);
    };
    globalThis.ResizeObserver = CountingResizeObserver;

    function flushRaf() {
      const pending = Array.from(rafQueue.entries());
      rafQueue.clear();
      for (const [, cb] of pending) {
        cb(0);
      }
    }

    try {
      const { screen, render, userEvent } = await createScrollAreaDOM();
      await render(
        <ScrollArea.Root type="auto">
          <ScrollArea.Viewport>
            <ScrollArea.Content>Dual axis content</ScrollArea.Content>
          </ScrollArea.Viewport>
          <ScrollArea.Scrollbar orientation="vertical">
            <ScrollArea.Thumb />
          </ScrollArea.Scrollbar>
          <ScrollArea.Scrollbar orientation="horizontal">
            <ScrollArea.Thumb />
          </ScrollArea.Scrollbar>
          <ScrollArea.Corner />
        </ScrollArea.Root>,
      );

      // Single consolidated ResizeObserver (no measureVersion++ teardown/recreate churn)
      expect(roConstructions).toBe(1);

      const root = screen.querySelector('[data-leve-scroll-area]');
      const viewport = screen.querySelector<HTMLElement>('[data-leve-scroll-area-viewport]');
      const scrollbars = Array.from(screen.querySelectorAll('[data-leve-scroll-area-scrollbar]'));
      if (!root || !viewport) throw new Error('Expected root and viewport');

      mockBoxDimensions(viewport, {
        clientHeight: 100,
        scrollHeight: 500,
        clientWidth: 100,
        scrollWidth: 500,
      });
      mockBoxDimensions(scrollbars[0], { clientHeight: 100, offsetWidth: 8 });
      mockBoxDimensions(scrollbars[1], { clientWidth: 100, offsetHeight: 8 });
      mockBoundingRect(scrollbars[0], { left: 0, top: 0, width: 8, height: 100 });
      mockBoundingRect(scrollbars[1], { left: 0, top: 92, width: 100, height: 8 });
      for (const inst of roInstances) {
        inst.callback([], {} as ResizeObserver);
      }
      await flush(userEvent);

      // Multiple pointermoves within a single frame coalesce into one rAF
      await userEvent('[data-leve-scroll-area-thumb][data-orientation="vertical"]', 'pointerdown', {
        button: 0,
        pointerType: 'mouse',
        clientX: 4,
        clientY: 10,
      });
      dispatchNativeEvent(root.ownerDocument, root.ownerDocument, 'pointermove', {
        clientX: 4,
        clientY: 30,
      });
      dispatchNativeEvent(root.ownerDocument, root.ownerDocument, 'pointermove', {
        clientX: 4,
        clientY: 50,
      });
      expect(rafQueue.size).toBe(1);
      expect(viewport.scrollTop).toBe(0);

      flushRaf();
      await flush(userEvent);
      expect(viewport.scrollTop).toBe(200);

      // Fast pointermove followed immediately by pointerup flushes the pending move
      dispatchNativeEvent(root.ownerDocument, root.ownerDocument, 'pointermove', {
        clientX: 4,
        clientY: 70,
      });
      expect(rafQueue.size).toBe(1);
      dispatchNativeEvent(root.ownerDocument, root.ownerDocument, 'pointerup');
      await flush(userEvent);
      expect(viewport.scrollTop).toBe(300);
      expect(rafQueue.size).toBe(0);

      // Multiple scroll events within a single frame coalesce into one rAF
      viewport.scrollTop = 320;
      dispatchNativeEvent(viewport, viewport.ownerDocument, 'scroll');
      viewport.scrollTop = 380;
      dispatchNativeEvent(viewport, viewport.ownerDocument, 'scroll');
      expect(rafQueue.size).toBe(1);
      flushRaf();
      await flush(userEvent);
      expect(scrollbars[0]?.getAttribute('style')).toContain(
        '--leve-scroll-area-thumb-offset-y:76px',
      );
    } finally {
      globalThis.requestAnimationFrame = originalRaf;
      globalThis.cancelAnimationFrame = originalCancelRaf;
      globalThis.ResizeObserver = originalRO;
    }
  });
});
