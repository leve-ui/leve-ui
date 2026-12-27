import { $, component$, type PropsOf, Slot, useSignal } from '@builder.io/qwik';
import { createDOM } from '@builder.io/qwik/testing';
import { describe, expect, it } from 'vitest';
import { Tour, type TourStep, useTour } from './index';
import { buildBackdropClipPath, computeSpotlightRect, isRectInViewport } from './tour-geometry';
import { isTourTargetSignal, resolveTourTarget } from './tour-target';

function query(screen: HTMLElement, part: string) {
  return screen.querySelector<HTMLElement>(part ? `[data-leve-tour-${part}]` : '[data-leve-tour]');
}

const SAMPLE_STEPS: TourStep[] = [
  { id: 'intro', target: '#step-1', title: 'Welcome', description: 'First step description' },
  { id: 'search', target: '#step-2', title: 'Search', description: 'Second step description' },
  { id: 'finish', title: 'Finish', description: 'Final centered step' },
];

describe('Tour', () => {
  it('renders all parts with expected elements, roles, popover attributes, and data attributes', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Tour.Root steps={SAMPLE_STEPS}>
        <Tour.Trigger>Start</Tour.Trigger>
        <Tour.Backdrop />
        <Tour.Spotlight />
        <Tour.Content>
          <Tour.Title />
          <Tour.Description />
          <Tour.Progress />
          <Tour.PrevTrigger>Prev</Tour.PrevTrigger>
          <Tour.NextTrigger>Next</Tour.NextTrigger>
          <Tour.Close>Close</Tour.Close>
          <Tour.Arrow />
        </Tour.Content>
      </Tour.Root>,
    );

    expect(query(screen, '')?.tagName).toBe('DIV');
    expect(query(screen, 'trigger')?.getAttribute('type')).toBe('button');
    expect(query(screen, 'backdrop')?.getAttribute('popover')).toBe('manual');
    expect(query(screen, 'backdrop')?.getAttribute('aria-hidden')).toBe('true');
    expect(query(screen, 'spotlight')?.getAttribute('popover')).toBe('manual');
    expect(query(screen, 'spotlight')?.getAttribute('aria-hidden')).toBe('true');
    expect(query(screen, 'content')?.getAttribute('role')).toBe('dialog');
    expect(query(screen, 'content')?.getAttribute('popover')).toBe('manual');
    expect(query(screen, 'title')?.tagName).toBe('H2');
    expect(query(screen, 'description')?.tagName).toBe('P');
    expect(query(screen, 'progress')?.tagName).toBe('SPAN');
    expect(query(screen, 'prev-trigger')?.getAttribute('type')).toBe('button');
    expect(query(screen, 'next-trigger')?.getAttribute('type')).toBe('button');
    expect(query(screen, 'close')?.getAttribute('type')).toBe('button');
    expect(query(screen, 'arrow')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('wires Trigger and Content ARIA relationships and modal attribute', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Tour.Root steps={SAMPLE_STEPS}>
        <Tour.Trigger>Start</Tour.Trigger>
        <Tour.Content>
          <Tour.Title />
          <Tour.Description />
        </Tour.Content>
      </Tour.Root>,
    );

    const trigger = query(screen, 'trigger');
    const content = query(screen, 'content');
    expect(trigger?.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
    expect(trigger?.getAttribute('aria-controls')).toBe(content?.id);
    expect(content?.getAttribute('aria-labelledby')).toBe(query(screen, 'title')?.id);
    expect(content?.getAttribute('aria-describedby')).toBe(query(screen, 'description')?.id);
    expect(content?.hasAttribute('aria-modal')).toBe(false);

    const modalDom = await createDOM();
    await modalDom.render(
      <Tour.Root steps={SAMPLE_STEPS} modal>
        <Tour.Content aria-label="Onboarding">
          <Tour.Description />
        </Tour.Content>
      </Tour.Root>,
    );
    const modalContent = query(modalDom.screen, 'content');
    expect(modalContent?.getAttribute('aria-modal')).toBe('true');
    expect(modalContent?.getAttribute('aria-label')).toBe('Onboarding');
    expect(modalContent?.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('renders step title, description, progress text, and --leve-tour-progress CSS variable', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <Tour.Root steps={SAMPLE_STEPS} defaultOpen>
        <Tour.Content>
          <Tour.Title />
          <Tour.Description />
          <Tour.Progress />
          <Tour.NextTrigger>Next</Tour.NextTrigger>
        </Tour.Content>
      </Tour.Root>,
    );

    expect(query(screen, 'title')?.textContent).toBe('Welcome');
    expect(query(screen, 'description')?.textContent).toBe('First step description');
    expect(query(screen, 'progress')?.textContent).toBe('Step 1 of 3');
    expect(query(screen, 'progress')?.getAttribute('data-step')).toBe('0');
    expect(query(screen, 'progress')?.getAttribute('data-total')).toBe('3');
    expect(query(screen, 'progress')?.getAttribute('style')).toMatch(/--leve-tour-progress:\s*33%/);
    expect(query(screen, 'content')?.getAttribute('data-step-id')).toBe('intro');
    expect(query(screen, 'content')?.hasAttribute('data-anchored')).toBe(true);

    await userEvent('[data-leve-tour-next-trigger]', 'click');
    expect(query(screen, 'title')?.textContent).toBe('Search');
    expect(query(screen, 'progress')?.textContent).toBe('Step 2 of 3');
    expect(query(screen, 'progress')?.getAttribute('style')).toMatch(/--leve-tour-progress:\s*67%/);
    expect(query(screen, 'content')?.getAttribute('data-step-id')).toBe('search');

    await userEvent('[data-leve-tour-next-trigger]', 'click');
    expect(query(screen, 'title')?.textContent).toBe('Finish');
    expect(query(screen, 'progress')?.textContent).toBe('Step 3 of 3');
    expect(query(screen, 'progress')?.getAttribute('style')).toMatch(
      /--leve-tour-progress:\s*100%/,
    );
    expect(query(screen, 'content')?.hasAttribute('data-anchored')).toBe(false);
  });

  it('supports custom format and format={false} on Progress', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Tour.Root steps={SAMPLE_STEPS} defaultStep={1}>
        <Tour.Content>
          <Tour.Progress format="{current} / {total}" data-testid="formatted" />
          <Tour.Progress format={false} data-testid="custom">
            Custom slot
          </Tour.Progress>
        </Tour.Content>
      </Tour.Root>,
    );

    expect(screen.querySelector('[data-testid="formatted"]')?.textContent).toBe('2 / 3');
    expect(screen.querySelector('[data-testid="custom"]')?.textContent).toBe('Custom slot');
  });

  it('navigates steps with PrevTrigger/NextTrigger, fires onComplete$ on final step, and respects closeOnLastStep={false}', async () => {
    const Host = component$(() => {
      const completedCount = useSignal(0);
      return (
        <Tour.Root
          steps={SAMPLE_STEPS}
          defaultOpen
          onComplete$={$(() => {
            completedCount.value += 1;
          })}
        >
          <Tour.Trigger>Start</Tour.Trigger>
          <Tour.Content>
            <Tour.Title />
            <Tour.PrevTrigger>Prev</Tour.PrevTrigger>
            <Tour.NextTrigger>Next</Tour.NextTrigger>
            <Tour.Close>Close</Tour.Close>
          </Tour.Content>
          <span data-testid="completed-count">{completedCount.value}</span>
        </Tour.Root>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<Host />);

    const prev = query(screen, 'prev-trigger') as HTMLButtonElement;
    const next = query(screen, 'next-trigger') as HTMLButtonElement;
    function completed() {
      return screen.querySelector('[data-testid="completed-count"]')?.textContent;
    }

    expect(prev.disabled).toBe(true);
    expect(prev.hasAttribute('data-disabled')).toBe(true);
    expect(next.disabled).toBe(false);
    expect(next.hasAttribute('data-last-step')).toBe(false);

    // Move to step 1 then back to step 0
    await userEvent('[data-leve-tour-next-trigger]', 'click');
    expect(prev.disabled).toBe(false);
    expect(query(screen, 'content')?.getAttribute('data-step')).toBe('1');

    await userEvent('[data-leve-tour-prev-trigger]', 'click');
    expect(prev.disabled).toBe(true);
    expect(query(screen, 'content')?.getAttribute('data-step')).toBe('0');

    // Move to final step (step 2) and complete
    await userEvent('[data-leve-tour-next-trigger]', 'click');
    await userEvent('[data-leve-tour-next-trigger]', 'click');
    expect(next.hasAttribute('data-last-step')).toBe(true);
    expect(next.disabled).toBe(false);
    expect(completed()).toBe('0');

    await userEvent('[data-leve-tour-next-trigger]', 'click');
    expect(completed()).toBe('1');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');

    // Reopening and closing with Close does not invoke onComplete$
    await userEvent('[data-leve-tour-trigger]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
    await userEvent('[data-leve-tour-close]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
    expect(completed()).toBe('1');

    // closeOnLastStep={false} disables NextTrigger on the final step
    const dom2 = await createDOM();
    await dom2.render(
      <Tour.Root steps={SAMPLE_STEPS} defaultOpen defaultStep={2}>
        <Tour.Content>
          <Tour.NextTrigger closeOnLastStep={false}>Next</Tour.NextTrigger>
        </Tour.Content>
      </Tour.Root>,
    );
    const next2 = query(dom2.screen, 'next-trigger') as HTMLButtonElement;
    expect(next2.disabled).toBe(true);
    expect(next2.hasAttribute('data-disabled')).toBe(true);
    expect(next2.hasAttribute('data-last-step')).toBe(true);
  });

  it('resets uncontrolled step to defaultStep on reopen while preserving controlled bind:step', async () => {
    const uncontrolled = await createDOM();
    await uncontrolled.render(
      <Tour.Root steps={SAMPLE_STEPS} defaultStep={1}>
        <Tour.Trigger>Start</Tour.Trigger>
        <Tour.Content>
          <Tour.NextTrigger>Next</Tour.NextTrigger>
          <Tour.Close>Close</Tour.Close>
        </Tour.Content>
      </Tour.Root>,
    );

    await uncontrolled.userEvent('[data-leve-tour-trigger]', 'click');
    expect(query(uncontrolled.screen, 'content')?.getAttribute('data-step')).toBe('1');
    await uncontrolled.userEvent('[data-leve-tour-next-trigger]', 'click');
    expect(query(uncontrolled.screen, 'content')?.getAttribute('data-step')).toBe('2');
    await uncontrolled.userEvent('[data-leve-tour-close]', 'click');

    // Reopening uncontrolled tour resets to defaultStep (1)
    await uncontrolled.userEvent('[data-leve-tour-trigger]', 'click');
    expect(query(uncontrolled.screen, 'content')?.getAttribute('data-step')).toBe('1');

    // Controlled bind:open and bind:step
    const ControlledHost = component$(() => {
      const open = useSignal(false);
      const step = useSignal(1);
      const openChanges = useSignal<boolean[]>([]);
      const stepChanges = useSignal<number[]>([]);
      return (
        <Tour.Root
          steps={SAMPLE_STEPS}
          bind:open={open}
          bind:step={step}
          onOpenChange$={$((nextOpen: boolean) => {
            openChanges.value = [...openChanges.value, nextOpen];
          })}
          onStepChange$={$((nextStep: number) => {
            stepChanges.value = [...stepChanges.value, nextStep];
          })}
        >
          <Tour.Trigger>Start</Tour.Trigger>
          <Tour.Content>
            <Tour.NextTrigger>Next</Tour.NextTrigger>
            <Tour.Close>Close</Tour.Close>
          </Tour.Content>
          <span data-testid="state">{`${open.value}:${step.value}`}</span>
          <span data-testid="open-changes">{JSON.stringify(openChanges.value)}</span>
          <span data-testid="step-changes">{JSON.stringify(stepChanges.value)}</span>
        </Tour.Root>
      );
    });

    const controlled = await createDOM();
    await controlled.render(<ControlledHost />);
    expect(controlled.screen.querySelector('[data-testid="state"]')?.textContent).toBe('false:1');

    await controlled.userEvent('[data-leve-tour-trigger]', 'click');
    expect(controlled.screen.querySelector('[data-testid="state"]')?.textContent).toBe('true:1');
    expect(controlled.screen.querySelector('[data-testid="open-changes"]')?.textContent).toBe(
      '[true]',
    );

    await controlled.userEvent('[data-leve-tour-next-trigger]', 'click');
    expect(controlled.screen.querySelector('[data-testid="state"]')?.textContent).toBe('true:2');
    expect(controlled.screen.querySelector('[data-testid="step-changes"]')?.textContent).toBe(
      '[2]',
    );

    await controlled.userEvent('[data-leve-tour-close]', 'click');
    expect(controlled.screen.querySelector('[data-testid="state"]')?.textContent).toBe('false:2');
    expect(controlled.screen.querySelector('[data-testid="open-changes"]')?.textContent).toBe(
      '[true,false]',
    );

    // Reopening controlled tour preserves bind:step (2)
    await controlled.userEvent('[data-leve-tour-trigger]', 'click');
    expect(controlled.screen.querySelector('[data-testid="state"]')?.textContent).toBe('true:2');
  });

  it('clamps out-of-range steps and handles empty steps gracefully', async () => {
    const clamped = await createDOM();
    await clamped.render(
      <Tour.Root steps={SAMPLE_STEPS} defaultStep={99} defaultOpen>
        <Tour.Content>
          <Tour.Title />
          <Tour.Progress />
        </Tour.Content>
      </Tour.Root>,
    );
    expect(query(clamped.screen, 'content')?.getAttribute('data-step')).toBe('2');
    expect(query(clamped.screen, 'title')?.textContent).toBe('Finish');

    const empty = await createDOM();
    await empty.render(
      <Tour.Root steps={[]} defaultOpen>
        <Tour.Content>
          <Tour.Title />
          <Tour.Progress />
          <Tour.PrevTrigger>Prev</Tour.PrevTrigger>
          <Tour.NextTrigger>Next</Tour.NextTrigger>
        </Tour.Content>
      </Tour.Root>,
    );
    expect(query(empty.screen, 'progress')?.getAttribute('data-total')).toBe('0');
    expect(query(empty.screen, 'progress')?.textContent).toBe('');
    expect((query(empty.screen, 'prev-trigger') as HTMLButtonElement).disabled).toBe(true);
    expect((query(empty.screen, 'next-trigger') as HTMLButtonElement).disabled).toBe(true);
  });

  it('overrides IDs via ids prop, passes arbitrary props without leaking internal props, and supports as prop', async () => {
    type CustomBtnProps = PropsOf<'button'> & { variant?: string };
    const CustomButton = component$<CustomBtnProps>(({ variant, onClick$, ...props }) => {
      const clicks = useSignal(0);
      return (
        <button
          type="button"
          {...props}
          data-variant={variant}
          data-clicks={clicks.value}
          onClick$={[
            $(() => {
              clicks.value += 1;
            }),
            onClick$,
          ]}
        >
          <Slot />
        </button>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(
      <Tour.Root
        steps={SAMPLE_STEPS}
        ids={{
          trigger: 't-id',
          backdrop: 'b-id',
          spotlight: 's-id',
          content: 'c-id',
          title: 'ti-id',
          description: 'd-id',
        }}
        modal
        spotlightPadding={8}
        class="tour-root"
      >
        <Tour.Trigger as={CustomButton} variant="start">
          Start
        </Tour.Trigger>
        <Tour.Backdrop class="tour-backdrop" />
        <Tour.Spotlight class="tour-spotlight" />
        <Tour.Content side="top" sideOffset={12} class="tour-content">
          <Tour.Title />
          <Tour.Description />
          <Tour.PrevTrigger as={CustomButton} variant="prev">
            Prev
          </Tour.PrevTrigger>
          <Tour.NextTrigger as={CustomButton} variant="next">
            Next
          </Tour.NextTrigger>
          <Tour.Close as={CustomButton} variant="close">
            Close
          </Tour.Close>
        </Tour.Content>
      </Tour.Root>,
    );

    expect(query(screen, '')?.className).toBe('tour-root');
    expect(query(screen, '')?.hasAttribute('spotlightpadding')).toBe(false);
    expect(query(screen, 'trigger')?.id).toBe('t-id');
    expect(query(screen, 'backdrop')?.id).toBe('b-id');
    expect(query(screen, 'spotlight')?.id).toBe('s-id');
    expect(query(screen, 'content')?.id).toBe('c-id');
    expect(query(screen, 'content')?.className).toBe('tour-content');
    expect(query(screen, 'content')?.hasAttribute('side')).toBe(false);
    expect(query(screen, 'content')?.hasAttribute('sideoffset')).toBe(false);
    expect(query(screen, 'title')?.id).toBe('ti-id');
    expect(query(screen, 'description')?.id).toBe('d-id');

    await userEvent('[data-leve-tour-trigger]', 'click');
    expect(query(screen, 'trigger')?.getAttribute('data-clicks')).toBe('1');
    expect(query(screen, 'trigger')?.getAttribute('data-variant')).toBe('start');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');

    await userEvent('[data-leve-tour-next-trigger]', 'click');
    expect(query(screen, 'next-trigger')?.getAttribute('data-clicks')).toBe('1');
    expect(query(screen, 'content')?.getAttribute('data-step')).toBe('1');

    await userEvent('[data-leve-tour-prev-trigger]', 'click');
    expect(query(screen, 'prev-trigger')?.getAttribute('data-clicks')).toBe('1');
    expect(query(screen, 'content')?.getAttribute('data-step')).toBe('0');

    await userEvent('[data-leve-tour-close]', 'click');
    expect(query(screen, 'close')?.getAttribute('data-clicks')).toBe('1');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
  });

  it('exposes reactive state and QRL actions from useTour()', async () => {
    const Controls = component$(() => {
      const tour = useTour<{ badge: string }>();
      return (
        <div>
          <span data-testid="hook-state">
            {`${tour.open.value}:${tour.step.value}:${tour.totalSteps.value}:${tour.isFirstStep.value}:${tour.isLastStep.value}:${tour.currentStep.value?.data?.badge ?? ''}`}
          </span>
          <button type="button" data-testid="hook-open" onClick$={() => tour.open$()}>
            Open
          </button>
          <button type="button" data-testid="hook-next" onClick$={() => tour.next$()}>
            Next
          </button>
          <button type="button" data-testid="hook-prev" onClick$={() => tour.prev$()}>
            Prev
          </button>
          <button type="button" data-testid="hook-goto" onClick$={() => tour.goTo$(2)}>
            GoTo2
          </button>
          <button type="button" data-testid="hook-close" onClick$={() => tour.close$()}>
            Close
          </button>
        </div>
      );
    });

    const typedSteps: TourStep<{ badge: string }>[] = [
      { title: 'One', data: { badge: 'new' } },
      { title: 'Two', data: { badge: 'tip' } },
      { title: 'Three', data: { badge: 'done' } },
    ];

    const { screen, render, userEvent } = await createDOM();
    await render(
      <Tour.Root steps={typedSteps}>
        <Controls />
        <Tour.Content>
          <Tour.Title />
        </Tour.Content>
      </Tour.Root>,
    );

    function readState() {
      return screen.querySelector('[data-testid="hook-state"]')?.textContent;
    }
    expect(readState()).toBe('false:0:3:true:false:new');

    await userEvent('[data-testid="hook-open"]', 'click');
    expect(readState()).toBe('true:0:3:true:false:new');

    await userEvent('[data-testid="hook-next"]', 'click');
    expect(readState()).toBe('true:1:3:false:false:tip');

    await userEvent('[data-testid="hook-prev"]', 'click');
    expect(readState()).toBe('true:0:3:true:false:new');

    await userEvent('[data-testid="hook-goto"]', 'click');
    expect(readState()).toBe('true:2:3:false:true:done');

    await userEvent('[data-testid="hook-close"]', 'click');
    expect(readState()).toBe('false:2:3:false:true:done');
  });
});

describe('tour-geometry helpers', () => {
  it('computes padded spotlight rectangle and clamps negative padding', () => {
    expect(computeSpotlightRect({ left: 100, top: 50, width: 120, height: 40 }, 8)).toEqual({
      x: 92,
      y: 42,
      width: 136,
      height: 56,
    });
    expect(computeSpotlightRect({ left: 10, top: 20, width: 30, height: 15 }, -5)).toEqual({
      x: 10,
      y: 20,
      width: 30,
      height: 15,
    });
  });

  it('builds nonzero winding SVG path for sharp and rounded cutouts with clamped radius', () => {
    const rect = { x: 100, y: 80, width: 200, height: 60 };
    expect(buildBackdropClipPath(1280, 720, rect, 0)).toBe(
      'path("M 0 0 H 1280 V 720 H 0 Z M 100 80 V 140 H 300 V 80 Z")',
    );

    const rounded = buildBackdropClipPath(1280, 720, rect, 8);
    expect(rounded).toContain('M 0 0 H 1280 V 720 H 0 Z');
    expect(rounded).toContain('M 108 80 A 8 8 0 0 0 100 88 V 132 A 8 8 0 0 0 108 140');
    expect(rounded).toContain('H 292 A 8 8 0 0 0 300 132 V 88 A 8 8 0 0 0 292 80 Z');

    // Radius larger than half height (30) is clamped to 30
    const clampedRadius = buildBackdropClipPath(1280, 720, rect, 999);
    expect(clampedRadius).toContain('A 30 30 0 0 0');
  });

  it('returns outer-only path when spotlight dimensions are zero or negative', () => {
    expect(buildBackdropClipPath(800, 600, { x: 10, y: 20, width: 0, height: 40 }, 8)).toBe(
      'path("M 0 0 H 800 V 600 H 0 Z")',
    );
    expect(buildBackdropClipPath(800, 600, { x: 10, y: 20, width: 40, height: -5 }, 8)).toBe(
      'path("M 0 0 H 800 V 600 H 0 Z")',
    );
  });

  it('rounds fractional coordinates and viewport dimensions consistently', () => {
    const clip = buildBackdropClipPath(
      1024.126,
      768.994,
      { x: 10.334, y: 20.666, width: 100.555, height: 50.111 },
      4.444,
    );
    expect(clip).toContain('M 0 0 H 1024.13 V 768.99 H 0 Z');
    expect(clip).toContain('A 4.44 4.44 0 0 0');
  });

  it('detects whether a rect is fully inside the viewport', () => {
    expect(isRectInViewport({ top: 10, left: 20, right: 200, bottom: 100 }, 1024, 768)).toBe(true);
    expect(isRectInViewport({ top: 0, left: 0, right: 1024, bottom: 768 }, 1024, 768)).toBe(true);
    expect(isRectInViewport({ top: -1, left: 20, right: 200, bottom: 100 }, 1024, 768)).toBe(false);
    expect(isRectInViewport({ top: 10, left: -1, right: 200, bottom: 100 }, 1024, 768)).toBe(false);
    expect(isRectInViewport({ top: 10, left: 20, right: 1025, bottom: 100 }, 1024, 768)).toBe(
      false,
    );
    expect(isRectInViewport({ top: 10, left: 20, right: 200, bottom: 800 }, 1024, 768)).toBe(false);
  });
});

describe('tour-target helpers', () => {
  it('identifies Qwik signal-like targets', () => {
    expect(isTourTargetSignal(undefined)).toBe(false);
    expect(isTourTargetSignal(null)).toBe(false);
    expect(isTourTargetSignal('#step-1')).toBe(false);
    expect(isTourTargetSignal({ value: undefined } as TourStep['target'])).toBe(true);
  });

  it('returns null for empty, invalid, or disconnected selectors and resolves connected elements', async () => {
    const { screen, render } = await createDOM();
    await render(
      <div>
        <button id="tour-btn" type="button">
          Target
        </button>
        <div id="owner" />
      </div>,
    );
    const owner = screen.querySelector<HTMLElement>('#owner');
    const button = screen.querySelector<HTMLElement>('#tour-btn');
    if (!owner || !button) throw new Error('Expected owner and button elements');

    expect(await resolveTourTarget(null, owner)).toBeNull();
    expect(await resolveTourTarget('   ', owner)).toBeNull();
    expect(await resolveTourTarget('[invalid', owner)).toBeNull();
    expect(await resolveTourTarget('#missing', owner)).toBeNull();

    // Qwik's test DOM (domino) does not implement Node.getRootNode or Node.isConnected
    Object.defineProperty(owner, 'getRootNode', {
      configurable: true,
      value: () => owner.ownerDocument,
    });
    Object.defineProperty(button, 'isConnected', { configurable: true, get: () => false });
    expect(await resolveTourTarget('#tour-btn', owner)).toBeNull();

    Object.defineProperty(button, 'isConnected', { configurable: true, get: () => true });
    expect((await resolveTourTarget('#tour-btn', owner))?.id).toBe('tour-btn');
  });
});
