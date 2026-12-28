/** Dashed box shown in place of a list that has nothing to show. */
export function EmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="mt-10 flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border py-16 text-center">
      <p className="font-medium text-foreground">{title}</p>
      <p className="text-sm text-muted-foreground">{hint}</p>
    </div>
  )
}
