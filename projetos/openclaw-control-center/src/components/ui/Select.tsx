import { twMerge } from 'tailwind-merge'
import * as SelectPrimitive from '@radix-ui/react-select'
import { type ReactNode } from 'react'
import { ChevronDown, Check } from 'lucide-react'

interface SelectProps {
  value: string
  onValueChange: (value: string) => void
  children: ReactNode
  className?: string
  disabled?: boolean
  placeholder?: string
}

export const Select = ({ value, onValueChange, children, className, disabled, placeholder }: SelectProps) => (
  <SelectPrimitive.Root value={value} onValueChange={onValueChange} disabled={disabled}>
    <SelectPrimitive.Trigger className={twMerge(
      'flex h-10 w-full items-center justify-between rounded-xl border bg-white dark:bg-slate-900 px-3 py-2',
      'text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500',
      'border-slate-300 dark:border-slate-600',
      'hover:border-slate-400 dark:hover:border-slate-500',
      'focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-transparent',
      'disabled:cursor-not-allowed disabled:opacity-50',
      'transition-colors',
      className
    )}>
      <SelectPrimitive.Value placeholder={placeholder} />
      <SelectPrimitive.Icon><ChevronDown className="h-4 w-4 text-slate-500" /></SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content className={twMerge(
        'relative z-50 max-h-96 min-w-[8rem] overflow-hidden rounded-xl border bg-white dark:bg-slate-900 p-1 shadow-xl',
        'border-slate-200 dark:border-slate-700',
        'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2'
      )}>
        <SelectPrimitive.Viewport className="p-1">
          {children}
        </SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  </SelectPrimitive.Root>
)

interface SelectItemProps {
  value: string
  children: ReactNode
  disabled?: boolean
  className?: string
}

export const SelectItem = ({ value, children, disabled, className }: SelectItemProps) => (
  <SelectPrimitive.Item
    value={value}
    disabled={disabled}
    className={twMerge(
      'relative flex w-full cursor-default select-none items-center rounded-lg py-1.5 pl-8 pr-2 text-sm outline-none',
      'focus:bg-slate-100 dark:focus:bg-slate-800 focus:text-slate-900 dark:focus:text-slate-100',
      'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      'data-[highlighted]:bg-slate-100 dark:data-[highlighted]:bg-slate-800',
      className
    )}
  >
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <SelectPrimitive.ItemIndicator>
        <Check className="h-4 w-4 text-primary-600" />
      </SelectPrimitive.ItemIndicator>
    </span>
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
)

Select.displayName = 'Select'
SelectItem.displayName = 'SelectItem'