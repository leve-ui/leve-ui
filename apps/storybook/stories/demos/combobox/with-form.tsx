import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { Combobox } from '@leve-ui/combobox';
import { LuCheck, LuChevronDown } from '@qwikest/icons/lucide';
import styles from './with-form.css?inline';

const FRUITS = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
];

export default component$(() => {
  useStyles$(styles);
  const submitted = useSignal('');

  return (
    <div class="combobox-with-form-wrapper">
      <form
        class="combobox-with-form-form"
        preventdefault:submit
        onSubmit$={(_event, form) => {
          const data = Object.fromEntries(new FormData(form).entries());
          submitted.value = JSON.stringify(data);
        }}
      >
        <Combobox.Root
          defaultValue="apple"
          defaultInputValue="Apple"
          openOnClick
          class="combobox-with-form-root"
        >
          <Combobox.Label class="combobox-with-form-label">Favorite fruit</Combobox.Label>
          <Combobox.Control class="combobox-with-form-control">
            <Combobox.Input placeholder="Choose a fruit" class="combobox-with-form-input" />
            <Combobox.Trigger aria-label="Show favorite fruits" class="combobox-with-form-trigger">
              <LuChevronDown aria-hidden="true" class="combobox-with-form-icon" />
            </Combobox.Trigger>
          </Combobox.Control>
          <Combobox.HiddenInput name="fruit" />
          <Combobox.Content sideOffset={4} class="combobox-with-form-content">
            <Combobox.List>
              {FRUITS.map((fruit) => (
                <Combobox.Item
                  key={fruit.value}
                  value={fruit.value}
                  class="combobox-with-form-item"
                >
                  <Combobox.ItemText>{fruit.label}</Combobox.ItemText>
                  <Combobox.ItemIndicator class="combobox-with-form-indicator">
                    <LuCheck aria-hidden="true" class="combobox-with-form-icon" />
                  </Combobox.ItemIndicator>
                </Combobox.Item>
              ))}
            </Combobox.List>
          </Combobox.Content>
        </Combobox.Root>
        <div class="combobox-with-form-actions">
          <button type="submit" class="combobox-with-form-submit">
            Submit
          </button>
          <button type="reset" class="combobox-with-form-reset">
            Reset
          </button>
        </div>
      </form>
      <output class="combobox-with-form-output">{submitted.value}</output>
    </div>
  );
});
