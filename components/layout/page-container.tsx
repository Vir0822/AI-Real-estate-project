import type { ComponentProps } from "react"

/** The centered column every inner page sits in, with room at the top for the floating navbar. */
export function PageContainer(props: Omit<ComponentProps<"div">, "className">) {
  return <div className="mx-auto max-w-7xl px-4 pt-28 pb-16 sm:px-6 lg:px-8" {...props} />
}
