import { twMerge } from 'tailwind-merge';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { type ReactNode } from 'react';

interface DialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}

export const Dialog = ({ open, onOpenChange, children }: DialogProps) => (
  <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>{children}</DialogPrimitive.Root>
);

interface DialogTriggerProps {
  children: ReactNode;
  asChild?: boolean;
}

export const DialogTrigger = ({ children, asChild }: DialogTriggerProps) => (
  <DialogPrimitive.Trigger asChild={asChild}>{children}</DialogPrimitive.Trigger>
);

interface DialogPortalProps {
  children: ReactNode;
}

export const DialogPortal = ({ children }: DialogPortalProps) => (
  <DialogPrimitive.Portal>{children}</DialogPrimitive.Portal>
);

interface DialogOverlayProps {
  className?: string;
}

export const DialogOverlay = ({ className }: DialogOverlayProps) => (
  <DialogPrimitive.Overlay
    className={twMerge(
      'fixed inset-0 z-50 bg-black/50 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
      className
    )}
  />
);

interface DialogContentProps {
  children: ReactNode;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
}

const sizes = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  full: 'max-w-4xl',
};

export const DialogContent = ({ children, className, size = 'md' }: DialogContentProps) => (
  <DialogPortal>
    <DialogOverlay />
    <DialogPrimitive.Content
      className={twMerge(
        'fixed left-[50%] top-[50%] z-50 grid w-full translate-x-[-50%] translate-y-[-50%] gap-4 border bg-white dark:bg-slate-900 p-6 shadow-xl rounded-2xl',
        'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%]',
        sizes[size],
        className
      )}
    >
      {children}
    </DialogPrimitive.Content>
  </DialogPortal>
);

interface DialogHeaderProps {
  children: ReactNode;
  className?: string;
}

export const DialogHeader = ({ children, className }: DialogHeaderProps) => (
  <div className={twMerge('flex flex-col space-y-1.5 text-center sm:text-left', className)}>{children}</div>
);
DialogHeader.displayName = 'DialogHeader';

interface DialogFooterProps {
  children: ReactNode;
  className?: string;
}

export const DialogFooter = ({ children, className }: DialogFooterProps) => (
  <div className={twMerge('flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2', className)}>{children}</div>
);
DialogFooter.displayName = 'DialogFooter';

interface DialogTitleProps {
  children: ReactNode;
  className?: string;
}

export const DialogTitle = ({ children, className }: DialogTitleProps) => (
  <DialogPrimitive.Title className={twMerge('text-lg font-semibold text-slate-900 dark:text-slate-100', className)}>{children}</DialogPrimitive.Title>
);
DialogTitle.displayName = 'DialogTitle';

interface DialogDescriptionProps {
  children: ReactNode;
  className?: string;
}

export const DialogDescription = ({ children, className }: DialogDescriptionProps) => (
  <DialogPrimitive.Description className={twMerge('text-sm text-slate-500 dark:text-slate-400', className)}>{children}</DialogPrimitive.Description>
);
DialogDescription.displayName = 'DialogDescription';

interface DialogCloseProps {
  children?: ReactNode;
  className?: string;
}

export const DialogClose = ({ children, className }: DialogCloseProps) => (
  <DialogPrimitive.Close className={twMerge('absolute right-4 top-4 rounded-lg opacity-70 ring-offset-white transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-slate-100 dark:data-[state=open]:bg-slate-800', className)}>
    {children || (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
    )}
  </DialogPrimitive.Close>
);
DialogClose.displayName = 'DialogClose';

Dialog.displayName = 'Dialog';
DialogTrigger.displayName = 'DialogTrigger';
DialogPortal.displayName = 'DialogPortal';
DialogOverlay.displayName = 'DialogOverlay';
DialogContent.displayName = 'DialogContent';