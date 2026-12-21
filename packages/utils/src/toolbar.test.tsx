import {
  component$,
  Slot,
  useContextProvider,
  useSignal,
  useStore,
  useTask$,
} from '@builder.io/qwik';
import { createDOM } from '@builder.io/qwik/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeToolbarTabStop,
  findToolbarItemElement,
  onToolbarItemRegistered,
  scheduleSortToolbarItems,
  sortToolbarItems,
  syncToolbarTabStop,
  type ToolbarContext,
  type ToolbarItemRegistration,
  toolbarContextId,
  useToolbarContext,
  useToolbarItem,
} from './toolbar';

const { screen: sharedScreen } = await createDOM();
const doc = sharedScreen.ownerDocument as unknown as Document;

describe('findToolbarItemElement', () => {
  it('escapes special characters in toolbar item IDs and scopes lookups to root/container', () => {
    const quoteId = 'toolbar"item]';
    const slashId = 'toolbar\\item';
    const wrapper = doc.createElement('div');

    const containerA = doc.createElement('div');
    containerA.setAttribute('q:container', 'resumed');
    const rootA = doc.createElement('div');
    rootA.setAttribute('data-leve-toolbar', '');
    const btnA = doc.createElement('button');
    btnA.setAttribute('data-leve-toolbar-item', quoteId);
    btnA.textContent = 'A';
    rootA.appendChild(btnA);
    containerA.appendChild(rootA);

    const containerB = doc.createElement('div');
    containerB.setAttribute('q:container', 'resumed');
    const rootB = doc.createElement('div');
    rootB.setAttribute('data-leve-toolbar', '');
    const btnB = doc.createElement('button');
    btnB.setAttribute('data-leve-toolbar-item', quoteId);
    btnB.textContent = 'B';
    const btnBSlash = doc.createElement('button');
    btnBSlash.setAttribute('data-leve-toolbar-item', slashId);
    btnBSlash.textContent = 'B-slash';
    rootB.appendChild(btnB);
    rootB.appendChild(btnBSlash);
    containerB.appendChild(rootB);

    wrapper.appendChild(containerA);
    wrapper.appendChild(containerB);
    doc.body.appendChild(wrapper);

    try {
      expect(findToolbarItemElement(quoteId, rootB)?.textContent).toBe('B');
      expect(findToolbarItemElement(quoteId, rootA)?.textContent).toBe('A');
      expect(findToolbarItemElement(slashId, rootB)?.textContent).toBe('B-slash');
      expect(findToolbarItemElement('missing"\\id', rootB)).toBeNull();

      // Verify combined quotes, backslashes, and newlines are escaped in the selector passed to querySelector
      // (Domino's selector engine mishandles \" and \\ together in one attribute value)
      const spy = vi.spyOn(rootB, 'querySelector');
      findToolbarItemElement('a"b\\c\nd', rootB);
      expect(spy).toHaveBeenCalledWith('[data-leve-toolbar-item="a\\"b\\\\c\\a d"]');
      spy.mockRestore();
    } finally {
      wrapper.remove();
    }
  });
});

function makeToolbarContext(
  items: ToolbarItemRegistration[],
  active: string | null = null,
  tabStop: string | null = null,
  withTabStop = true,
): ToolbarContext {
  return {
    orientation: { value: 'horizontal' },
    items,
    activeId: { value: active } as ToolbarContext['activeId'],
    ...(withTabStop ? { tabStopId: { value: tabStop } as ToolbarContext['tabStopId'] } : {}),
  } as ToolbarContext;
}

const ContextReader = component$(() => {
  const ctx = useToolbarContext();
  return <span data-orientation={ctx?.orientation.value ?? 'none'} />;
});

const ToolbarHarness = component$<{
  initialActive?: string | null;
  withTabStop?: boolean;
}>((props) => {
  const orientation = useSignal<'horizontal' | 'vertical'>('horizontal');
  const items = useStore<ToolbarItemRegistration[]>([]);
  const activeId = useSignal<string | null>(props.initialActive ?? null);
  const tabStopId = useSignal<string | null>(null);
  const ctx: ToolbarContext = {
    orientation,
    items,
    activeId,
    ...(props.withTabStop === false ? {} : { tabStopId }),
  };
  useContextProvider(toolbarContextId, ctx);

  return (
    <div data-leve-toolbar="" data-active={activeId.value ?? ''}>
      <Slot />
    </div>
  );
});

