import { Skeleton } from '@/components/common';

/**
 * Loading state of the studio: the real layout in quiet placeholders, so
 * nothing jumps when the design arrives. Announced once as "Opening design".
 */
export function EditorSkeleton() {
  return (
    <div className="flex h-dvh flex-col bg-app" role="status" aria-label="Opening design">
      <div className="flex h-topbar shrink-0 items-center gap-3 border-b border-line bg-surface px-3">
        <Skeleton className="size-8 rounded-md" />
        <Skeleton className="h-4 w-40" />
        <span className="flex-1" />
        <Skeleton className="hidden h-8 w-48 md:block" />
        <Skeleton className="h-8 w-32" />
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="hidden w-rail shrink-0 flex-col items-center gap-2 border-r border-line bg-surface py-3 md:flex">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="size-9 rounded-md" />
          ))}
        </div>
        <div className="hidden w-panel shrink-0 space-y-3 border-r border-line bg-surface p-4 xl:block">
          <Skeleton className="h-8 w-full" />
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 9 }, (_, i) => (
              <Skeleton key={i} className="aspect-square w-full" />
            ))}
          </div>
        </div>
        <div className="bg-dotgrid grid min-w-0 flex-1 place-items-center">
          <Skeleton className="aspect-[4/5] h-[70%] max-h-[44rem] rounded-lg" />
        </div>
        <div className="hidden w-inspector shrink-0 space-y-4 border-l border-line bg-surface p-4 xl:block">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    </div>
  );
}
