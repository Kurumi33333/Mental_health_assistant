import * as React from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';

import { cn } from '@/lib/utils';

const Switch = React.forwardRef<
  React.ComponentRef<typeof SwitchPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitive.Root
    className={cn(
      'peer inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-[var(--radius-pill)] border border-input/80 bg-background',
      'transition-[border-color,background-color,box-shadow] motion-duration-fast motion-ease-out',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/35',
      'disabled:cursor-not-allowed disabled:opacity-45',
      'data-[state=checked]:bg-primary',
      className,
    )}
    {...props}
    ref={ref}
  >
    <SwitchPrimitive.Thumb
      className={cn(
        'pointer-events-none block h-5 w-5 rounded-full bg-primary-foreground shadow-sm',
        'transition-transform motion-duration-fast motion-ease-out',
        'data-[state=checked]:translate-x-[18px] data-[state=unchecked]:translate-x-[2px]',
      )}
    />
  </SwitchPrimitive.Root>
));
Switch.displayName = 'Switch';

export { Switch };
