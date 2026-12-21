'use client';
import { useEffect, useMemo, useState } from 'react';
import { DayPicker, type DayPickerProps } from 'react-day-picker';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';

import { cn } from '../../utils';
import { buttonVariants } from './button';

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

function MonthYearPicker({
  currentMonth,
  onSelect,
  startYear,
  endYear,
}: {
  currentMonth: Date;
  onSelect: (date: Date) => void;
  startYear: number;
  endYear: number;
}) {
  const [selectedYear, setSelectedYear] = useState(currentMonth.getFullYear());
  const [view, setView] = useState<'months' | 'years'>('months');

  const years = useMemo(() => {
    const arr: number[] = [];
    for (let y = endYear; y >= startYear; y--) arr.push(y);
    return arr;
  }, [startYear, endYear]);

  if (view === 'years') {
    return (
      <div className="p-2">
        <div className="grid grid-cols-4 gap-1 max-h-[200px] overflow-y-auto">
          {years.map((y) => (
            <button
              key={y}
              type="button"
              className={cn(
                'h-8 rounded-md text-xs font-medium transition-colors hover:bg-accent/40',
                y === selectedYear &&
                  'bg-primary text-primary-foreground hover:bg-primary/90',
              )}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedYear(y);
                setView('months');
              }}
            >
              {y}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-2">
      <button
        type="button"
        className="flex items-center justify-center gap-1 w-full mb-2 text-sm font-semibold text-foreground hover:text-accent-foreground hover:bg-accent/40 rounded-md h-8 transition-colors"
        onClick={(e) => {
          e.stopPropagation();
          setView('years');
        }}
      >
        {selectedYear}
        <ChevronDown className="size-3.5" />
      </button>
      <div className="grid grid-cols-3 gap-1">
        {MONTH_NAMES.map((name, idx) => {
          const isActive =
            idx === currentMonth.getMonth() &&
            selectedYear === currentMonth.getFullYear();
          return (
            <button
              key={name}
              type="button"
              className={cn(
                'h-8 rounded-md text-xs font-medium transition-colors hover:bg-accent/40',
                isActive &&
                  'bg-primary text-primary-foreground hover:bg-primary/90',
              )}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(new Date(selectedYear, idx, 1));
              }}
            >
              {name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  month: controlledMonth,
  onMonthChange,
  startMonth,
  endMonth,
  ...dayPickerProps
}: DayPickerProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [displayMonth, setDisplayMonth] = useState<Date>(
    () => controlledMonth ?? new Date(),
  );

  useEffect(() => {
    if (controlledMonth) setDisplayMonth(controlledMonth);
  }, [controlledMonth?.getTime()]);

  const activeMonth = controlledMonth ?? displayMonth;

  const startYear = startMonth?.getFullYear() ?? new Date().getFullYear() - 50;
  const endYear = endMonth?.getFullYear() ?? new Date().getFullYear() + 50;

  const handleMonthChange = (month: Date) => {
    setDisplayMonth(month);
    onMonthChange?.(month);
  };

  const handlePickerSelect = (date: Date) => {
    setDisplayMonth(date);
    onMonthChange?.(date);
    setPickerOpen(false);
  };

  return (
    <div className="relative">
      {pickerOpen ? (
        <div className={cn('p-3', className)}>
          <div className="flex items-center justify-between mb-1">
            <button
              type="button"
              className={cn(
                buttonVariants({ variant: 'outline' }),
                'size-7 bg-transparent p-0 opacity-50 hover:opacity-100',
              )}
              onClick={(e) => {
                e.stopPropagation();
                setPickerOpen(false);
              }}
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="text-sm font-medium">Jump to...</span>
            <div className="size-7" />
          </div>
          <MonthYearPicker
            currentMonth={activeMonth}
            startYear={startYear}
            endYear={endYear}
            onSelect={handlePickerSelect}
          />
        </div>
      ) : (
        <DayPicker
          showOutsideDays={showOutsideDays}
          month={activeMonth}
          onMonthChange={handleMonthChange}
          startMonth={startMonth}
          endMonth={endMonth}
          className={cn(
            'p-3 relative [--rdp-nav_button-width:23px] [--rdp-nav_button-height:23px]',
            className,
          )}
          classNames={{
            months: 'flex flex-col sm:flex-row gap-2',
            month: 'flex flex-col gap-4',
            month_caption: 'flex justify-center pt-1 items-center w-full h-7',
            caption_label: 'text-sm font-medium relative z-20',
            nav: 'flex items-center justify-between absolute top-3 left-3 right-3 z-10',
            button_previous: cn(
              buttonVariants({ variant: 'ghost' }),
              'size-[23px] min-w-[23px] min-h-[23px] border-0 bg-transparent p-0 shadow-none opacity-50 hover:opacity-100',
            ),
            button_next: cn(
              buttonVariants({ variant: 'ghost' }),
              'size-[23px] min-w-[23px] min-h-[23px] border-0 bg-transparent p-0 shadow-none opacity-50 hover:opacity-100',
            ),
            month_grid: 'w-full border-collapse space-x-1',
            weekdays: 'flex',
            weekday:
              'text-muted-foreground rounded-md w-8 font-normal text-[0.8rem]',
            week: 'flex w-full mt-2',
            day: cn(
              'relative p-0 text-center text-sm focus-within:relative focus-within:z-20',
              '[&[data-today]]:rounded-md [&[data-today]]:bg-accent [&[data-today]]:text-accent-foreground',
              '[&[data-selected]:not([data-today])]:rounded-md [&[data-selected]:not([data-today])]:bg-muted [&[data-selected]:not([data-today])]:text-foreground',
              '[&:has([aria-selected].day-range-end)]:rounded-r-md [&:has([aria-selected].day-outside)]:bg-accent/50',
              dayPickerProps.mode === 'range'
                ? '[&:has(>.day-range-end)]:rounded-r-md [&:has(>.day-range-start)]:rounded-l-md first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md'
                : '[&:has([aria-selected])]:rounded-md',
            ),
            day_button: cn(
              buttonVariants({ variant: 'ghost' }),
              'size-8 p-0 font-normal aria-selected:opacity-100',
            ),
            range_start:
              'day-range-start aria-selected:bg-primary aria-selected:text-primary-foreground',
            range_end:
              'day-range-end aria-selected:bg-primary aria-selected:text-primary-foreground',
            selected:
              'bg-muted text-foreground hover:bg-muted hover:text-foreground focus:bg-muted focus:text-foreground data-[today]:bg-accent data-[today]:text-accent-foreground data-[today]:hover:bg-accent/90 data-[today]:focus:bg-accent',
            today:
              'bg-accent text-accent-foreground font-semibold hover:bg-accent/90 focus:bg-accent',
            outside:
              'day-outside text-muted-foreground opacity-50 aria-selected:bg-accent/50 aria-selected:text-muted-foreground aria-selected:opacity-30',
            disabled: 'text-muted-foreground opacity-50',
            range_middle:
              'aria-selected:bg-accent aria-selected:text-accent-foreground',
            hidden: 'invisible',
            ...classNames,
          }}
          components={{
            CaptionLabel: ({ children, className: labelClassName }) => (
              <button
                type="button"
                className={cn(
                  labelClassName,
                  'inline-flex items-center gap-1 hover:bg-accent/40 rounded-md px-2 py-0.5 transition-colors cursor-pointer',
                )}
                onClick={(e) => {
                  e.stopPropagation();
                  setPickerOpen(true);
                }}
              >
                {children}
                <ChevronDown className="size-3.5 text-muted-foreground" />
              </button>
            ),
            Chevron: ({ orientation, ...chevronProps }) => {
              const Icon = orientation === 'left' ? ChevronLeft : ChevronRight;
              return <Icon className="size-3.5" {...chevronProps} />;
            },
          }}
          {...dayPickerProps}
        />
      )}
    </div>
  );
}

export { Calendar };
