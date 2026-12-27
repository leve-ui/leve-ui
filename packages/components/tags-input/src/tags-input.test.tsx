import { $, component$, useSignal } from '@builder.io/qwik';
import { createDOM } from '@builder.io/qwik/testing';
import { Combobox } from '@leve-ui/combobox';
import { Field } from '@leve-ui/field';
import { describe, expect, it } from 'vitest';
import { TagsInput } from './index';

describe('TagsInput', () => {
  it('renders all parts with required roles, ARIA, and data-leve-* attributes', async () => {
    const { screen, render } = await createDOM();

    await render(
      <TagsInput.Root defaultValue={['qwik', 'typescript']}>
        <TagsInput.Label>Frameworks</TagsInput.Label>
        <TagsInput.Control>
          <TagsInput.Item index={0} value="qwik">
            <TagsInput.ItemPreview>
              <TagsInput.ItemText>qwik</TagsInput.ItemText>
              <TagsInput.ItemDeleteTrigger>×</TagsInput.ItemDeleteTrigger>
            </TagsInput.ItemPreview>
            <TagsInput.ItemInput />
          </TagsInput.Item>
          <TagsInput.Item index={1} value="typescript">
            <TagsInput.ItemPreview>
              <TagsInput.ItemText>typescript</TagsInput.ItemText>
              <TagsInput.ItemDeleteTrigger>×</TagsInput.ItemDeleteTrigger>
            </TagsInput.ItemPreview>
            <TagsInput.ItemInput />
          </TagsInput.Item>
          <TagsInput.Input placeholder="Add tag..." />
          <TagsInput.ClearTrigger>Clear</TagsInput.ClearTrigger>
        </TagsInput.Control>
        <TagsInput.HiddenInput name="tags" />
      </TagsInput.Root>,
    );

    const root = screen.querySelector('[data-leve-tags-input]');
    const label = screen.querySelector('[data-leve-tags-input-label]');
    const control = screen.querySelector('[data-leve-tags-input-control]');
    const items = Array.from(screen.querySelectorAll('[data-leve-tags-input-item]'));
    const previews = Array.from(screen.querySelectorAll('[data-leve-tags-input-item-preview]'));
    const texts = Array.from(screen.querySelectorAll('[data-leve-tags-input-item-text]'));
    const deleteTriggers = Array.from(
      screen.querySelectorAll('[data-leve-tags-input-item-delete-trigger]'),
    );
    const itemInputs = Array.from(screen.querySelectorAll('[data-leve-tags-input-item-input]'));
    const input = screen.querySelector('[data-leve-tags-input-input]') as HTMLInputElement | null;
    const clearTrigger = screen.querySelector(
      '[data-leve-tags-input-clear-trigger]',
    ) as HTMLButtonElement | null;
    const hiddenInput = screen.querySelector(
      '[data-leve-tags-input-hidden-input]',
    ) as HTMLInputElement | null;

    expect(root).not.toBeNull();
    expect(root?.getAttribute('role')).toBe('group');
    expect(root?.getAttribute('data-state')).toBe('has-tags');
    expect(root?.getAttribute('aria-labelledby')).toBe(label?.id);
    expect(label?.getAttribute('for')).toBe(input?.id);
    expect(control).not.toBeNull();
    expect(items).toHaveLength(2);
    expect(items[0]?.getAttribute('data-index')).toBe('0');
    expect(items[0]?.getAttribute('data-state')).toBe('idle');
    expect(previews).toHaveLength(2);
    expect(texts).toHaveLength(2);
    expect(deleteTriggers).toHaveLength(2);
    expect(deleteTriggers[0]?.getAttribute('aria-label')).toBe('Delete tag qwik');
    expect(deleteTriggers[0]?.getAttribute('tabindex')).toBe('-1');
    expect(itemInputs).toHaveLength(2);
    expect(itemInputs[0]?.hasAttribute('hidden')).toBe(true);
    expect(itemInputs[0]?.getAttribute('aria-label')).toBe('Edit tag qwik');
    expect(clearTrigger?.disabled).toBe(false);
    expect(hiddenInput?.value).toBe('qwik,typescript');
    expect(hiddenInput?.getAttribute('aria-hidden')).toBe('true');
    expect(hiddenInput?.getAttribute('tabindex')).toBe('-1');
  });

  it('adds tags on delimiter input and clears via ClearTrigger', async () => {
    const { screen, render, userEvent } = await createDOM();

    const Demo = component$(() => {
      const tags = useSignal<string[]>([]);
      return (
        <TagsInput.Root bind:value={tags}>
          <TagsInput.Label>Tags</TagsInput.Label>
          <TagsInput.Control>
            {tags.value.map((tag, index) => (
              <TagsInput.Item key={`${tag}-${index}`} index={index} value={tag}>
                <TagsInput.ItemPreview>
                  <TagsInput.ItemText>{tag}</TagsInput.ItemText>
                  <TagsInput.ItemDeleteTrigger>×</TagsInput.ItemDeleteTrigger>
                </TagsInput.ItemPreview>
                <TagsInput.ItemInput />
              </TagsInput.Item>
            ))}
            <TagsInput.Input />
            <TagsInput.ClearTrigger>Clear</TagsInput.ClearTrigger>
          </TagsInput.Control>
          <TagsInput.HiddenInput name="tags" />
        </TagsInput.Root>
      );
    });

    await render(<Demo />);

    const root = screen.querySelector('[data-leve-tags-input]');
    const input = screen.querySelector('[data-leve-tags-input-input]') as HTMLInputElement;
    const clearBtn = screen.querySelector(
      '[data-leve-tags-input-clear-trigger]',
    ) as HTMLButtonElement;

    expect(root?.getAttribute('data-state')).toBe('empty');
    expect(clearBtn.disabled).toBe(true);

    input.value = 'react,';
    await userEvent('[data-leve-tags-input-input]', 'input');

    expect(root?.getAttribute('data-state')).toBe('has-tags');
    expect(Array.from(screen.querySelectorAll('[data-leve-tags-input-item]'))).toHaveLength(1);
    expect(screen.querySelector('[data-leve-tags-input-item-text]')?.textContent).toBe('react');
    expect(input.value).toBe('');
    expect(clearBtn.disabled).toBe(false);

    input.value = 'vue,';
    await userEvent('[data-leve-tags-input-input]', 'input');
    expect(Array.from(screen.querySelectorAll('[data-leve-tags-input-item]'))).toHaveLength(2);

    await userEvent('[data-leve-tags-input-clear-trigger]', 'click');
    expect(Array.from(screen.querySelectorAll('[data-leve-tags-input-item]'))).toHaveLength(0);
    expect(root?.getAttribute('data-state')).toBe('empty');
  });

  it('removes a tag when ItemDeleteTrigger is clicked', async () => {
    const { screen, render, userEvent } = await createDOM();

    const Demo = component$(() => {
      const tags = useSignal<string[]>(['alpha', 'beta']);
      return (
        <TagsInput.Root bind:value={tags}>
          <TagsInput.Label>Tags</TagsInput.Label>
          <TagsInput.Control>
            {tags.value.map((tag, index) => (
              <TagsInput.Item key={`${tag}-${index}`} index={index} value={tag}>
                <TagsInput.ItemPreview>
                  <TagsInput.ItemText>{tag}</TagsInput.ItemText>
                  <TagsInput.ItemDeleteTrigger>×</TagsInput.ItemDeleteTrigger>
                </TagsInput.ItemPreview>
              </TagsInput.Item>
            ))}
            <TagsInput.Input />
          </TagsInput.Control>
        </TagsInput.Root>
      );
    });

    await render(<Demo />);

    const deleteButtons = Array.from(
      screen.querySelectorAll('[data-leve-tags-input-item-delete-trigger]'),
    );
    expect(deleteButtons).toHaveLength(2);

    await userEvent(deleteButtons[0] as Element, 'click');

    const texts = Array.from(screen.querySelectorAll('[data-leve-tags-input-item-text]'));
    expect(texts).toHaveLength(1);
    expect(texts[0]?.textContent).toBe('beta');
  });

  it('enforces max and allowDuplicates', async () => {
    const { screen, render, userEvent } = await createDOM();
    const changes: string[][] = [];

    await render(
      <TagsInput.Root
        defaultValue={['one']}
        max={2}
        allowDuplicates={false}
        onValueChange$={$((value: string[]) => {
          changes.push(value);
        })}
      >
        <TagsInput.Label>Tags</TagsInput.Label>
        <TagsInput.Control>
          <TagsInput.Input />
        </TagsInput.Control>
        <TagsInput.HiddenInput name="tags" />
      </TagsInput.Root>,
    );

    const input = screen.querySelector('[data-leve-tags-input-input]') as HTMLInputElement;
    const hidden = screen.querySelector('[data-leve-tags-input-hidden-input]') as HTMLInputElement;

    // Duplicate should be ignored
    input.value = 'one,';
    await userEvent('[data-leve-tags-input-input]', 'input');
    expect(changes).toHaveLength(0);
    expect(hidden.value).toBe('one');

    // Valid second tag should be added
    input.value = 'two,';
    await userEvent('[data-leve-tags-input-input]', 'input');
    expect(changes).toEqual([['one', 'two']]);
    expect(hidden.value).toBe('one,two');

    // Third tag exceeds max=2 and should be ignored
    input.value = 'three,';
    await userEvent('[data-leve-tags-input-input]', 'input');
    expect(changes).toHaveLength(1);
    expect(hidden.value).toBe('one,two');
  });

  it('wires Field context attributes and disabled/readOnly/invalid states', async () => {
    const { screen, render } = await createDOM();

    await render(
      <Field.Root invalid required disabled hasDescription>
        <Field.Label>Skills</Field.Label>
        <TagsInput.Root defaultValue={['css']}>
          <TagsInput.Control>
            <TagsInput.Item index={0} value="css">
              <TagsInput.ItemPreview>
                <TagsInput.ItemText>css</TagsInput.ItemText>
                <TagsInput.ItemDeleteTrigger>×</TagsInput.ItemDeleteTrigger>
              </TagsInput.ItemPreview>
            </TagsInput.Item>
            <TagsInput.Input />
          </TagsInput.Control>
          <TagsInput.HiddenInput name="skills" />
        </TagsInput.Root>
        <Field.Description>Add your skills</Field.Description>
        <Field.ErrorMessage>At least one skill is required</Field.ErrorMessage>
      </Field.Root>,
    );

    const root = screen.querySelector('[data-leve-tags-input]');
    const fieldLabel = screen.querySelector('[data-leve-field-label]');
    const fieldDesc = screen.querySelector('[data-leve-field-description]');
    const fieldErr = screen.querySelector('[data-leve-field-error-message]');
    const input = screen.querySelector('[data-leve-tags-input-input]') as HTMLInputElement;
    const hidden = screen.querySelector('[data-leve-tags-input-hidden-input]') as HTMLInputElement;

    expect(root?.getAttribute('aria-labelledby')).toBe(fieldLabel?.id);
    expect(root?.getAttribute('aria-invalid')).toBeNull();
    expect(root?.getAttribute('aria-readonly')).toBeNull();
    expect(root?.getAttribute('aria-disabled')).toBe('true');
    expect(root?.hasAttribute('data-disabled')).toBe(true);
    expect(root?.hasAttribute('data-invalid')).toBe(true);

    const describedBy = input.getAttribute('aria-describedby') ?? '';
    expect(describedBy).toContain(fieldDesc?.id ?? '');
    expect(describedBy).toContain(fieldErr?.id ?? '');
    expect(input.disabled).toBe(true);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-required')).toBe('true');
    expect(hidden.required).toBe(true);
    expect(hidden.disabled).toBe(true);

    // Verify readOnly omits aria-readonly on role="group" while keeping data-readonly and input.readOnly
    const { screen: roScreen, render: renderRo } = await createDOM();
    await renderRo(
      <Field.Root readOnly>
        <Field.Label>Skills</Field.Label>
        <TagsInput.Root defaultValue={['css']}>
          <TagsInput.Control>
            <TagsInput.Input />
          </TagsInput.Control>
        </TagsInput.Root>
      </Field.Root>,
    );
    const roRoot = roScreen.querySelector('[data-leve-tags-input]');
    const roInput = roScreen.querySelector('[data-leve-tags-input-input]') as HTMLInputElement;
    expect(roRoot?.getAttribute('aria-readonly')).toBeNull();
    expect(roRoot?.hasAttribute('data-readonly')).toBe(true);
    expect(roInput.readOnly).toBe(true);
  });

  it('passes through custom props without overwriting required attributes', async () => {
    const { screen, render } = await createDOM();

    await render(
      <TagsInput.Root class="custom-root" aria-label="Custom tags">
        <TagsInput.Control class="custom-control">
          <TagsInput.Input class="custom-input" placeholder="Type here" />
        </TagsInput.Control>
      </TagsInput.Root>,
    );

    const root = screen.querySelector('[data-leve-tags-input]');
    const control = screen.querySelector('[data-leve-tags-input-control]');
    const input = screen.querySelector('[data-leve-tags-input-input]');

    expect(root?.className).toContain('custom-root');
    expect(root?.getAttribute('role')).toBe('group');
    expect(root?.getAttribute('aria-label')).toBe('Custom tags');
    expect(root?.getAttribute('aria-labelledby')).toBeNull();
    expect(control?.className).toContain('custom-control');
    expect(input?.className).toContain('custom-input');
  });

  it('supports controlled bind:inputValue and onInputValueChange$', async () => {
    const { screen, render, userEvent } = await createDOM();

    const ControlledInputExample = component$(() => {
      const inputValue = useSignal('qwik');
      const observed = useSignal<string[]>([]);

      return (
        <div>
          <TagsInput.Root
            bind:inputValue={inputValue}
            onInputValueChange$={$((val: string) => {
              observed.value = [...observed.value, val];
            })}
          >
            <TagsInput.Control>
              <TagsInput.Input />
            </TagsInput.Control>
          </TagsInput.Root>
          <span data-testid="input-val">{inputValue.value}</span>
          <span data-testid="observed">{observed.value.join('|')}</span>
        </div>
      );
    });

    await render(<ControlledInputExample />);

    const input = screen.querySelector('[data-leve-tags-input-input]') as HTMLInputElement;
    expect(input.value).toBe('qwik');
    expect(screen.querySelector('[data-testid="input-val"]')?.textContent).toBe('qwik');

    input.value = 'solid';
    await userEvent(input, 'input');

    expect(screen.querySelector('[data-testid="input-val"]')?.textContent).toBe('solid');
    expect(screen.querySelector('[data-testid="observed"]')?.textContent).toBe('solid');
  });

  it('blocks Enter, delimiter, and paste tag creation when allowCustomValue is false', async () => {
    const { screen, render, userEvent } = await createDOM();

    await render(
      <TagsInput.Root defaultValue={['Qwik']} allowCustomValue={false} addOnPaste>
        <TagsInput.Control>
          <TagsInput.Item index={0} value="Qwik">
            <TagsInput.ItemPreview>
              <TagsInput.ItemText>Qwik</TagsInput.ItemText>
            </TagsInput.ItemPreview>
          </TagsInput.Item>
          <TagsInput.Input />
        </TagsInput.Control>
      </TagsInput.Root>,
    );

    const input = screen.querySelector('[data-leve-tags-input-input]') as HTMLInputElement;
    expect(input.hasAttribute('data-add-on-paste')).toBe(false);

    input.value = 'Custom,Tag';
    await userEvent(input, 'input');
    expect(input.value).toBe('Custom,Tag');
    expect(screen.querySelectorAll('[data-leve-tags-input-item]').length).toBe(1);

    await userEvent(input, 'keydown', { key: 'Enter' });
    expect(screen.querySelectorAll('[data-leve-tags-input-item]').length).toBe(1);

    await userEvent(input, 'paste', {
      __levePastedText: 'Alpha,Beta',
      clipboardData: { getData: () => 'Alpha,Beta' },
    });
    expect(screen.querySelectorAll('[data-leve-tags-input-item]').length).toBe(1);
  });

  it('reads synchronously captured __levePastedText when clipboardData returns empty asynchronously', async () => {
    const { screen, render, userEvent } = await createDOM();

    const PasteDemo = component$(() => {
      const tags = useSignal<string[]>([]);
      return (
        <TagsInput.Root bind:value={tags} addOnPaste>
          <TagsInput.Control>
            {tags.value.map((tag, index) => (
              <TagsInput.Item key={`${tag}-${index}`} index={index} value={tag}>
                <TagsInput.ItemPreview>
                  <TagsInput.ItemText>{tag}</TagsInput.ItemText>
                </TagsInput.ItemPreview>
              </TagsInput.Item>
            ))}
            <TagsInput.Input />
          </TagsInput.Control>
        </TagsInput.Root>
      );
    });

    await render(<PasteDemo />);

    const input = screen.querySelector('[data-leve-tags-input-input]') as HTMLInputElement;
    await userEvent(input, 'paste', {
      __levePastedText: 'Qwik, Solid',
      clipboardData: { getData: () => '' },
    });

    const texts = Array.from(screen.querySelectorAll('[data-leve-tags-input-item-text]'));
    expect(texts).toHaveLength(2);
    expect(texts[0]?.textContent).toBe('Qwik');
    expect(texts[1]?.textContent).toBe('Solid');
  });

  it('composes TagsInput.Control and TagsInput.Input with Combobox via as', async () => {
    const { screen, render } = await createDOM();

    await render(
      <TagsInput.Root defaultValue={['Qwik']}>
        <Combobox.Root>
          <TagsInput.Label>Frameworks</TagsInput.Label>
          <TagsInput.Control as={Combobox.Control}>
            <TagsInput.Item index={0} value="Qwik">
              <TagsInput.ItemPreview>
                <TagsInput.ItemText>Qwik</TagsInput.ItemText>
              </TagsInput.ItemPreview>
            </TagsInput.Item>
            <TagsInput.Input as={Combobox.Input} />
          </TagsInput.Control>
          <Combobox.Content>
            <Combobox.List aria-label="Suggestions">
              <Combobox.Item value="Vitest">
                <Combobox.ItemText>Vitest</Combobox.ItemText>
              </Combobox.Item>
            </Combobox.List>
          </Combobox.Content>
        </Combobox.Root>
      </TagsInput.Root>,
    );

    const label = screen.querySelector('[data-leve-tags-input-label]');
    const control = screen.querySelector('[data-leve-tags-input-control]');
    const input = screen.querySelector('[data-leve-tags-input-input]');

    expect(control?.hasAttribute('data-leve-combobox-control')).toBe(true);
    expect(input?.hasAttribute('data-leve-combobox-input')).toBe(true);
    expect(input?.getAttribute('role')).toBe('combobox');
    expect(input?.id).toBe(label?.getAttribute('for'));
  });

  it('skips Enter custom tag creation when __leveComboboxHandled is true', async () => {
    const { screen, render, userEvent } = await createDOM();

    const Demo = component$(() => {
      const tags = useSignal<string[]>([]);
      return (
        <TagsInput.Root bind:value={tags}>
          <TagsInput.Control>
            {tags.value.map((tag, index) => (
              <TagsInput.Item key={`${tag}-${index}`} index={index} value={tag}>
                <TagsInput.ItemPreview>
                  <TagsInput.ItemText>{tag}</TagsInput.ItemText>
                </TagsInput.ItemPreview>
              </TagsInput.Item>
            ))}
            <TagsInput.Input />
          </TagsInput.Control>
        </TagsInput.Root>
      );
    });

    await render(<Demo />);

    const input = screen.querySelector('[data-leve-tags-input-input]') as HTMLInputElement;
    input.value = 'vi';
    await userEvent(input, 'keydown', { key: 'Enter', __leveComboboxHandled: true });

    expect(screen.querySelectorAll('[data-leve-tags-input-item]').length).toBe(0);
  });

  it('updates Control and Input state/invalid attributes reactively inside a dynamic Field', async () => {
    const { screen, render, userEvent } = await createDOM();

    const DynamicFieldExample = component$(() => {
      const tags = useSignal<string[]>(['accessibility']);

      return (
        <Field.Root invalid={tags.value.length === 0} required hasDescription>
          <Field.Label>Skills</Field.Label>
          <TagsInput.Root bind:value={tags}>
            <TagsInput.Control>
              {tags.value.map((tag, index) => (
                <TagsInput.Item key={`${tag}-${index}`} index={index} value={tag}>
                  <TagsInput.ItemPreview>
                    <TagsInput.ItemText>{tag}</TagsInput.ItemText>
                    <TagsInput.ItemDeleteTrigger>×</TagsInput.ItemDeleteTrigger>
                  </TagsInput.ItemPreview>
                </TagsInput.Item>
              ))}
              <TagsInput.Input />
            </TagsInput.Control>
          </TagsInput.Root>
          <Field.Description>Add your skills</Field.Description>
          <Field.ErrorMessage>Please enter at least one skill.</Field.ErrorMessage>
        </Field.Root>
      );
    });

    await render(<DynamicFieldExample />);

    const root = screen.querySelector('[data-leve-tags-input]');
    const control = screen.querySelector('[data-leve-tags-input-control]');
    const input = screen.querySelector('[data-leve-tags-input-input]') as HTMLInputElement;

    expect(root?.getAttribute('data-state')).toBe('has-tags');
    expect(root?.hasAttribute('data-invalid')).toBe(false);
    expect(control?.getAttribute('data-state')).toBe('has-tags');
    expect(control?.hasAttribute('data-invalid')).toBe(false);
    expect(input.getAttribute('data-state')).toBe('has-tags');
    expect(input.hasAttribute('data-invalid')).toBe(false);
    expect(input.getAttribute('aria-invalid')).toBeNull();

    await userEvent('[data-leve-tags-input-item-delete-trigger]', 'click');

    expect(root?.getAttribute('data-state')).toBe('empty');
    expect(root?.hasAttribute('data-invalid')).toBe(true);
    expect(root?.getAttribute('aria-invalid')).toBeNull();
    expect(control?.getAttribute('data-state')).toBe('empty');
    expect(control?.hasAttribute('data-invalid')).toBe(true);
    expect(input.getAttribute('data-state')).toBe('empty');
    expect(input.hasAttribute('data-invalid')).toBe(true);
    expect(input.getAttribute('aria-invalid')).toBe('true');

    input.value = 'qwik';
    await userEvent(input, 'input');
    await userEvent(input, 'keydown', { key: 'Enter' });

    expect(root?.getAttribute('data-state')).toBe('has-tags');
    expect(root?.hasAttribute('data-invalid')).toBe(false);
    expect(control?.getAttribute('data-state')).toBe('has-tags');
    expect(control?.hasAttribute('data-invalid')).toBe(false);
    expect(input.getAttribute('data-state')).toBe('has-tags');
    expect(input.hasAttribute('data-invalid')).toBe(false);
    expect(input.getAttribute('aria-invalid')).toBeNull();
  });

  it('handles regex range delimiters safely when pasting', async () => {
    const cases: Array<{ delimiter: string; pasted: string; expected: string[] }> = [
      { delimiter: 'z-a', pasted: 'onez-atwoz-athree', expected: ['one', 'two', 'three'] },
      { delimiter: ';-', pasted: 'alpha;-beta;-gamma', expected: ['alpha', 'beta', 'gamma'] },
      { delimiter: 'a-z', pasted: 'fooa-zbar,baz', expected: ['foo', 'bar', 'baz'] },
      { delimiter: '', pasted: 'ab,cd\nef', expected: ['ab', 'cd', 'ef'] },
    ];

    for (const testCase of cases) {
      const { screen, render, userEvent } = await createDOM();
      const PasteDelimiterDemo = component$(() => {
        const tags = useSignal<string[]>([]);
        return (
          <TagsInput.Root bind:value={tags} addOnPaste delimiter={testCase.delimiter}>
            <TagsInput.Control>
              {tags.value.map((tag, index) => (
                <TagsInput.Item key={`${tag}-${index}`} index={index} value={tag}>
                  <TagsInput.ItemPreview>
                    <TagsInput.ItemText>{tag}</TagsInput.ItemText>
                  </TagsInput.ItemPreview>
                </TagsInput.Item>
              ))}
              <TagsInput.Input />
            </TagsInput.Control>
          </TagsInput.Root>
        );
      });

      await render(<PasteDelimiterDemo />);
      const input = screen.querySelector('[data-leve-tags-input-input]') as HTMLInputElement;
      await userEvent(input, 'paste', {
        __levePastedText: testCase.pasted,
        clipboardData: { getData: () => testCase.pasted },
      });

      const texts = Array.from(screen.querySelectorAll('[data-leve-tags-input-item-text]')).map(
        (el) => el.textContent,
      );
      expect(texts).toEqual(testCase.expected);
    }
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

    it('restores uncontrolled defaultValue, clears draft input, and calls onValueChange$ on form reset', async () => {
      const Demo = component$(() => {
        const log = useSignal<string[][]>([]);
        return (
          <div>
            <form id="tags-reset-form">
              <TagsInput.Root
                defaultValue={['qwik']}
                onValueChange$={$((next: string[]) => {
                  log.value = [...log.value, next];
                })}
              >
                <TagsInput.Control>
                  <TagsInput.Input />
                </TagsInput.Control>
                <TagsInput.HiddenInput name="tags" />
              </TagsInput.Root>
            </form>
            <output class="log">{JSON.stringify(log.value)}</output>
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<Demo />);

      const form = screen.querySelector('#tags-reset-form') as HTMLFormElement;
      const input = screen.querySelector('[data-leve-tags-input-input]') as HTMLInputElement;
      const hidden = screen.querySelector(
        '[data-leve-tags-input-hidden-input]',
      ) as HTMLInputElement;

      input.value = 'vite,';
      await userEvent(input, 'input');
      expect(hidden.value).toBe('qwik,vite');

      input.value = 'draft';
      await userEvent(input, 'input');
      expect(input.value).toBe('draft');

      // Simulate native browser reset clearing hidden input value
      hidden.value = '';
      await dispatchReset(form, screen, userEvent);

      expect(hidden.value).toBe('qwik');
      expect(input.value).toBe('');
      expect(screen.querySelector('[data-leve-tags-input]')?.getAttribute('data-state')).toBe(
        'has-tags',
      );
      expect(screen.querySelector('.log')?.textContent).toBe('[["qwik","vite"],["qwik"]]');
    });

    it('preserves controlled bind:value, clears transient input, and re-syncs hidden input on form reset', async () => {
      const ControlledReset = component$(() => {
        const tags = useSignal<string[]>(['qwik', 'vitest']);
        return (
          <form id="tags-controlled-reset-form">
            <TagsInput.Root bind:value={tags}>
              <TagsInput.Control>
                <TagsInput.Input />
              </TagsInput.Control>
              <TagsInput.HiddenInput name="tags" />
            </TagsInput.Root>
          </form>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<ControlledReset />);

      const form = screen.querySelector('#tags-controlled-reset-form') as HTMLFormElement;
      const input = screen.querySelector('[data-leve-tags-input-input]') as HTMLInputElement;
      const hidden = screen.querySelector(
        '[data-leve-tags-input-hidden-input]',
      ) as HTMLInputElement;

      input.value = 'draft';
      await userEvent(input, 'input');
      hidden.value = '';
      await dispatchReset(form, screen, userEvent);

      expect(hidden.value).toBe('qwik,vitest');
      expect(input.value).toBe('');
    });

    it('handles external form attribute and respects preventDefault() on reset', async () => {
      const { screen, render, userEvent } = await createDOM();
      await render(
        <div>
          <form id="external-tags-form" />
          <TagsInput.Root defaultValue={['qwik']}>
            <TagsInput.Control>
              <TagsInput.Input />
            </TagsInput.Control>
            <TagsInput.HiddenInput name="tags" form="external-tags-form" />
          </TagsInput.Root>
        </div>,
      );

      const form = screen.querySelector('#external-tags-form') as HTMLFormElement;
      const input = screen.querySelector('[data-leve-tags-input-input]') as HTMLInputElement;
      const hidden = screen.querySelector(
        '[data-leve-tags-input-hidden-input]',
      ) as HTMLInputElement;

      input.value = 'vite,';
      await userEvent(input, 'input');
      expect(hidden.value).toBe('qwik,vite');

      let shouldPrevent = true;
      form.addEventListener('reset', (event) => {
        if (shouldPrevent) event.preventDefault();
      });
      await dispatchReset(form, screen, userEvent);
      expect(hidden.value).toBe('qwik,vite');

      shouldPrevent = false;
      await dispatchReset(form, screen, userEvent);
      expect(hidden.value).toBe('qwik');
    });
  });
});
