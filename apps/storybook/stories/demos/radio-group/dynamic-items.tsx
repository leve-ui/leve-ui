import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { RadioGroup } from '@leve-ui/radio-group';
import styles from './dynamic-items.css?inline';

const INITIAL_OPTIONS = [
  { value: 'free', label: 'Free' },
  { value: 'starter', label: 'Starter' },
  { value: 'pro', label: 'Pro' },
];

export default component$(() => {
  useStyles$(styles);
  const options = useSignal(INITIAL_OPTIONS);

  return (
    <div class="radio-group-dynamic-items-wrapper">
      <RadioGroup.Root defaultValue="free" class="radio-group-dynamic-items-root">
        <RadioGroup.Label class="radio-group-dynamic-items-label">Plan</RadioGroup.Label>
        {options.value.map((opt) => (
          <RadioGroup.Item key={opt.value} value={opt.value} class="radio-group-dynamic-items-item">
            <RadioGroup.Indicator class="radio-group-dynamic-items-indicator" />
            {opt.label}
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
      <div class="radio-group-dynamic-items-actions">
        <button
          type="button"
          class="radio-group-dynamic-items-button"
          disabled={!options.value.some((opt) => opt.value === 'free')}
          onClick$={() => {
            options.value = options.value.filter((opt) => opt.value !== 'free');
          }}
        >
          Remove Free
        </button>
        <button
          type="button"
          class="radio-group-dynamic-items-button"
          disabled={!options.value.some((opt) => opt.value === 'pro')}
          onClick$={() => {
            options.value = options.value.filter((opt) => opt.value !== 'pro');
          }}
        >
          Remove Pro
        </button>
      </div>
    </div>
  );
});
