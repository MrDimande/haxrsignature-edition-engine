/**
 * Validação de Segurança de Caminhos de Armazenamento de Memórias
 *
 * Garante que caminhos para objectos seguem o formato canónico:
 * `${slug}/${photoId}/original.${ext}`
 *
 * Rejeita qualquer tentativa de path traversal (../, \, /, segmentos vazios).
 */

const CANONICAL_PATH_REGEX = /^[a-zA-Z0-9_-]+\/[0-9a-fA-F-]{36}\/original\.[a-zA-Z0-9]+$/;

export const IMMUTABLE_MEMORY_SLUG = "neidyejosewedding";
export const MEMORY_SHA256_REGEX = /^[a-f0-9]{64}$/;

export const IMMUTABLE_PATH_REGEX =
  /^neidyejosewedding\/immutable\/([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})\/([a-f0-9]{64})\/original\.[a-z0-9]+$/;

export function isImmutableMemoryPath(storagePath: string): boolean {
  return IMMUTABLE_PATH_REGEX.test(storagePath);
}

export function getImmutableMemorySha256(
  storagePath: string,
  photoId: string,
  slug: string
): string | null {
  if (slug !== IMMUTABLE_MEMORY_SLUG) return null;
  const match = IMMUTABLE_PATH_REGEX.exec(storagePath);
  return match?.[1] === photoId ? match[2] : null;
}

export class InvalidStoragePathError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidStoragePathError";
  }
}

export function assertCanonicalStoragePath(storagePath: string): void {
  if (typeof storagePath !== "string" || !storagePath.trim()) {
    throw new InvalidStoragePathError("Caminho de armazenamento vazio ou inválido.");
  }

  const trimmed = storagePath.trim();

  if (trimmed.includes("..") || trimmed.includes("\\") || trimmed.startsWith("/") || trimmed.endsWith("/")) {
    throw new InvalidStoragePathError("Caminho de armazenamento com tentativa de traversal detectada.");
  }

  if (!CANONICAL_PATH_REGEX.test(trimmed) && !IMMUTABLE_PATH_REGEX.test(storagePath)) {
    throw new InvalidStoragePathError(
      `Caminho de armazenamento não obedece à estrutura canónica: '${trimmed}'`
    );
  }
}
