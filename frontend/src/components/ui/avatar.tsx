import * as React from 'react';
import { cn } from '../../lib/utils';

export const Avatar = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'relative flex h-9 w-9 shrink-0 overflow-hidden rounded-full border border-[var(--border-hairline)] bg-[var(--bg-sand)]',
      className
    )}
    {...props}
  />
));
Avatar.displayName = 'Avatar';

export const AvatarFallback = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'flex h-full w-full items-center justify-center rounded-full bg-[#45CE7E] text-xs font-bold text-[#0C1834] dark:bg-orchid/25 dark:text-orchid',
      className
    )}
    {...props}
  />
));
AvatarFallback.displayName = 'AvatarFallback';
