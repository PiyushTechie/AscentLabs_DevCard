import { Card } from './ui/card'

export function DevCardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading GitHub profile"
      className="space-y-6"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="h-24 w-24 shrink-0 rounded-2xl bg-zinc-200/80 dark:bg-zinc-800/80 animate-shimmer" />
            <div className="flex-1 space-y-3">
              <div className="h-6 w-48 rounded-lg bg-zinc-200/80 dark:bg-zinc-800/80 animate-shimmer" />
              <div className="h-4 w-32 rounded-md bg-zinc-200/60 dark:bg-zinc-800/60 animate-shimmer" />
              <div className="h-12 w-full rounded-lg bg-zinc-200/60 dark:bg-zinc-800/60 animate-shimmer" />
            </div>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-16 rounded-xl border border-zinc-200/60 bg-zinc-100/80 dark:border-white/[0.05] dark:bg-zinc-800/50 animate-shimmer"
              />
            ))}
          </div>
        </Card>

        <Card className="p-6 lg:col-span-5">
          <div className="h-5 w-40 rounded-md bg-zinc-200/80 dark:bg-zinc-800/80 animate-shimmer" />
          <div className="mt-5 flex items-center gap-6">
            <div className="h-28 w-28 shrink-0 rounded-full bg-zinc-200/70 dark:bg-zinc-800/70 animate-shimmer" />
            <div className="flex-1 space-y-2.5">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-4 w-full rounded bg-zinc-200/60 dark:bg-zinc-800/60 animate-shimmer"
                />
              ))}
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <div className="h-5 w-52 rounded-md bg-zinc-200/80 dark:bg-zinc-800/80 animate-shimmer" />
        <div className="mt-5 h-28 w-full rounded-xl bg-zinc-200/60 dark:bg-zinc-800/60 animate-shimmer" />
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-14 rounded-lg bg-zinc-200/50 dark:bg-zinc-800/50 animate-shimmer"
            />
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Card key={i} className="h-36 p-5">
            <div className="h-5 w-2/3 rounded bg-zinc-200/80 dark:bg-zinc-800/80 animate-shimmer" />
            <div className="mt-3 h-10 w-full rounded bg-zinc-200/50 dark:bg-zinc-800/50 animate-shimmer" />
            <div className="mt-4 h-4 w-1/2 rounded bg-zinc-200/60 dark:bg-zinc-800/60 animate-shimmer" />
          </Card>
        ))}
      </div>
    </div>
  )
}
