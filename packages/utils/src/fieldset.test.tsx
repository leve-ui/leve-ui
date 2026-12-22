import { component$, Slot, useComputed$, useContextProvider, useSignal } from '@builder.io/qwik';
import { createDOM } from '@builder.io/qwik/testing';
import { describe, expect, it } from 'vitest';
import { fieldsetContextId, useFieldsetContext } from './fieldset';

const Reader = component$<{ class?: string }>((props) => {
  const ctx = useFieldsetContext();
  return (
    <span
      class={props.class}
      data-present={String(ctx !== null)}
      data-disabled={ctx ? String(ctx.disabled.value) : undefined}
      data-parent-disabled={ctx ? String(ctx.parentDisabled.value) : undefined}
    />
  );
});

const Provider = component$<{ disabled?: boolean; parentDisabled?: boolean }>((props) => {
  const disabled = useComputed$(() => Boolean(props.disabled));
  const parentDisabled = useComputed$(() => Boolean(props.parentDisabled));
  useContextProvider(fieldsetContextId, { disabled, parentDisabled });
  return (
    <div>
      <Slot />
    </div>
  );
});

describe('fieldset context', () => {
  it('uses leve-ui.fieldset as context ID and returns null outside provider', async () => {
    expect(fieldsetContextId.id).toBe('leve-ui.fieldset');

    const { screen, render } = await createDOM();
    await render(<Reader class="outside" />);

    const el = screen.querySelector('.outside');
    expect(el?.getAttribute('data-present')).toBe('false');
    expect(el?.hasAttribute('data-disabled')).toBe(false);
    expect(el?.hasAttribute('data-parent-disabled')).toBe(false);
  });

  it('exposes disabled and parentDisabled signals reactively and allows nested shadowing', async () => {
    const DynamicFieldset = component$(() => {
      const disabled = useSignal(false);
      const parentDisabled = useSignal(false);
      useContextProvider(fieldsetContextId, { disabled, parentDisabled });

      return (
        <div>
          <Reader class="outer" />
          <Provider disabled={parentDisabled.value} parentDisabled={disabled.value}>
            <Reader class="legend" />
          </Provider>
          <button
            type="button"
            class="toggle"
            onClick$={() => {
              disabled.value = !disabled.value;
            }}
          >
            Toggle
          </button>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<DynamicFieldset />);

    const outer = screen.querySelector('.outer');
    const legend = screen.querySelector('.legend');
    expect(outer?.getAttribute('data-present')).toBe('true');
    expect(outer?.getAttribute('data-disabled')).toBe('false');
    expect(outer?.getAttribute('data-parent-disabled')).toBe('false');
    expect(legend?.getAttribute('data-disabled')).toBe('false');
    expect(legend?.getAttribute('data-parent-disabled')).toBe('false');

    await userEvent('.toggle', 'click');
    expect(outer?.getAttribute('data-disabled')).toBe('true');
    // Nested provider overrides outer disabled with parentDisabled (still false)
    expect(legend?.getAttribute('data-disabled')).toBe('false');
  });
});
