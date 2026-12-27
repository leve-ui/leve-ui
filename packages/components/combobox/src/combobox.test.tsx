import { $, component$, Slot, useComputed$, useContextProvider, useSignal } from '@builder.io/qwik';
import { createDOM } from '@builder.io/qwik/testing';
import { fieldsetContextId, useFieldProvider } from '@leve-ui/utils/qwik';
import { describe, expect, it } from 'vitest';
import { Combobox } from './index';

const MockFieldset = component$<{ disabled?: boolean }>((props) => {
  const disabled = useComputed$(() => Boolean(props.disabled));
  const parentDisabled = useComputed$(() => false);
  useContextProvider(fieldsetContextId, { disabled, parentDisabled });
  return (
    <fieldset>
      <Slot />
    </fieldset>
  );
});

const MockField = component$<{
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  hasDescription?: boolean;
}>((props) => {
  const invalid = useComputed$(() => Boolean(props.invalid));
  const disabled = useComputed$(() => Boolean(props.disabled));
  const required = useComputed$(() => Boolean(props.required));
  const hasDescription = useComputed$(() => Boolean(props.hasDescription));
  const context = useFieldProvider({ invalid, disabled, required, hasDescription });
  return (
    <div>
      <label id={context.ids.label} for={context.ids.control} data-test-field-label="">
        Fruit
      </label>
      <Slot />
      <p id={context.ids.description} data-test-field-description="">
        Pick one.
      </p>
      <p id={context.ids.errorMessage} data-test-field-error="">
        Required.
      </p>
    </div>
  );
});

function query(screen: HTMLElement, part: string) {
  return screen.querySelector<HTMLElement>(
    part ? `[data-leve-combobox-${part}]` : '[data-leve-combobox]',
  );
}

function items(screen: HTMLElement) {
  return Array.from(screen.querySelectorAll<HTMLElement>('[data-leve-combobox-item]'));
}

const Fruits = component$<{ defaultValue?: string; defaultInputValue?: string }>((props) => (
  <Combobox.Root defaultValue={props.defaultValue} defaultInputValue={props.defaultInputValue}>
    <Combobox.Label>Fruit</Combobox.Label>
    <Combobox.Control>
      <Combobox.Input class="input" placeholder="Search" />
      <Combobox.Trigger aria-label="Show fruits">▼</Combobox.Trigger>
    </Combobox.Control>
    <Combobox.HiddenInput name="fruit" />
    <Combobox.Content>
      <Combobox.List>
        <Combobox.Group>
          <Combobox.GroupLabel>Popular</Combobox.GroupLabel>
          <Combobox.Item value="apple">
            <Combobox.ItemText>Apple</Combobox.ItemText>
            <Combobox.ItemIndicator>✓</Combobox.ItemIndicator>
          </Combobox.Item>
        </Combobox.Group>
        <Combobox.Item value="blue berry" disabled>
          <Combobox.ItemText>Blueberry</Combobox.ItemText>
        </Combobox.Item>
        <Combobox.Item value="cherry" textValue="Cherry">
          🍒 Cherry
        </Combobox.Item>
      </Combobox.List>
      <Combobox.Empty>No results</Combobox.Empty>
    </Combobox.Content>
  </Combobox.Root>
));

