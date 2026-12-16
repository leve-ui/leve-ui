import type { Meta, StoryObj } from 'storybook-framework-qwik';
import ControlledDemo from './demos/tooltip/controlled';
import controlledSource from './demos/tooltip/controlled?raw';
import controlledCss from './demos/tooltip/controlled.css?raw';
import CustomTriggerDemo from './demos/tooltip/custom-trigger';
import customTriggerSource from './demos/tooltip/custom-trigger?raw';
import customTriggerCss from './demos/tooltip/custom-trigger.css?raw';
import DefaultDemo from './demos/tooltip/default';
import defaultSource from './demos/tooltip/default?raw';
import defaultCss from './demos/tooltip/default.css?raw';
import { demoSource } from './source';

// 各ストーリーは demos/tooltip/ の component$ を描画し、そのソースを Docs の「Show code」に表示する
const meta: Meta = {
  title: 'Components/Tooltip',
};

export default meta;

type Story = StoryObj;

export const Default: Story = {
  render: () => <DefaultDemo />,
  parameters: { docs: { source: { code: demoSource(defaultSource, defaultCss, 'default.css') } } },
};

export const CustomTrigger: Story = {
  render: () => <CustomTriggerDemo />,
  parameters: {
    docs: {
      source: { code: demoSource(customTriggerSource, customTriggerCss, 'custom-trigger.css') },
    },
  },
};

export const Controlled: Story = {
  render: () => <ControlledDemo />,
  parameters: {
    docs: { source: { code: demoSource(controlledSource, controlledCss, 'controlled.css') } },
  },
};
