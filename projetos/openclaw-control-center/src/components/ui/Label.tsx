import { twMerge } from 'tailwind-merge'
import * as LabelPrimitive from '@radix-ui/react-label'
import { forwardRef, type LabelHTMLAttributes } from 'react'

interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {}

export const Label = forwardRef<HTMLLabelElement, LabelProps>(
  ({ className, ...props }, ref) => (
    <LabelPrimitive.Root
      ref={ref}
      className={twMerge(
        'text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
        'text-slate-700 dark:text-slate-300',
        className
      )}
      {...props}
    />
  )
)
Label.displayName = LabelPrimitive.Root.displayName