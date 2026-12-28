/** A label on the left and its value on the right, as in the metric lists of the comparer and the chat. */
export function DataRow({
  label,
  value,
  valueClassName = "text-foreground",
}: {
  label: string
  value: string
  /** Color of the value, e.g. gold for the score or the risk level's color. */
  valueClassName?: string
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className={`font-medium ${valueClassName}`}>{value}</span>
    </div>
  )
}
