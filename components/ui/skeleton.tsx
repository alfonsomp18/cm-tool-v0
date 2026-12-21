import { cn } from '@/lib/utils'

function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      className={cn('bg-accent animate-pulse rounded-md forced-colors:border forced-colors:border-[GrayText]', className)}
      {...props}
    />
  )
}

export { Skeleton }
