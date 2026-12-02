import { twMerge } from 'tailwind-merge';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { type ReactNode } from 'react';

interface TabsProps {
  value?: string;
  defaultValue?: string;
  children: ReactNode;
  className?: string;
  onValueChange?: (value: string) => void;
}

export const Tabs = ({ value, defaultValue, children, className, onValueChange }: TabsProps) => (
  <TabsPrimitive.Root value={value} defaultValue={defaultValue} onValueChange={onValueChange} className={twMerge('w-full', className)}>
    {children}
  </TabsPrimitive.Root>
);

interface TabsListProps {
  children: ReactNode;
  className?: string;
}

export const TabsList = ({ children, className }: TabsListProps) => (
  <TabsPrimitive.List
    className={twMerge(
      'inline-flex h-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1 gap-1',
      className
    )}
    aria-orientation="horizontal"
  >
    {children}
  </TabsPrimitive.List>
);

interface TabsTriggerProps {
  value: string;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}

export const TabsTrigger = ({ value, children, className, disabled }: TabsTriggerProps) => (
  <TabsPrimitive.Trigger
    value={value}
    disabled={disabled}
    className={twMerge(
      'data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-glass dark:data-[state=active]:bg-slate-900 dark:data-[state=active]:text-slate-100 dark:data-[state=active]:shadow-glass-dark',
      'data-[state=inactive]:text-slate-500 dark:data-[state=inactive]:text-slate-400',
      'hover:data-[state=inactive]:text-slate-700 dark:hover:data-[state=inactive]:text-slate-200',
      'px-4 py-1.5 text-sm font-medium rounded-lg transition-all duration-200',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/50',
      'disabled:opacity-50 disabled:cursor-not-allowed',
      className
    )}
  >
    {children}
  </TabsPrimitive.Trigger>
);

interface TabsContentProps {
  value: string;
  children: ReactNode;
  className?: string;
}

export const TabsContent = ({ value, children, className }: TabsContentProps) => (
  <TabsPrimitive.Content
    value={value}
    className={twMerge('mt-4 animate-fade-in', className)}
  >
    {children}
  </TabsPrimitive.Content>
);

Tabs.displayName = 'Tabs';
TabsList.displayName = 'TabsList';
TabsTrigger.displayName = 'TabsTrigger';
TabsContent.displayName = 'TabsContent';