const HarnessItem = component$<{ label: string; disabled?: boolean }>((props) => {
  const disabled = useSignal(Boolean(props.disabled));
  const ref = useSignal<Element>();
  const item = useToolbarItem(disabled, ref);

  return (
    <button
      type="button"
      ref={ref}
      disabled={disabled.value}
      data-label={props.label}
      data-in-toolbar={String(item.inToolbar)}
      data-leve-toolbar-item={item.itemId}
      tabIndex={item.tabIndex.value}
      onFocus$={item.onFocus$}
    >
      {props.label}
    </button>
  );
});

const ReactiveHarnessItem = component$<{
  label: string;
  disabled: { value: boolean };
}>((props) => {
  const ref = useSignal<Element>();
  const item = useToolbarItem(props.disabled, ref);

  return (
    <button
      type="button"
      ref={ref}
      disabled={props.disabled.value}
      data-label={props.label}
      data-leve-toolbar-item={item.itemId}
      tabIndex={item.tabIndex.value}
      onFocus$={item.onFocus$}
    >
      {props.label}
    </button>
  );
});

describe('toolbar helpers', () => {
  afterEach(() => {
    doc.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('computeToolbarTabStop picks enabled active item, else first enabled, else null', () => {
    expect(computeToolbarTabStop([], null)).toBeNull();
    expect(
      computeToolbarTabStop(
        [
          { id: 'a', disabled: true },
          { id: 'b', disabled: true },
        ],
        'a',
      ),
    ).toBeNull();
    expect(
      computeToolbarTabStop(
        [
          { id: 'a', disabled: true },
          { id: 'b', disabled: false },
          { id: 'c', disabled: false },
        ],
        null,
      ),
    ).toBe('b');
    expect(
      computeToolbarTabStop(
        [
          { id: 'a', disabled: false },
          { id: 'b', disabled: false },
          { id: 'c', disabled: false },
        ],
        'c',
      ),
    ).toBe('c');
    // Falls back to first enabled when active item is disabled or missing
    expect(
      computeToolbarTabStop(
        [
          { id: 'a', disabled: false },
          { id: 'b', disabled: true },
        ],
        'b',
      ),
    ).toBe('a');
    expect(
      computeToolbarTabStop(
        [
          { id: 'a', disabled: false },
          { id: 'b', disabled: false },
        ],
        'missing',
      ),
    ).toBe('a');
  });

  it('syncToolbarTabStop updates tabStopId only when changed and ignores missing tabStopId', () => {
    const withoutTabStop = makeToolbarContext([{ id: 'a', disabled: false }], null, null, false);
    expect(() => syncToolbarTabStop(withoutTabStop)).not.toThrow();

    const ctx = makeToolbarContext(
      [
        { id: 'a', disabled: true },
        { id: 'b', disabled: false },
      ],
      null,
      null,
    );
    syncToolbarTabStop(ctx);
    expect(ctx.tabStopId?.value).toBe('b');

    ctx.activeId.value = 'b';
    syncToolbarTabStop(ctx);
    expect(ctx.tabStopId?.value).toBe('b');
  });

  it('onToolbarItemRegistered promotes active item or sets first enabled without overwriting existing stop', () => {
    const withoutTabStop = makeToolbarContext([], null, null, false);
    expect(() => onToolbarItemRegistered(withoutTabStop, 'a', false)).not.toThrow();

    const ctx = makeToolbarContext([], 'second', null);
    onToolbarItemRegistered(ctx, 'first-disabled', true);
    expect(ctx.tabStopId?.value).toBeNull();

    onToolbarItemRegistered(ctx, 'first', false);
    expect(ctx.tabStopId?.value).toBe('first');

    onToolbarItemRegistered(ctx, 'third', false);
    expect(ctx.tabStopId?.value).toBe('first');

    onToolbarItemRegistered(ctx, 'second', false);
    expect(ctx.tabStopId?.value).toBe('second');
  });

  it('sortToolbarItems sorts items by closest toolbar DOM order and skips nested toolbars', () => {
    const root = doc.createElement('div');
    root.setAttribute('data-leve-toolbar', '');

    const first = doc.createElement('button');
    first.setAttribute('data-leve-toolbar-item', 'a');
    const nested = doc.createElement('div');
    nested.setAttribute('data-leve-toolbar', '');
    const nestedBtn = doc.createElement('button');
    nestedBtn.setAttribute('data-leve-toolbar-item', 'nested');
    nested.appendChild(nestedBtn);
    const second = doc.createElement('button');
    second.setAttribute('data-leve-toolbar-item', 'b');
    const third = doc.createElement('button');
    third.setAttribute('data-leve-toolbar-item', 'c');

    root.appendChild(first);
    root.appendChild(nested);
    root.appendChild(second);
    root.appendChild(third);
    doc.body.appendChild(root);

    // Outside toolbar or <= 1 items -> false
    const orphan = doc.createElement('button');
    expect(
      sortToolbarItems(orphan, [
        { id: 'b', disabled: false },
        { id: 'a', disabled: false },
      ]),
    ).toBe(false);
    expect(sortToolbarItems(first, [{ id: 'a', disabled: false }])).toBe(false);

    // Already sorted -> false
    const sorted: ToolbarItemRegistration[] = [
      { id: 'a', disabled: false },
      { id: 'b', disabled: false },
      { id: 'c', disabled: false },
    ];
    expect(sortToolbarItems(first, sorted)).toBe(false);

    // Out of order -> sorts by DOM order and puts unknown/nested items after known ones
    const unsorted: ToolbarItemRegistration[] = [
      { id: 'c', disabled: false },
      { id: 'nested', disabled: false },
      { id: 'b', disabled: false },
      { id: 'a', disabled: false },
    ];
    expect(sortToolbarItems(first, unsorted)).toBe(true);
    expect(unsorted.map((item) => item.id)).toEqual(['a', 'b', 'c', 'nested']);
  });

  it('scheduleSortToolbarItems coalesces calls into a microtask and supports fallback resolution', async () => {
    const root = doc.createElement('div');
    root.setAttribute('data-leve-toolbar', '');
    const btnA = doc.createElement('button');
    btnA.setAttribute('data-leve-toolbar-item', 'a');
    const btnB = doc.createElement('button');
    btnB.setAttribute('data-leve-toolbar-item', 'b');
    root.appendChild(btnA);
    root.appendChild(btnB);

    const items: ToolbarItemRegistration[] = [
      { id: 'b', disabled: false },
      { id: 'a', disabled: false },
    ];
    const ctx = makeToolbarContext(items, null, 'b');

    let calls = 0;
    function fallback() {
      calls += 1;
      if (calls === 2) {
        doc.body.appendChild(root);
        return btnA;
      }
      return null;
    }

    scheduleSortToolbarItems(ctx, null, fallback);
    // Coalesced second call resets attempt counter and shares pending entry
    scheduleSortToolbarItems(ctx, btnB, undefined);

    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();

    expect(items.map((item) => item.id)).toEqual(['a', 'b']);
    expect(ctx.tabStopId?.value).toBe('a');
  });

  it('scheduleSortToolbarItems stops gracefully when element never attaches', async () => {
    vi.useFakeTimers();
    try {
      const ctx = makeToolbarContext(
        [
          { id: 'b', disabled: false },
          { id: 'a', disabled: false },
        ],
        null,
        'b',
      );
      scheduleSortToolbarItems(ctx, null, () => null);

      for (let i = 0; i < 40; i++) {
        await Promise.resolve();
        await vi.advanceTimersByTimeAsync(20);
      }

      expect(ctx.items.map((item) => item.id)).toEqual(['b', 'a']);
      expect(ctx.tabStopId?.value).toBe('b');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('useToolbarContext & useToolbarItem', () => {
  it('returns null outside Toolbar and context inside provider', async () => {
    const { screen, render } = await createDOM();
    await render(
      <div>
        <div class="outside">
          <ContextReader />
        </div>
        <div class="inside">
          <ToolbarHarness>
            <ContextReader />
          </ToolbarHarness>
        </div>
      </div>,
    );

    expect(screen.querySelector('.outside span')?.getAttribute('data-orientation')).toBe('none');
    expect(screen.querySelector('.inside span')?.getAttribute('data-orientation')).toBe(
      'horizontal',
    );
  });

  it('returns neutral state when useToolbarItem is called outside Toolbar', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(<HarnessItem label="Solo" />);

    const btn = screen.querySelector('button');
    expect(btn?.getAttribute('data-in-toolbar')).toBe('false');
    expect(btn?.hasAttribute('data-leve-toolbar-item')).toBe(false);
    expect(btn?.hasAttribute('tabindex')).toBe(false);

    await userEvent('button', 'focus');
    expect(btn?.hasAttribute('tabindex')).toBe(false);
  });

  it('manages roving tabIndex, focus tracking, dynamic disabled, and unmount cleanup', async () => {
    const DynamicToolbar = component$(() => {
      const showFirst = useSignal(true);
      const secondDisabled = useSignal(false);
      const orientation = useSignal<'horizontal' | 'vertical'>('horizontal');
      const items = useStore<ToolbarItemRegistration[]>([]);
      const activeId = useSignal<string | null>(null);
      const tabStopId = useSignal<string | null>(null);
      useTask$(({ track }) => {
        const active = track(() => activeId.value);
        const next = computeToolbarTabStop(items, active);
        if (tabStopId.value !== next) {
          tabStopId.value = next;
        }
      });
      useContextProvider(toolbarContextId, { orientation, items, activeId, tabStopId });

      const firstDisabled = useSignal(false);
      const thirdDisabled = useSignal(false);

      return (
        <div>
          <div data-leve-toolbar="">
            {showFirst.value && <ReactiveHarnessItem label="first" disabled={firstDisabled} />}
            <ReactiveHarnessItem label="second" disabled={secondDisabled} />
            <ReactiveHarnessItem label="third" disabled={thirdDisabled} />
          </div>
          <button
            type="button"
            class="disable-second"
            onClick$={() => {
              secondDisabled.value = true;
            }}
          >
            Disable second
          </button>
          <button
            type="button"
            class="remove-first"
            onClick$={() => {
              showFirst.value = false;
            }}
          >
            Remove first
          </button>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<DynamicToolbar />);

    function getTab(label: string) {
      return screen.querySelector(`[data-label="${label}"]`)?.getAttribute('tabindex');
    }

    expect(getTab('first')).toBe('0');
    expect(getTab('second')).toBe('-1');
    expect(getTab('third')).toBe('-1');

    // Focusing second moves tab stop to second
    await userEvent('[data-label="second"]', 'focus');
    expect(getTab('first')).toBe('-1');
    expect(getTab('second')).toBe('0');

    // Disabling current tab stop shifts tab stop back to first enabled item
    await userEvent('.disable-second', 'click');
    await new Promise((resolve) => setTimeout(resolve, 0));
    await userEvent(screen, 'noop');
    expect(getTab('first')).toBe('0');
    expect(getTab('second')).toBe('-1');

    // Unmounting first shifts tab stop to third (since second is disabled)
    await userEvent('.remove-first', 'click');
    await new Promise((resolve) => setTimeout(resolve, 0));
    await userEvent(screen, 'noop');
    expect(screen.querySelector('[data-label="first"]')).toBeFalsy();
    expect(getTab('third')).toBe('0');
  });

  it('computes tabIndex via fallback when toolbar context omits tabStopId', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <ToolbarHarness withTabStop={false}>
        <HarnessItem label="a" disabled />
        <HarnessItem label="b" />
        <HarnessItem label="c" />
      </ToolbarHarness>,
    );

    function getTab(label: string) {
      return screen.querySelector(`[data-label="${label}"]`)?.getAttribute('tabindex');
    }
    expect(getTab('a')).toBe('-1');
    expect(getTab('b')).toBe('0');
    expect(getTab('c')).toBe('-1');

    await userEvent('[data-label="c"]', 'focus');
    await new Promise((resolve) => setTimeout(resolve, 0));
    await userEvent(screen, 'noop');
    expect(screen.querySelector('[data-leve-toolbar]')?.getAttribute('data-active')).toBe(
      screen.querySelector('[data-label="c"]')?.getAttribute('data-leve-toolbar-item'),
    );
    expect(getTab('b')).toBe('-1');
    expect(getTab('c')).toBe('0');
  });

  it('sorts dynamically prepended items by DOM order and promotes the DOM-first item', async () => {
    const PrependToolbar = component$(() => {
      const showPrepended = useSignal(false);
      const orientation = useSignal<'horizontal' | 'vertical'>('horizontal');
      const items = useStore<ToolbarItemRegistration[]>([]);
      const activeId = useSignal<string | null>(null);
      const tabStopId = useSignal<string | null>(null);
      useTask$(({ track }) => {
        const active = track(() => activeId.value);
        const next = computeToolbarTabStop(items, active);
        if (tabStopId.value !== next) {
          tabStopId.value = next;
        }
      });
      useContextProvider(toolbarContextId, { orientation, items, activeId, tabStopId });

      return (
        <div>
          <div data-leve-toolbar="">
            {showPrepended.value && <HarnessItem label="prepended" />}
            <HarnessItem label="initial" />
          </div>
          <button
            type="button"
            class="prepend"
            onClick$={() => {
              showPrepended.value = true;
            }}
          >
            Prepend
          </button>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<PrependToolbar />);

    expect(screen.querySelector('[data-label="initial"]')?.getAttribute('tabindex')).toBe('0');

    await userEvent('.prepend', 'click');
    await new Promise((resolve) => setTimeout(resolve, 10));
    await userEvent(screen, 'noop');

    expect(screen.querySelector('[data-label="prepended"]')?.getAttribute('tabindex')).toBe('0');
    expect(screen.querySelector('[data-label="initial"]')?.getAttribute('tabindex')).toBe('-1');
  });
});
