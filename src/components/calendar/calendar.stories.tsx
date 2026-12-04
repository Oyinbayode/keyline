import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import type { CalendarRootProps } from './calendar';
import { Calendar } from './calendar';

function ExampleCalendar(rootProps: Omit<CalendarRootProps, 'children'>) {
  return (
    <Calendar.Root {...rootProps}>
      <Calendar.Header>
        <Calendar.PrevButton />
        <Calendar.Heading />
        <Calendar.NextButton />
      </Calendar.Header>
      <Calendar.Grid />
    </Calendar.Root>
  );
}

const meta = {
  title: 'Components/Calendar',
  component: Calendar.Root,
  argTypes: {
    locale: { control: 'text' },
    weekStartsOn: { control: { type: 'number', min: 0, max: 6 } },
    min: { control: 'text' },
    max: { control: 'text' },
    onValueChange: { action: 'valueChange' },
    disabled: { control: 'boolean' },
    onMonthChange: { action: 'monthChange' },
  },
  render: (args) => <ExampleCalendar {...args} />,
} satisfies Meta<typeof Calendar.Root>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Basic: Story = {
  args: { defaultValue: '2026-11-24' },
};

const isWeekend = (date: string) => [0, 6].includes(new Date(`${date}T00:00Z`).getUTCDay());

export const Unavailable: Story = {
  name: 'Limits and unavailable days',
  args: {
    defaultValue: '2026-11-24',
    min: '2026-11-09',
    max: '2027-01-15',
    isDateUnavailable: isWeekend,
  },
};

function ControlledExample() {
  const [value, setValue] = useState('2026-11-24');
  const [month, setMonth] = useState('2026-11');
  return (
    <div className="kl-example-stack">
      <ExampleCalendar
        value={value}
        onValueChange={setValue}
        month={month}
        onMonthChange={setMonth}
      />
      <div className="kl-example-row">
        <button
          type="button"
          onClick={() => {
            setValue('2027-03-01');
          }}
        >
          Choose 1 March 2027
        </button>
        <button
          type="button"
          onClick={() => {
            setValue('');
          }}
        >
          Clear
        </button>
      </div>
      <p className="kl-example-output">
        value: {JSON.stringify(value)} · month: {JSON.stringify(month)}
      </p>
    </div>
  );
}

export const Controlled: Story = {
  render: () => <ControlledExample />,
};

export const Disabled: Story = {
  args: { defaultValue: '2026-11-24', locale: 'en-GB', disabled: true },
};

export const Locales: Story = {
  name: 'Locales and week starts',
  render: () => (
    <div className="kl-example-row kl-example-wrap">
      <figure className="kl-example-figure">
        <ExampleCalendar locale="en-US" defaultValue="2026-11-24" />
        <figcaption>en-US: weeks start on Sunday</figcaption>
      </figure>
      <figure className="kl-example-figure">
        <ExampleCalendar locale="de" defaultValue="2026-11-24" />
        <figcaption>de: weeks start on Monday</figcaption>
      </figure>
    </div>
  ),
};

export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => (
    <div dir="rtl" lang="ar">
      <Calendar.Root defaultValue="2026-11-24">
        <Calendar.Header>
          <Calendar.PrevButton aria-label="الشهر السابق" />
          <Calendar.Heading />
          <Calendar.NextButton aria-label="الشهر التالي" />
        </Calendar.Header>
        <Calendar.Grid />
      </Calendar.Root>
    </div>
  ),
};

function FixtureExample() {
  const [value, setValue] = useState('2026-11-24');
  const [month, setMonth] = useState('2026-11');
  return (
    <div className="kl-example-stack">
      <button type="button">Before</button>
      <ExampleCalendar
        locale="en-GB"
        value={value}
        onValueChange={setValue}
        month={month}
        onMonthChange={setMonth}
        min="2025-11-10"
        max="2027-12-20"
        isDateUnavailable={(date) => date === '2026-11-26'}
      />
      <button type="button">After</button>
      <p className="kl-example-output">
        value: {JSON.stringify(value)} · month: {JSON.stringify(month)}
      </p>
    </div>
  );
}

export const KeyboardFixture: Story = {
  name: 'Keyboard test fixture',
  render: () => <FixtureExample />,
};
