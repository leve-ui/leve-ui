import type { Meta, StoryObj } from 'storybook-framework-qwik';
import CenteredDemo from './demos/tour/centered';
import centeredSource from './demos/tour/centered?raw';
import centeredCss from './demos/tour/centered.css?raw';
import ControlledDemo from './demos/tour/controlled';
import controlledSource from './demos/tour/controlled?raw';
import controlledCss from './demos/tour/controlled.css?raw';
import DefaultDemo from './demos/tour/default';
import defaultSource from './demos/tour/default?raw';
import defaultCss from './demos/tour/default.css?raw';
import ModalDemo from './demos/tour/modal';
import modalSource from './demos/tour/modal?raw';
import modalCss from './demos/tour/modal.css?raw';
import ScrollIntoViewDemo from './demos/tour/scroll-into-view';
import scrollIntoViewSource from './demos/tour/scroll-into-view?raw';
import scrollIntoViewCss from './demos/tour/scroll-into-view.css?raw';
import { demoSource } from './source';

// Each story renders a component$ from demos/tour/ and exposes its full TSX + CSS in Docs "Show code"
const meta: Meta = {
  title: 'Components/Tour',
};

export default meta;

type Story = StoryObj;

export const Default: Story = {
  render: () => <DefaultDemo />,
  parameters: { docs: { source: { code: demoSource(defaultSource, defaultCss, 'default.css') } } },
};

export const Modal: Story = {
  render: () => <ModalDemo />,
  parameters: { docs: { source: { code: demoSource(modalSource, modalCss, 'modal.css') } } },
};

export const Centered: Story = {
  render: () => <CenteredDemo />,
  parameters: {
    docs: { source: { code: demoSource(centeredSource, centeredCss, 'centered.css') } },
  },
};

export const Controlled: Story = {
  render: () => <ControlledDemo />,
  parameters: {
    docs: { source: { code: demoSource(controlledSource, controlledCss, 'controlled.css') } },
  },
};

export const ScrollIntoView: Story = {
  render: () => <ScrollIntoViewDemo />,
  parameters: {
    docs: {
      source: {
        code: demoSource(scrollIntoViewSource, scrollIntoViewCss, 'scroll-into-view.css'),
      },
    },
  },
};
