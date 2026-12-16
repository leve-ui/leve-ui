import { component$, useStyles$ } from '@builder.io/qwik';
import { Checkbox } from '@leve-ui/checkbox';
import { LuCheck } from '@qwikest/icons/lucide';
import styles from './group-states.css?inline';

export default component$(() => {
  useStyles$(styles);

  return (
    <div class="checkbox-group-states-wrapper">
      <Checkbox.Group invalid aria-label="Required choices" class="checkbox-group-states-group">
        <Checkbox.Root value="terms" class="checkbox-group-states-item">
          <Checkbox.Control class="checkbox-group-states-control">
            <Checkbox.Indicator class="checkbox-group-states-indicator">
              <LuCheck class="checkbox-group-states-icon" aria-hidden="true" />
            </Checkbox.Indicator>
          </Checkbox.Control>
          <Checkbox.Label class="checkbox-group-states-label">Agree to terms</Checkbox.Label>
        </Checkbox.Root>

        <Checkbox.Root value="privacy" class="checkbox-group-states-item">
          <Checkbox.Control class="checkbox-group-states-control">
            <Checkbox.Indicator class="checkbox-group-states-indicator">
              <LuCheck class="checkbox-group-states-icon" aria-hidden="true" />
            </Checkbox.Indicator>
          </Checkbox.Control>
          <Checkbox.Label class="checkbox-group-states-label">Accept privacy policy</Checkbox.Label>
        </Checkbox.Root>
      </Checkbox.Group>

      <Checkbox.Group
        readOnly
        defaultValue={['email']}
        aria-label="Locked preferences"
        class="checkbox-group-states-group"
      >
        <Checkbox.Root value="email" class="checkbox-group-states-item">
          <Checkbox.Control class="checkbox-group-states-control">
            <Checkbox.Indicator class="checkbox-group-states-indicator">
              <LuCheck class="checkbox-group-states-icon" aria-hidden="true" />
            </Checkbox.Indicator>
          </Checkbox.Control>
          <Checkbox.Label class="checkbox-group-states-label">Email alerts</Checkbox.Label>
        </Checkbox.Root>

        <Checkbox.Root value="sms" class="checkbox-group-states-item">
          <Checkbox.Control class="checkbox-group-states-control">
            <Checkbox.Indicator class="checkbox-group-states-indicator">
              <LuCheck class="checkbox-group-states-icon" aria-hidden="true" />
            </Checkbox.Indicator>
          </Checkbox.Control>
          <Checkbox.Label class="checkbox-group-states-label">SMS alerts</Checkbox.Label>
        </Checkbox.Root>
      </Checkbox.Group>
    </div>
  );
});
