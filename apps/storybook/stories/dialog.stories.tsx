import type { Meta, StoryObj } from 'storybook-framework-qwik';
import ControlledDemo from './demos/dialog/controlled';
import controlledSource from './demos/dialog/controlled?raw';
import controlledCss from './demos/dialog/controlled.css?raw';
import DefaultDemo from './demos/dialog/default';
import defaultSource from './demos/dialog/default?raw';
import defaultCss from './demos/dialog/default.css?raw';
import NoFocusablesDemo from './demos/dialog/no-focusables';
import noFocusablesSource from './demos/dialog/no-focusables?raw';
import noFocusablesCss from './demos/dialog/no-focusables.css?raw';
import PersistentDemo from './demos/dialog/persistent';
import persistentSource from './demos/dialog/persistent?raw';
import persistentCss from './demos/dialog/persistent.css?raw';
import UnmountDemo from './demos/dialog/unmount';
import unmountSource from './demos/dialog/unmount?raw';
import unmountCss from './demos/dialog/unmount.css?raw';
import { demoSource } from './source';

// 各ストーリーは demos/dialog/ の component$ を描画し、そのソースを Docs の「Show code」に表示する
const meta: Meta = {
  title: 'Components/Dialog',
};

export default meta;

type Story = StoryObj;

export const Default: Story = {
  render: () => <DefaultDemo />,
  parameters: { docs: { source: { code: demoSource(defaultSource, defaultCss, 'default.css') } } },
};

export const Controlled: Story = {
  render: () => <ControlledDemo />,
  parameters: {
    docs: { source: { code: demoSource(controlledSource, controlledCss, 'controlled.css') } },
  },
};

export const Persistent: Story = {
  render: () => <PersistentDemo />,
  parameters: {
    docs: { source: { code: demoSource(persistentSource, persistentCss, 'persistent.css') } },
  },
};

export const NoFocusables: Story = {
  render: () => <NoFocusablesDemo />,
  parameters: {
    docs: {
      source: { code: demoSource(noFocusablesSource, noFocusablesCss, 'no-focusables.css') },
    },
  },
};

export const Unmount: Story = {
  render: () => <UnmountDemo />,
  parameters: {
    docs: { source: { code: demoSource(unmountSource, unmountCss, 'unmount.css') } },
  },
};