describe('Combobox', () => {
  it('各パーツが正しい要素・role・data 属性で描画される', async () => {
    const { screen, render } = await createDOM();
    await render(<Fruits />);

    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
    expect(query(screen, 'label')?.tagName).toBe('LABEL');
    expect(query(screen, 'control')?.tagName).toBe('DIV');
    expect(query(screen, 'input')?.getAttribute('role')).toBe('combobox');
    expect(query(screen, 'input')?.getAttribute('type')).toBe('text');
    expect(query(screen, 'input')?.getAttribute('autocomplete')).toBe('off');
    expect(query(screen, 'trigger')?.getAttribute('type')).toBe('button');
    expect(query(screen, 'trigger')?.getAttribute('tabindex')).toBe('-1');
    expect(query(screen, 'content')?.getAttribute('popover')).toBe('manual');
    expect(query(screen, 'list')?.getAttribute('role')).toBe('listbox');
    expect(items(screen).map((item) => item.getAttribute('role'))).toEqual([
      'option',
      'option',
      'option',
    ]);
    expect(query(screen, 'group')?.getAttribute('role')).toBe('group');
    expect(query(screen, 'empty')?.textContent).toBe('No results');
    expect(query(screen, 'hidden-input')?.getAttribute('aria-hidden')).toBe('true');
    expect(query(screen, 'hidden-input')?.getAttribute('name')).toBe('fruit');
  });

  it('Input・Label・List・Group の ARIA 属性が関連付けられる', async () => {
    const { screen, render } = await createDOM();
    await render(<Fruits />);

    const input = query(screen, 'input');
    const label = query(screen, 'label');
    const list = query(screen, 'list');
    expect(label?.getAttribute('for')).toBe(input?.id);
    expect(input?.getAttribute('aria-autocomplete')).toBe('list');
    expect(input?.getAttribute('aria-expanded')).toBe('false');
    expect(input?.getAttribute('aria-controls')).toBe(list?.id);
    expect(input?.hasAttribute('aria-activedescendant')).toBe(false);
    expect(list?.getAttribute('aria-labelledby')).toBe(label?.id);
    expect(query(screen, 'trigger')?.getAttribute('aria-controls')).toBe(list?.id);
    expect(query(screen, 'group')?.getAttribute('aria-labelledby')).toBe(
      query(screen, 'group-label')?.id,
    );
    expect(input?.getAttribute('class')).toBe('input');
    expect(input?.getAttribute('placeholder')).toBe('Search');
  });

  it('項目は値から重複しない id を持ち、無効と textValue を出力する', async () => {
    const { screen, render } = await createDOM();
    await render(<Fruits />);

    const [apple, blueberry, cherry] = items(screen);
    const listId = query(screen, 'list')?.id;
    expect(apple.id).toBe(`${listId}-item-apple`);
    expect(blueberry.id).toBe(`${listId}-item-blue_20_berry`);
    expect(blueberry.getAttribute('aria-disabled')).toBe('true');
    expect(blueberry.hasAttribute('data-disabled')).toBe(true);
    expect(cherry.getAttribute('data-text-value')).toBe('Cherry');
    expect(apple.getAttribute('aria-selected')).toBe('false');
    expect(query(screen, 'item-indicator')?.hasAttribute('hidden')).toBe(true);
  });

  it('defaultValue の項目が選択され、HiddenInput に値が入る', async () => {
    const { screen, render } = await createDOM();
    await render(<Fruits defaultValue="apple" defaultInputValue="Apple" />);

    const [apple] = items(screen);
    expect(apple.getAttribute('aria-selected')).toBe('true');
    expect(apple.getAttribute('data-state')).toBe('checked');
    expect(query(screen, 'item-indicator')?.hasAttribute('hidden')).toBe(false);
    expect((query(screen, 'input') as HTMLInputElement).value).toBe('Apple');
    expect((query(screen, 'hidden-input') as HTMLInputElement).value).toBe('apple');
  });

  it('Trigger で開閉する', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(<Fruits />);

    await userEvent('[data-leve-combobox-trigger]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
    expect(query(screen, 'input')?.getAttribute('aria-expanded')).toBe('true');
    expect(query(screen, 'trigger')?.getAttribute('aria-expanded')).toBe('true');

    await userEvent('[data-leve-combobox-trigger]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
  });

  it('項目のクリックで選び、文字列を Input に入れて閉じる。無効な項目は選べない', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(<Fruits />);

    await userEvent('[data-leve-combobox-trigger]', 'click');
    await userEvent('[data-value="blue berry"]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
    expect((query(screen, 'hidden-input') as HTMLInputElement).value).toBe('');

    await userEvent('[data-value="cherry"]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
    expect((query(screen, 'input') as HTMLInputElement).value).toBe('Cherry');
    expect((query(screen, 'hidden-input') as HTMLInputElement).value).toBe('cherry');
    expect(items(screen)[2].getAttribute('aria-selected')).toBe('true');
  });

  it('bind:value と bind:inputValue で制御できる', async () => {
    const Controlled = component$(() => {
      const value = useSignal<string | null>('apple');
      const text = useSignal('Apple');
      return (
        <>
          <Combobox.Root bind:value={value} bind:inputValue={text}>
            <Combobox.Input />
            <Combobox.Content>
              <Combobox.List>
                <Combobox.Item value="apple">Apple</Combobox.Item>
                <Combobox.Item value="cherry">Cherry</Combobox.Item>
              </Combobox.List>
            </Combobox.Content>
          </Combobox.Root>
          <output>{`${value.value}:${text.value}`}</output>
          <button
            type="button"
            onClick$={() => {
              value.value = 'cherry';
            }}
          >
            set
          </button>
        </>
      );
    });
    const { screen, render, userEvent } = await createDOM();
    await render(<Controlled />);

    expect(items(screen)[0].getAttribute('aria-selected')).toBe('true');
    await userEvent('button', 'click');
    expect(items(screen)[1].getAttribute('aria-selected')).toBe('true');
    await userEvent('[data-value="apple"]', 'click');
    expect(screen.querySelector('output')?.textContent).toBe('apple:Apple');
  });

  it('disabled のとき Input と Trigger が無効になり、開かない', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <Combobox.Root disabled>
        <Combobox.Input />
        <Combobox.Trigger>▼</Combobox.Trigger>
        <Combobox.Content>
          <Combobox.List />
        </Combobox.Content>
      </Combobox.Root>,
    );

    expect(query(screen, 'input')?.hasAttribute('disabled')).toBe(true);
    expect(query(screen, 'trigger')?.hasAttribute('disabled')).toBe(true);
    expect(query(screen, '')?.hasAttribute('data-disabled')).toBe(true);
    await userEvent('[data-leve-combobox-trigger]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
  });

  it('ClearTrigger は消すものがない間は hidden で、押すと入力と選択を消す', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <Combobox.Root defaultValue="apple" defaultInputValue="Apple">
        <Combobox.Input />
        <Combobox.ClearTrigger aria-label="Clear">×</Combobox.ClearTrigger>
        <Combobox.HiddenInput />
        <Combobox.Content>
          <Combobox.List>
            <Combobox.Item value="apple">Apple</Combobox.Item>
          </Combobox.List>
        </Combobox.Content>
      </Combobox.Root>,
    );

    const clear = query(screen, 'clear-trigger');
    expect(clear?.getAttribute('type')).toBe('button');
    expect(clear?.getAttribute('tabindex')).toBe('-1');
    expect(clear?.getAttribute('aria-label')).toBe('Clear');
    expect(clear?.getAttribute('aria-controls')).toBe(query(screen, 'input')?.id);
    expect(clear?.hasAttribute('hidden')).toBe(false);
    expect(clear?.getAttribute('data-state')).toBe('filled');

    await userEvent('[data-leve-combobox-clear-trigger]', 'click');
    expect((query(screen, 'input') as HTMLInputElement).value).toBe('');
    expect((query(screen, 'hidden-input') as HTMLInputElement).value).toBe('');
    expect(query(screen, 'clear-trigger')?.hasAttribute('hidden')).toBe(true);
    expect(query(screen, 'clear-trigger')?.getAttribute('data-state')).toBe('empty');
  });

  it('onInputValueChange$ に変更の理由が渡される', async () => {
    const Reasons = component$(() => {
      const log = useSignal<string[]>([]);
      return (
        <>
          <Combobox.Root
            onInputValueChange$={(value, { reason }) => {
              log.value = [...log.value, `${reason}:${value}`];
            }}
          >
            <Combobox.Input />
            <Combobox.ClearTrigger>×</Combobox.ClearTrigger>
            <Combobox.Trigger>▼</Combobox.Trigger>
            <Combobox.Content>
              <Combobox.List>
                <Combobox.Item value="apple">Apple</Combobox.Item>
              </Combobox.List>
            </Combobox.Content>
          </Combobox.Root>
          <output>{log.value.join(',')}</output>
        </>
      );
    });
    const { screen, render, userEvent } = await createDOM();
    await render(<Reasons />);

    await userEvent('[data-leve-combobox-trigger]', 'click');
    await userEvent('[data-value="apple"]', 'click');
    await userEvent('[data-leve-combobox-clear-trigger]', 'click');
    expect(screen.querySelector('output')?.textContent).toBe('select:Apple,clear:');
  });

  it('openOnClick のとき Input のクリックで開く。既定では開かない', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <>
        <Combobox.Root class="default">
          <Combobox.Input />
          <Combobox.Content>
            <Combobox.List />
          </Combobox.Content>
        </Combobox.Root>
        <Combobox.Root openOnClick class="on-click">
          <Combobox.Input />
          <Combobox.Content>
            <Combobox.List />
          </Combobox.Content>
        </Combobox.Root>
      </>,
    );

    await userEvent('.default [data-leve-combobox-input]', 'click');
    expect(screen.querySelector('.default')?.getAttribute('data-state')).toBe('closed');
    await userEvent('.on-click [data-leve-combobox-input]', 'click');
    expect(screen.querySelector('.on-click')?.getAttribute('data-state')).toBe('open');
  });

  it('selectionBehavior="clear" で選択ごとに入力をクリアして同じ候補も繰り返し選べ、blur で文字を消さない', async () => {
    const picked: (string | null)[] = [];
    const ClearOnSelect = component$(() => {
      return (
        <Combobox.Root
          selectionBehavior="clear"
          onValueChange$={$((value: string | null) => {
            picked.push(value);
          })}
        >
          <Combobox.Label>Tags</Combobox.Label>
          <Combobox.Control>
            <Combobox.Input />
            <Combobox.Trigger>▼</Combobox.Trigger>
          </Combobox.Control>
          <Combobox.Content>
            <Combobox.List>
              <Combobox.Item value="qwik">Qwik</Combobox.Item>
              <Combobox.Item value="vite">Vite</Combobox.Item>
            </Combobox.List>
          </Combobox.Content>
        </Combobox.Root>
      );
    });
    const { screen, render, userEvent } = await createDOM();
    await render(<ClearOnSelect />);

    const input = query(screen, 'input') as HTMLInputElement;
    await userEvent('[data-leve-combobox-trigger]', 'click');
    await userEvent('[data-value="qwik"]', 'click');
    expect(picked).toEqual(['qwik']);
    expect(input.value).toBe('');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');

    // Re-selecting the same item still fires onValueChange$
    await userEvent('[data-leve-combobox-trigger]', 'click');
    await userEvent('[data-value="qwik"]', 'click');
    expect(picked).toEqual(['qwik', 'qwik']);
    expect(input.value).toBe('');

    // Blur does not wipe typed text in clear mode
    input.value = 'custom';
    await userEvent('[data-leve-combobox-input]', 'input');
    await userEvent('[data-leve-combobox-input]', 'focusout');
    expect(input.value).toBe('custom');
  });

  it('selectionBehavior="preserve" で選択後も入力文字を保持し、blur でも戻さない', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <Combobox.Root selectionBehavior="preserve">
        <Combobox.Label>Filter</Combobox.Label>
        <Combobox.Input />
        <Combobox.Trigger>▼</Combobox.Trigger>
        <Combobox.Content>
          <Combobox.List>
            <Combobox.Item value="apple">Apple</Combobox.Item>
          </Combobox.List>
        </Combobox.Content>
      </Combobox.Root>,
    );

    const input = query(screen, 'input') as HTMLInputElement;
    input.value = 'ap';
    await userEvent('[data-leve-combobox-input]', 'input');
    await userEvent('[data-value="apple"]', 'click');
    expect(input.value).toBe('ap');

    await userEvent('[data-leve-combobox-input]', 'focusout');
    expect(input.value).toBe('ap');
  });

  it('Input にカスタム id を渡しても Trigger と ClearTrigger が Input を見つけて動作する', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <Combobox.Root defaultValue="apple" defaultInputValue="Apple">
        <Combobox.Input id="custom-combo-input" />
        <Combobox.Trigger>▼</Combobox.Trigger>
        <Combobox.ClearTrigger>×</Combobox.ClearTrigger>
        <Combobox.Content>
          <Combobox.List>
            <Combobox.Item value="apple">Apple</Combobox.Item>
          </Combobox.List>
        </Combobox.Content>
      </Combobox.Root>,
    );

    expect(query(screen, 'input')?.id).toBe('custom-combo-input');
    await userEvent('[data-leve-combobox-trigger]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
    await userEvent('[data-leve-combobox-clear-trigger]', 'click');
    expect((query(screen, 'input') as HTMLInputElement).value).toBe('');
  });

  it('Root disabled を Item が継承し、無効な Item の data-highlighted を抑止・解除する', async () => {
    const DynamicDisabled = component$(() => {
      const rootDisabled = useSignal(false);
      const itemDisabled = useSignal(false);
      return (
        <>
          <Combobox.Root disabled={rootDisabled.value}>
            <Combobox.Input />
            <Combobox.Trigger>▼</Combobox.Trigger>
            <Combobox.Content>
              <Combobox.List>
                <Combobox.Item value="apple" disabled={itemDisabled.value}>
                  Apple
                </Combobox.Item>
                <Combobox.Item value="cherry">Cherry</Combobox.Item>
              </Combobox.List>
            </Combobox.Content>
          </Combobox.Root>
          <button
            type="button"
            class="disable-item"
            onClick$={() => {
              itemDisabled.value = true;
            }}
          >
            Disable item
          </button>
          <button
            type="button"
            class="disable-root"
            onClick$={() => {
              rootDisabled.value = true;
            }}
          >
            Disable root
          </button>
        </>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<DynamicDisabled />);

    // Open and highlight Apple
    await userEvent('[data-leve-combobox-trigger]', 'click');
    await userEvent('[data-value="apple"]', 'pointermove');
    expect(items(screen)[0].hasAttribute('data-highlighted')).toBe(true);

    // Dynamically disabling the item immediately clears data-highlighted
    await userEvent('.disable-item', 'click');
    await new Promise((resolve) => setTimeout(resolve, 0));
    await userEvent(screen, 'noop');
    expect(items(screen)[0].getAttribute('aria-disabled')).toBe('true');
    expect(items(screen)[0].hasAttribute('data-disabled')).toBe(true);
    expect(items(screen)[0].hasAttribute('data-highlighted')).toBe(false);

    // Highlight Cherry, then dynamically disable Root -> Cherry inherits disabled and loses highlight
    await userEvent('[data-value="cherry"]', 'pointermove');
    expect(items(screen)[1].hasAttribute('data-highlighted')).toBe(true);
    await userEvent('.disable-root', 'click');
    await new Promise((resolve) => setTimeout(resolve, 0));
    await userEvent(screen, 'noop');

    for (const item of items(screen)) {
      expect(item.getAttribute('aria-disabled')).toBe('true');
      expect(item.hasAttribute('data-disabled')).toBe(true);
      expect(item.hasAttribute('data-highlighted')).toBe(false);
    }

    // Hovering or clicking inherited-disabled items does not highlight or select them
    await userEvent('[data-value="cherry"]', 'pointermove');
    await userEvent('[data-value="cherry"]', 'click');
    expect(items(screen)[1].hasAttribute('data-highlighted')).toBe(false);
    expect(items(screen)[1].getAttribute('aria-selected')).toBe('false');
  });

  it('Combobox.Group が aria-labelledby の明示指定と aria-label を尊重する', async () => {
    const { screen, render } = await createDOM();
    await render(
      <>
        <span id="custom-group-id">Custom Heading</span>
        <Combobox.Root>
          <Combobox.Input />
          <Combobox.Content>
            <Combobox.List>
              <Combobox.Group class="custom-labelledby" aria-labelledby="custom-group-id">
                <Combobox.GroupLabel>Ignored Label</Combobox.GroupLabel>
                <Combobox.Item value="a">A</Combobox.Item>
              </Combobox.Group>
              <Combobox.Group class="aria-label-only" aria-label="Direct Group Label">
                <Combobox.Item value="b">B</Combobox.Item>
              </Combobox.Group>
              <Combobox.Group class="default-group">
                <Combobox.GroupLabel class="default-group-label">Default Label</Combobox.GroupLabel>
                <Combobox.Item value="c">C</Combobox.Item>
              </Combobox.Group>
            </Combobox.List>
          </Combobox.Content>
        </Combobox.Root>
      </>,
    );

    const customLabelledby = screen.querySelector('.custom-labelledby');
    const ariaLabelOnly = screen.querySelector('.aria-label-only');
    const defaultGroup = screen.querySelector('.default-group');
    const defaultGroupLabel = screen.querySelector('.default-group-label');

    expect(customLabelledby?.getAttribute('aria-labelledby')).toBe('custom-group-id');
    expect(ariaLabelOnly?.getAttribute('aria-label')).toBe('Direct Group Label');
    expect(ariaLabelOnly?.hasAttribute('aria-labelledby')).toBe(false);
    expect(defaultGroup?.getAttribute('aria-labelledby')).toBe(defaultGroupLabel?.id);
  });

  describe('form reset', () => {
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

    it('form reset で defaultValue ありの非制御 Combobox が初期値と入力文字に戻りコールバックが呼ばれる', async () => {
      const ResetWithDefault = component$(() => {
        const valueLog = useSignal<(string | null)[]>([]);
        const inputLog = useSignal<string[]>([]);
        return (
          <div>
            <form id="combobox-reset-default-form">
              <Combobox.Root
                defaultValue="apple"
                defaultInputValue="Apple"
                onValueChange$={(next) => {
                  valueLog.value = [...valueLog.value, next];
                }}
                onInputValueChange$={(next, { reason }) => {
                  inputLog.value = [...inputLog.value, `${reason}:${next}`];
                }}
              >
                <Combobox.Input />
                <Combobox.Trigger>▼</Combobox.Trigger>
                <Combobox.HiddenInput name="fruit" />
                <Combobox.Content>
                  <Combobox.List>
                    <Combobox.Item value="apple">Apple</Combobox.Item>
                    <Combobox.Item value="cherry">Cherry</Combobox.Item>
                  </Combobox.List>
                </Combobox.Content>
              </Combobox.Root>
            </form>
            <output class="val-log">{JSON.stringify(valueLog.value)}</output>
            <output class="input-log">{JSON.stringify(inputLog.value)}</output>
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<ResetWithDefault />);

      const input = query(screen, 'input') as HTMLInputElement;
      const hidden = query(screen, 'hidden-input') as HTMLInputElement;
      const form = screen.querySelector('#combobox-reset-default-form') as HTMLFormElement;

      expect(input.value).toBe('Apple');
      expect(hidden.value).toBe('apple');

      await userEvent('[data-leve-combobox-trigger]', 'click');
      await userEvent('[data-value="cherry"]', 'click');
      expect(input.value).toBe('Cherry');
      expect(hidden.value).toBe('cherry');

      // Simulate native browser form reset clearing inputs without value attributes
      input.value = '';
      await dispatchReset(form, screen, userEvent);

      expect(hidden.value).toBe('apple');
      expect(input.value).toBe('Apple');
      expect(items(screen)[0].getAttribute('aria-selected')).toBe('true');
      expect(screen.querySelector('.val-log')?.textContent).toBe('["cherry","apple"]');
      expect(screen.querySelector('.input-log')?.textContent).toBe(
        '["select:Cherry","clear:Apple"]',
      );
    });

    it('defaultValue なしの非制御 Combobox は form reset で空に戻る', async () => {
      const { screen, render, userEvent } = await createDOM();
      await render(
        <form id="combobox-reset-empty-form">
          <Fruits />
        </form>,
      );

      const input = query(screen, 'input') as HTMLInputElement;
      const hidden = query(screen, 'hidden-input') as HTMLInputElement;
      const form = screen.querySelector('#combobox-reset-empty-form') as HTMLFormElement;

      await userEvent('[data-leve-combobox-trigger]', 'click');
      await userEvent('[data-value="cherry"]', 'click');
      expect(input.value).toBe('Cherry');
      expect(hidden.value).toBe('cherry');

      await dispatchReset(form, screen, userEvent);

      expect(input.value).toBe('');
      expect(hidden.value).toBe('');
      expect(items(screen)[2].getAttribute('aria-selected')).toBe('false');
    });

    it('制御モードでは form reset で値が維持され、Input と HiddenInput が再同期される', async () => {
      const ControlledReset = component$(() => {
        const value = useSignal<string | null>('apple');
        const inputValue = useSignal('Apple');
        return (
          <form id="combobox-reset-controlled-form">
            <Combobox.Root bind:value={value} bind:inputValue={inputValue}>
              <Combobox.Input />
              <Combobox.HiddenInput name="fruit" />
              <Combobox.Content>
                <Combobox.List>
                  <Combobox.Item value="apple">Apple</Combobox.Item>
                  <Combobox.Item value="cherry">Cherry</Combobox.Item>
                </Combobox.List>
              </Combobox.Content>
            </Combobox.Root>
          </form>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<ControlledReset />);

      const input = query(screen, 'input') as HTMLInputElement;
      const hidden = query(screen, 'hidden-input') as HTMLInputElement;
      const form = screen.querySelector('#combobox-reset-controlled-form') as HTMLFormElement;

      input.value = '';
      hidden.value = '';
      await dispatchReset(form, screen, userEvent);

      expect(input.value).toBe('Apple');
      expect(hidden.value).toBe('apple');
      expect(items(screen)[0].getAttribute('aria-selected')).toBe('true');
    });

    it('form 属性で外部 form と関連付けた場合と preventDefault() されたリセットを正しく扱う', async () => {
      const { screen, render, userEvent } = await createDOM();
      await render(
        <div>
          <form id="external-combobox-form" />
          <Combobox.Root defaultValue="apple" defaultInputValue="Apple">
            <Combobox.Input />
            <Combobox.Trigger>▼</Combobox.Trigger>
            <Combobox.HiddenInput name="ext" form="external-combobox-form" />
            <Combobox.Content>
              <Combobox.List>
                <Combobox.Item value="apple">Apple</Combobox.Item>
                <Combobox.Item value="cherry">Cherry</Combobox.Item>
              </Combobox.List>
            </Combobox.Content>
          </Combobox.Root>
        </div>,
      );

      const input = query(screen, 'input') as HTMLInputElement;
      const hidden = query(screen, 'hidden-input') as HTMLInputElement;
      const form = screen.querySelector('#external-combobox-form') as HTMLFormElement;

      await userEvent('[data-leve-combobox-trigger]', 'click');
      await userEvent('[data-value="cherry"]', 'click');
      expect(hidden.value).toBe('cherry');

      let shouldPrevent = true;
      form.addEventListener('reset', (event) => {
        if (shouldPrevent) event.preventDefault();
      });
      await dispatchReset(form, screen, userEvent);
      expect(hidden.value).toBe('cherry');
      expect(input.value).toBe('Cherry');

      shouldPrevent = false;
      await dispatchReset(form, screen, userEvent);
      expect(hidden.value).toBe('apple');
      expect(input.value).toBe('Apple');
    });
  });

  it('defaultOpen と onOpenChange$ で非制御の初期開閉と変更通知が動作する', async () => {
    const UncontrolledOpen = component$(() => {
      const log = useSignal<boolean[]>([]);
      return (
        <div>
          <Combobox.Root
            defaultOpen
            onOpenChange$={$((open: boolean) => {
              log.value = [...log.value, open];
            })}
          >
            <Combobox.Input />
            <Combobox.Trigger>▼</Combobox.Trigger>
            <Combobox.Content>
              <Combobox.List>
                <Combobox.Item value="apple">Apple</Combobox.Item>
              </Combobox.List>
            </Combobox.Content>
          </Combobox.Root>
          <output class="log">{JSON.stringify(log.value)}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<UncontrolledOpen />);

    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
    expect(query(screen, 'input')?.getAttribute('aria-expanded')).toBe('true');

    await userEvent('[data-value="apple"]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
    expect(query(screen, 'input')?.getAttribute('aria-expanded')).toBe('false');
    expect(screen.querySelector('.log')?.textContent).toBe('[false]');
  });

  it('bind:open と onOpenChange$ で制御モードが動作し、外部変更では onOpenChange$ を呼ばない', async () => {
    const ControlledOpen = component$(() => {
      const open = useSignal(true);
      const log = useSignal<boolean[]>([]);
      return (
        <div>
          <Combobox.Root
            bind:open={open}
            onOpenChange$={$((next: boolean) => {
              log.value = [...log.value, next];
            })}
          >
            <Combobox.Input />
            <Combobox.Trigger>▼</Combobox.Trigger>
            <Combobox.Content>
              <Combobox.List>
                <Combobox.Item value="apple">Apple</Combobox.Item>
              </Combobox.List>
            </Combobox.Content>
          </Combobox.Root>
          <button
            type="button"
            class="external-toggle"
            onClick$={() => {
              open.value = !open.value;
            }}
          >
            Toggle
          </button>
          <output class="state">{String(open.value)}</output>
          <output class="log">{JSON.stringify(log.value)}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<ControlledOpen />);

    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
    expect(query(screen, 'input')?.getAttribute('aria-expanded')).toBe('true');

    await userEvent('[data-leve-combobox-trigger]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
    expect(screen.querySelector('.state')?.textContent).toBe('false');
    expect(screen.querySelector('.log')?.textContent).toBe('[false]');

    await userEvent('.external-toggle', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
    expect(query(screen, 'input')?.getAttribute('aria-expanded')).toBe('true');
    expect(screen.querySelector('.log')?.textContent).toBe('[false]');

    await userEvent('[data-value="apple"]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
    expect(screen.querySelector('.state')?.textContent).toBe('false');
    expect(screen.querySelector('.log')?.textContent).toBe('[false,false]');
  });

  describe('Field and Fieldset disabled inheritance', () => {
    it('inherits disabled, label, describedby, invalid, and required from MockField', async () => {
      const { screen, render, userEvent } = await createDOM();
      await render(
        <MockField disabled invalid required hasDescription>
          <Combobox.Root>
            <Combobox.Input />
            <Combobox.Trigger>▼</Combobox.Trigger>
            <Combobox.Content>
              <Combobox.List>
                <Combobox.Item value="apple">Apple</Combobox.Item>
              </Combobox.List>
            </Combobox.Content>
          </Combobox.Root>
        </MockField>,
      );

      const root = query(screen, '');
      const input = query(screen, 'input') as HTMLInputElement;
      const trigger = query(screen, 'trigger') as HTMLButtonElement;
      const label = screen.querySelector('[data-test-field-label]');
      const desc = screen.querySelector('[data-test-field-description]');
      const err = screen.querySelector('[data-test-field-error]');
      const [apple] = items(screen);

      expect(label?.getAttribute('for')).toBe(input.id);
      expect(input.getAttribute('aria-describedby')).toContain(desc?.id ?? '');
      expect(input.getAttribute('aria-describedby')).toContain(err?.id ?? '');
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(input.required).toBe(true);
      expect(root?.hasAttribute('data-disabled')).toBe(true);
      expect(input.disabled).toBe(true);
      expect(trigger.disabled).toBe(true);
      expect(apple.getAttribute('aria-disabled')).toBe('true');
      expect(apple.hasAttribute('data-disabled')).toBe(true);

      await userEvent('[data-leve-combobox-trigger]', 'click');
      expect(root?.getAttribute('data-state')).toBe('closed');
    });

    it('inherits disabled reactively from MockFieldset', async () => {
      const DynamicFieldset = component$(() => {
        const fsDisabled = useSignal(true);
        return (
          <div>
            <MockFieldset disabled={fsDisabled.value}>
              <Combobox.Root>
                <Combobox.Input />
                <Combobox.Trigger>▼</Combobox.Trigger>
                <Combobox.Content>
                  <Combobox.List>
                    <Combobox.Item value="apple">Apple</Combobox.Item>
                  </Combobox.List>
                </Combobox.Content>
              </Combobox.Root>
            </MockFieldset>
            <button
              type="button"
              class="toggle-fs"
              onClick$={() => {
                fsDisabled.value = !fsDisabled.value;
              }}
            >
              Toggle
            </button>
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<DynamicFieldset />);

      const root = query(screen, '');
      const input = query(screen, 'input') as HTMLInputElement;
      const trigger = query(screen, 'trigger') as HTMLButtonElement;
      const [apple] = items(screen);

      expect(root?.hasAttribute('data-disabled')).toBe(true);
      expect(input.disabled).toBe(true);
      expect(trigger.disabled).toBe(true);
      expect(apple.getAttribute('aria-disabled')).toBe('true');
      await userEvent('[data-leve-combobox-trigger]', 'click');
      expect(root?.getAttribute('data-state')).toBe('closed');

      await userEvent('.toggle-fs', 'click');
      expect(root?.hasAttribute('data-disabled')).toBe(false);
      expect(input.disabled).toBe(false);
      expect(trigger.disabled).toBe(false);
      expect(apple.hasAttribute('data-disabled')).toBe(false);
      await userEvent('[data-leve-combobox-trigger]', 'click');
      expect(root?.getAttribute('data-state')).toBe('open');
    });
  });
});
