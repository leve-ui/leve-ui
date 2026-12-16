import { component$, useStyles$ } from '@builder.io/qwik';
import { Combobox } from '@leve-ui/combobox';
import { LuCheck, LuChevronDown } from '@qwikest/icons/lucide';
import styles from './disabled.css?inline';

export default component$(() => {
  useStyles$(styles);

  return (
    <Combobox.Root
      disabled
      defaultValue="starter"
      defaultInputValue="Starter"
      class="combobox-disabled"
    >
      <Combobox.Label class="combobox-disabled-label">Plan</Combobox.Label>
      <Combobox.Control class="combobox-disabled-control">
        <Combobox.Input class="combobox-disabled-input" />
        <Combobox.Trigger aria-label="Show plans" class="combobox-disabled-trigger">
          <LuChevronDown aria-hidden="true" class="combobox-disabled-icon" />
        </Combobox.Trigger>
      </Combobox.Control>
      <Combobox.Content sideOffset={4} class="combobox-disabled-content">
        <Combobox.List>
          <Combobox.Item value="free" class="combobox-disabled-item">
            <Combobox.ItemText>Free</Combobox.ItemText>
            <Combobox.ItemIndicator class="combobox-disabled-indicator">
              <LuCheck aria-hidden="true" class="combobox-disabled-icon" />
            </Combobox.ItemIndicator>
          </Combobox.Item>
          <Combobox.Item value="starter" class="combobox-disabled-item">
            <Combobox.ItemText>Starter</Combobox.ItemText>
            <Combobox.ItemIndicator class="combobox-disabled-indicator">
              <LuCheck aria-hidden="true" class="combobox-disabled-icon" />
            </Combobox.ItemIndicator>
          </Combobox.Item>
          <Combobox.Item value="pro" class="combobox-disabled-item">
            <Combobox.ItemText>Pro</Combobox.ItemText>
            <Combobox.ItemIndicator class="combobox-disabled-indicator">
              <LuCheck aria-hidden="true" class="combobox-disabled-icon" />
            </Combobox.ItemIndicator>
          </Combobox.Item>
        </Combobox.List>
      </Combobox.Content>
    </Combobox.Root>
  );
});
