import { twMerge } from 'tailwind-merge';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { type ReactNode } from 'react';

interface TooltipProps {
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  delayDuration?: number;
}

export const Tooltip = ({ children, open, onOpenChange, delayDuration = 200 }: TooltipProps) => (
  <TooltipPrimitive.Provider delayDuration={delayDuration}>
    <TooltipPrimitive.Root open={open} onOpenChange={onOpenChange}>{children}</TooltipPrimitive.Root>
  </TooltipPrimitive.Provider>
);

interface TooltipTriggerProps {
  children: ReactNode;
  asChild?: boolean;
}

export const TooltipTrigger = ({ children, asChild }: TooltipTriggerProps) => (
  <TooltipPrimitive.Trigger asChild={asChild}>{children}</TooltipPrimitive.Trigger>
);

interface TooltipContentProps {
  children: ReactNode;
  className?: string;
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
}

export const TooltipContent = ({ children, className, side = 'top', align = 'center', sideOffset = 4 }: TooltipContentProps) => (
  <TooltipPrimitive.Content
    side={side}
    align={align}
    sideOffset={sideOffset}
    className={twMerge(
      'z-50 overflow-hidden rounded-lg bg-slate-900 dark:bg-slate-100 px-3 py-1.5 text-xs text-white dark:text-slate-900 shadow-xl',
      'data-[state=delayed-open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
      className
    )}
  >
    {children}
    <TooltipPrimitive.Arrow className="fill-slate-900 dark:fill-slate-100" />
  </TooltipPrimitive.Content>
);

Tooltip.displayName = 'Tooltip';
TooltipTrigger.displayName = 'TooltipTrigger';
TooltipContent.displayName = 'TooltipContent';