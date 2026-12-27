/** The site's entrance curve: quick start, soft landing. */
export const EASE_ENTRANCE = [0.21, 0.47, 0.32, 0.98] as const

/** The same curve for CSS transitions. */
export const EASE_ENTRANCE_CSS = `cubic-bezier(${EASE_ENTRANCE.join(", ")})`
