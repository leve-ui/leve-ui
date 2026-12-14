import type { Meta, StoryObj } from 'storybook-framework-qwik';
import ControlledDemo from './demos/color-picker/controlled';
import controlledSource from './demos/color-picker/controlled?raw';
import controlledCss from './demos/color-picker/controlled.css?raw';
import DefaultDemo from './demos/color-picker/default';
import defaultSource from './demos/color-picker/default?raw';
import defaultCss from './demos/color-picker/default.css?raw';
import DisabledDemo from './demos/color-picker/disabled';
import disabledSource from './demos/color-picker/disabled?raw';
import disabledCss from './demos/color-picker/disabled.css?raw';
import FormatsDemo from './demos/color-picker/formats';
import formatsSource from './demos/color-picker/formats?raw';
import formatsCss from './demos/color-picker/formats.css?raw';
import HslAreaDemo from './demos/color-picker/hsl-area';
import hslAreaSource from './demos/color-picker/hsl-area?raw';
import hslAreaCss from './demos/color-picker/hsl-area.css?raw';
import InlineDemo from './demos/color-picker/inline';
import inlineSource from './demos/color-picker/inline?raw';
import inlineCss from './demos/color-picker/inline.css?raw';
import SwatchesDemo from './demos/color-picker/swatches';
import swatchesSource from './demos/color-picker/swatches?raw';
import swatchesCss from './demos/color-picker/swatches.css?raw';
import WithFieldDemo from './demos/color-picker/with-field';
import withFieldSource from './demos/color-picker/with-field?raw';
import withFieldCss from './demos/color-picker/with-field.css?raw';
import WithFormDemo from './demos/color-picker/with-form';
import withFormSource from './demos/color-picker/with-form?raw';
import withFormCss from './demos/color-picker/with-form.css?raw';
import { demoSource } from './source';

// Each story renders a component$ from demos/color-picker/ and displays its source in Docs
const meta: Meta = {
  title: 'Components/ColorPicker',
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

export const Formats: Story = {
  render: () => <FormatsDemo />,
  parameters: { docs: { source: { code: demoSource(formatsSource, formatsCss, 'formats.css') } } },
};

export const Inline: Story = {
  render: () => <InlineDemo />,
  parameters: { docs: { source: { code: demoSource(inlineSource, inlineCss, 'inline.css') } } },
};

export const HslArea: Story = {
  render: () => <HslAreaDemo />,
  parameters: {
    docs: { source: { code: demoSource(hslAreaSource, hslAreaCss, 'hsl-area.css') } },
  },
};

export const Swatches: Story = {
  render: () => <SwatchesDemo />,
  parameters: {
    docs: { source: { code: demoSource(swatchesSource, swatchesCss, 'swatches.css') } },
  },
};

export const WithField: Story = {
  render: () => <WithFieldDemo />,
  parameters: {
    docs: { source: { code: demoSource(withFieldSource, withFieldCss, 'with-field.css') } },
  },
};

export const WithForm: Story = {
  render: () => <WithFormDemo />,
  parameters: {
    docs: { source: { code: demoSource(withFormSource, withFormCss, 'with-form.css') } },
  },
};

export const Disabled: Story = {
  render: () => <DisabledDemo />,
  parameters: {
    docs: { source: { code: demoSource(disabledSource, disabledCss, 'disabled.css') } },
  },
};
