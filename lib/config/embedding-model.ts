/**
 * Voyage AI model for the catalog's embeddings and for each search: vectors from different models can't be compared.
 * After changing it, run `pnpm embeddings:generate` again: the saved vectors come from the previous one.
 */
export const EMBEDDING_MODEL = "voyage-3.5-lite"
