import { component$, useStyles$ } from '@builder.io/qwik';
import { Tabs } from '@leve-ui/tabs';
import styles from './special-values.css?inline';

const TABS = [
  { value: 'a b', label: 'Space (a b)', panel: 'Panel for a b' },
  { value: 'a-b', label: 'Hyphen (a-b)', panel: 'Panel for a-b' },
  { value: '日本語', label: 'Japanese (日本語)', panel: 'Panel for 日本語' },
  { value: '中国語', label: 'Chinese (中国語)', panel: 'Panel for 中国語' },
];

export default component$(() => {
  useStyles$(styles);

  return (
    <Tabs.Root defaultValue="a b" class="tabs-special-values-root">
      <Tabs.List aria-label="Special tab values" class="tabs-special-values-list">
        {TABS.map((tab) => (
          <Tabs.Trigger key={tab.value} value={tab.value} class="tabs-special-values-trigger">
            {tab.label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {TABS.map((tab) => (
        <Tabs.Content key={tab.value} value={tab.value} class="tabs-special-values-content">
          {tab.panel}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
});
