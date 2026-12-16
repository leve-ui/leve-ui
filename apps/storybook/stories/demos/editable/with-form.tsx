import { $, component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { Editable } from '@leve-ui/editable';
import { LuCheck, LuPencil, LuX } from '@qwikest/icons/lucide';
import styles from './with-form.css?inline';

export default component$(() => {
  useStyles$(styles);
  const submitted = useSignal<string | null>(null);

  const handleSubmit$ = $((_event: unknown, form: HTMLFormElement) => {
    const formData = new FormData(form);
    const title = formData.get('title');
    submitted.value = `Submitted: ${typeof title === 'string' && title ? title : '(empty)'}`;
  });

  return (
    <div class="editable-with-form-wrapper">
      <form class="editable-with-form-form" preventdefault:submit onSubmit$={handleSubmit$}>
        <Editable.Root
          defaultValue="Initial title"
          placeholder="Enter a title..."
          class="editable-with-form"
        >
          <Editable.Label class="editable-with-form-label">Project title</Editable.Label>
          <div class="editable-with-form-row">
            <Editable.Area class="editable-with-form-area">
              <Editable.Preview class="editable-with-form-preview" />
              <Editable.Input name="title" class="editable-with-form-input" />
            </Editable.Area>
            <Editable.Control class="editable-with-form-control">
              <Editable.EditTrigger class="editable-with-form-trigger" aria-label="Edit">
                <LuPencil class="editable-with-form-icon" aria-hidden="true" />
              </Editable.EditTrigger>
              <Editable.SubmitTrigger
                class="editable-with-form-trigger editable-with-form-save"
                aria-label="Save"
              >
                <LuCheck class="editable-with-form-icon" aria-hidden="true" />
              </Editable.SubmitTrigger>
              <Editable.CancelTrigger class="editable-with-form-trigger" aria-label="Cancel">
                <LuX class="editable-with-form-icon" aria-hidden="true" />
              </Editable.CancelTrigger>
            </Editable.Control>
          </div>
        </Editable.Root>
        <div class="editable-with-form-actions">
          <button type="submit" class="editable-with-form-button">
            Submit
          </button>
          <button type="reset" class="editable-with-form-reset">
            Reset
          </button>
        </div>
      </form>
      {submitted.value !== null && (
        <output class="editable-with-form-output">{submitted.value}</output>
      )}
    </div>
  );
});
