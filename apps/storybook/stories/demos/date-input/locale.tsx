import { component$, useStyles$ } from '@builder.io/qwik';
import { DateInput, getDateInputSegments } from '@leve-ui/date-input';
import styles from './locale.css?inline';

export default component$(() => {
  useStyles$(styles);
  const jaSegments = getDateInputSegments('ja-JP');
  const deSegments = getDateInputSegments('de-DE');

  return (
    <div class="date-input-locale-stack">
      <DateInput.Root locale="ja-JP" defaultValue="2026-03-15" class="date-input-locale">
        <DateInput.Label class="date-input-locale-label">Japanese (ja-JP)</DateInput.Label>
        <div class="date-input-locale-control">
          {jaSegments.map((seg, index) =>
            seg.type === 'literal' ? (
              <DateInput.Literal key={index} class="date-input-locale-literal">
                {seg.text}
              </DateInput.Literal>
            ) : (
              <DateInput.Segment key={seg.type} type={seg.type} class="date-input-locale-segment" />
            ),
          )}
        </div>
      </DateInput.Root>

      <DateInput.Root locale="de-DE" defaultValue="2026-03-15" class="date-input-locale">
        <DateInput.Label class="date-input-locale-label">German (de-DE)</DateInput.Label>
        <div class="date-input-locale-control">
          {deSegments.map((seg, index) =>
            seg.type === 'literal' ? (
              <DateInput.Literal key={index} class="date-input-locale-literal">
                {seg.text}
              </DateInput.Literal>
            ) : (
              <DateInput.Segment key={seg.type} type={seg.type} class="date-input-locale-segment" />
            ),
          )}
        </div>
      </DateInput.Root>
    </div>
  );
});
