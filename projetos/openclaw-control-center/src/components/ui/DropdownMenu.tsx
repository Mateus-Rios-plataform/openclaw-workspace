import { twMerge } from 'tailwind-merge';
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import { type ReactNode } from 'react';

interface DropdownMenuProps {
  children: ReactNode;
}

export const DropdownMenu = ({ children }: DropdownMenuProps) => <DropdownMenuPrimitive.Root>{children}</DropdownMenuPrimitive.Root>;

interface DropdownMenuTriggerProps {
  children: ReactNode;
  asChild?: boolean;
  className?: string;
}

export const DropdownMenuTrigger = ({ children, asChild, className }: DropdownMenuTriggerProps) => (
  <DropdownMenuPrimitive.Trigger asChild={asChild} className={className}>{children}</DropdownMenuPrimitive.Trigger>
);

interface DropdownMenuPortalProps {
  children: ReactNode;
}

export const DropdownMenuPortal = ({ children }: DropdownMenuPortalProps) => <DropdownMenuPrimitive.Portal>{children}</DropdownMenuPrimitive.Portal>;

interface DropdownMenuContentProps {
  children: ReactNode;
  className?: string;
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
}

export const DropdownMenuContent = ({ children, className, align = 'end', sideOffset = 4 }: DropdownMenuContentProps) => (
  <DropdownMenuPortal>
    <DropdownMenuPrimitive.Content
      align={align}
      sideOffset={sideOffset}
      className={twMerge(
        'z-50 min-w-[8rem] origin-top-right rounded-xl bg-white dark:bg-slate-900 p-1 shadow-xl border border-slate-200 dark:border-slate-700',
        'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
        className
      )}
    >
      {children}
    </DropdownMenuPrimitive.Content>
  </DropdownMenuPortal>
);

interface DropdownMenuGroupProps {
  children: ReactNode;
  className?: string;
}

export const DropdownMenuGroup = ({ children, className }: DropdownMenuGroupProps) => (
  <DropdownMenuPrimitive.Group className={twMerge('', className)}>{children}</DropdownMenuPrimitive.Group>
);

interface DropdownMenuLabelProps {
  children: ReactNode;
  className?: string;
  inset?: boolean;
}

export const DropdownMenuLabel = ({ children, className, inset }: DropdownMenuLabelProps) => (
  <DropdownMenuPrimitive.Label className={twMerge('px-2 py-1.5 text-sm font-semibold text-slate-500 dark:text-slate-400', inset && 'pl-8', className)}>{children}</DropdownMenuPrimitive.Label>
);

interface DropdownMenuSeparatorProps {
  className?: string;
}

export const DropdownMenuSeparator = ({ className }: DropdownMenuSeparatorProps) => (
  <DropdownMenuPrimitive.Separator className={twMerge('h-px bg-slate-200 dark:bg-slate-700 m-1', className)} />
);

interface DropdownMenuItemProps {
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  onSelect?: () => void;
  inset?: boolean;
  shortcut?: string;
}

export const DropdownMenuItem = ({ children, className, disabled, onSelect, inset, shortcut }: DropdownMenuItemProps) => (
  <DropdownMenuPrimitive.Item
    disabled={disabled}
    onSelect={onSelect}
    className={twMerge(
      'relative flex cursor-default select-none items-center rounded-lg px-2 py-1.5 text-sm outline-none transition-colors',
      'focus:bg-slate-100 dark:focus:bg-slate-800 focus:text-slate-900 dark:focus:text-slate-100',
      'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      inset && 'pl-8',
      className
    )}
  >
    <span className="flex items-center gap-2">{children}</span>
    {shortcut && <span className="ml-auto text-xs text-slate-500 dark:text-slate-400">{shortcut}</span>}
  </DropdownMenuPrimitive.Item>
);

interface DropdownMenuCheckboxItemProps {
  children: ReactNode;
  className?: string;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
}

export const DropdownMenuCheckboxItem = ({ children, className, checked, onCheckedChange, disabled }: DropdownMenuCheckboxItemProps) => (
  <DropdownMenuPrimitive.CheckboxItem
    checked={checked}
    onCheckedChange={onCheckedChange}
    disabled={disabled}
    className={twMerge(
      'relative flex cursor-default select-none items-center rounded-lg py-1.5 pl-8 pr-2 text-sm outline-none transition-colors',
      'focus:bg-slate-100 dark:focus:bg-slate-800 focus:text-slate-900 dark:focus:text-slate-100',
      'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      className
    )}
  >
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <DropdownMenuPrimitive.ItemIndicator>
        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
      </DropdownMenuPrimitive.ItemIndicator>
    </span>
    {children}
  </DropdownMenuPrimitive.CheckboxItem>
);

interface DropdownMenuRadioGroupProps {
  children: ReactNode;
  value?: string;
  onValueChange?: (value: string) => void;
}

export const DropdownMenuRadioGroup = ({ children, value, onValueChange }: DropdownMenuRadioGroupProps) => (
  <DropdownMenuPrimitive.RadioGroup value={value} onValueChange={onValueChange}>{children}</DropdownMenuPrimitive.RadioGroup>
);

interface DropdownMenuRadioItemProps {
  children: ReactNode;
  value: string;
  className?: string;
  disabled?: boolean;
}

export const DropdownMenuRadioItem = ({ children, value, className, disabled }: DropdownMenuRadioItemProps) => (
  <DropdownMenuPrimitive.RadioItem
    value={value}
    disabled={disabled}
    className={twMerge(
      'relative flex cursor-default select-none items-center rounded-lg py-1.5 pl-8 pr-2 text-sm outline-none transition-colors',
      'focus:bg-slate-100 dark:focus:bg-slate-800 focus:text-slate-900 dark:focus:text-slate-100',
      'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      className
    )}
  >
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <DropdownMenuPrimitive.ItemIndicator>
        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" /></svg>
      </DropdownMenuPrimitive.ItemIndicator>
    </span>
    {children}
  </DropdownMenuPrimitive.RadioItem>
);

DropdownMenu.displayName = 'DropdownMenu';
DropdownMenuTrigger.displayName = 'DropdownMenuTrigger';
DropdownMenuPortal.displayName = 'DropdownMenuPortal';
DropdownMenuContent.displayName = 'DropdownMenuContent';
DropdownMenuGroup.displayName = 'DropdownMenuGroup';
DropdownMenuLabel.displayName = 'DropdownMenuLabel';
DropdownMenuSeparator.displayName = 'DropdownMenuSeparator';
DropdownMenuItem.displayName = 'DropdownMenuItem';
DropdownMenuCheckboxItem.displayName = 'DropdownMenuCheckboxItem';
DropdownMenuRadioGroup.displayName = 'DropdownMenuRadioGroup';
DropdownMenuRadioItem.displayName = 'DropdownMenuRadioItem';