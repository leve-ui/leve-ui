import type { Meta, StoryObj } from 'storybook-framework-qwik';
import AsyncUnavailableDatesDemo from './demos/calendar/async-unavailable-dates';
import asyncUnavailableDatesSource from './demos/calendar/async-unavailable-dates?raw';
import asyncUnavailableDatesCss from './demos/calendar/async-unavailable-dates.css?raw';
import ControlledDemo from './demos/calendar/controlled';
import controlledSource from './demos/calendar/controlled?raw';
import controlledCss from './demos/calendar/controlled.css?raw';
import DefaultDemo from './demos/calendar/default';
import defaultSource from './demos/calendar/default?raw';
import defaultCss from './demos/calendar/default.css?raw';
import DisabledDemo from './demos/calendar/disabled';
import disabledSource from './demos/calendar/disabled?raw';
import disabledCss from './demos/calendar/disabled.css?raw';
import LocaleDemo from './demos/calendar/locale';
import localeSource from './demos/calendar/locale?raw';
import localeCss from './demos/calendar/locale.css?raw';
import MinMaxDemo from './demos/calendar/min-max';
import minMaxSource from './demos/calendar/min-max?raw';
import minMaxCss from './demos/calendar/min-max.css?raw';
import MultiMonthDemo from './demos/calendar/multi-month';
import multiMonthSource from './demos/calendar/multi-month?raw';
import multiMonthCss from './demos/calendar/multi-month.css?raw';
import RangeDemo from './demos/calendar/range';
import rangeSource from './demos/calendar/range?raw';
import rangeCss from './demos/calendar/range.css?raw';
import UnavailableDatesDemo from './demos/calendar/unavailable-dates';
import unavailableDatesSource from './demos/calendar/unavailable-dates?raw';
import unavailableDatesCss from './demos/calendar/unavailable-dates.css?raw';
import WithFooterDemo from './demos/calendar/with-footer';
import withFooterSource from './demos/calendar/with-footer?raw';
import withFooterCss from './demos/calendar/with-footer.css?raw';
import { demoSource } from './source';

const meta: Meta = {
  title: 'Components/Calendar',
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

export const Range: Story = {
  render: () => <RangeDemo />,
  parameters: { docs: { source: { code: demoSource(rangeSource, rangeCss, 'range.css') } } },
};

export const MultiMonth: Story = {
  render: () => <MultiMonthDemo />,
  parameters: {
    docs: { source: { code: demoSource(multiMonthSource, multiMonthCss, 'multi-month.css') } },
  },
};

export const MinMax: Story = {
  render: () => <MinMaxDemo />,
  parameters: { docs: { source: { code: demoSource(minMaxSource, minMaxCss, 'min-max.css') } } },
};

export const UnavailableDates: Story = {
  render: () => <UnavailableDatesDemo />,
  parameters: {
    docs: {
      source: {
        code: demoSource(unavailableDatesSource, unavailableDatesCss, 'unavailable-dates.css'),
      },
    },
  },
};

export const AsyncUnavailableDates: Story = {
  render: () => <AsyncUnavailableDatesDemo />,
  parameters: {
    docs: {
      source: {
        code: demoSource(
          asyncUnavailableDatesSource,
          asyncUnavailableDatesCss,
          'async-unavailable-dates.css',
        ),
      },
    },
  },
};

export const Locale: Story = {
  render: () => <LocaleDemo />,
  parameters: { docs: { source: { code: demoSource(localeSource, localeCss, 'locale.css') } } },
};

export const Disabled: Story = {
  render: () => <DisabledDemo />,
  parameters: {
    docs: { source: { code: demoSource(disabledSource, disabledCss, 'disabled.css') } },
  },
};

export const WithFooter: Story = {
  render: () => <WithFooterDemo />,
  parameters: {
    docs: { source: { code: demoSource(withFooterSource, withFooterCss, 'with-footer.css') } },
  },
};
