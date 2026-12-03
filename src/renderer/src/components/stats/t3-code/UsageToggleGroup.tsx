// Ported from pingdotgg/t3code@34846ca8d66b90e6da7323c447e24c2631e50cf9 (MIT, Copyright 2026 T3 Tools Inc.).
// See resources/licenses/t3-code/LICENSE and docs/source-provenance.md.
import type { ComponentProps } from 'react'
import * as Primitive from 'radix-ui/toggle-group'
import { cn } from '@/lib/class-names'
export function ToggleGroup({
  value,
  onValueChange,
  className,
  variant: _variant,
  ...props
}: Omit<Primitive.ToggleGroupSingleProps, 'type' | 'value' | 'onValueChange'> & {
  value: readonly string[]
  onValueChange: (value: string[]) => void
  variant?: 'segmented'
}) {
  return (
    <Primitive.Root
      {...props}
      type="single"
      value={value[0] ?? ''}
      onValueChange={(next) => {
        if (next) {
          onValueChange([next])
        }
      }}
      data-slot="toggle-group"
      className={cn('flex w-fit gap-0.5 rounded-lg bg-input/40 p-0.5', className)}
    />
  )
}
export function Toggle({ className, ...props }: ComponentProps<typeof Primitive.Item>) {
  return (
    <Primitive.Item
      {...props}
      data-slot="toggle"
      className={cn(
        'relative inline-flex h-6 min-w-0 shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-md border border-transparent px-2.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-background/55 hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-64 sm:text-sm data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-xs/10 dark:hover:bg-input/32 dark:data-[state=on]:bg-input/72',
        className
      )}
    />
  )
}
