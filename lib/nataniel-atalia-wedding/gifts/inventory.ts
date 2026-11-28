import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { getNeonPool } from "@lib/db/neon-client";
import { getEditionDatabaseProvider } from "@lib/db";
import { INVITATIONS } from "@data/invitations";
import {
  NATANIEL_ATALIA_GIFT_CATALOG,
  type NatanielAtaliaGiftCatalogItem,
  type NatanielAtaliaPublicGiftItem,
} from "@data/gifts/nataniel-atalia";
import {
  NATANIEL_ATALIA_ADMIN_ENV_VAR,
  NATANIEL_ATALIA_REGISTRY_KEY,
  NATANIEL_ATALIA_SLUG,
} from "@lib/nataniel-atalia-wedding/event-details";

export { NATANIEL_ATALIA_REGISTRY_KEY };

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type NatanielAtaliaReservation = {
  id: string;
  itemId: string;
  itemName: string;
  quantity: number;
  guestName: string;
  guestPhone?: string;
  message?: string;
  slug: string;
  registryKey: string;
  createdAt: string;
};

export type NatanielAtaliaDbTestOptions = {
  /** Overrides Neon pool strictly for isolated test harnesses (forbidden in Vercel prod/preview). */
  poolOverride?: Pool;
  /** Overrides registry_key strictly for isolated non-production integration tests. */
  registryKeyOverride?: string;
  /** Overrides event UUID strictly for isolated non-production tests. */
  eventIdOverride?: string;
};

export type ReserveNatanielAtaliaGiftInput = {
  itemId: string;
  guestName: string;
  guestPhone?: string;
  quantity: number;
  message?: string;
  slug: string;
  eventId?: string;
  allowDraftTestOverride?: boolean;
  dbOptions?: NatanielAtaliaDbTestOptions;
};

export type ReserveNatanielAtaliaGiftResult =
  | {
      success: true;
      message: string;
      alreadyReserved: boolean;
      items: NatanielAtaliaPublicGiftItem[];
      reservation: NatanielAtaliaReservation;
    }
  | {
      success: false;
      code:
        | "GIFT_REGISTRY_CLOSED"
        | "GIFT_NOT_FOUND"
        | "GIFT_INVALID_QUANTITY"
        | "GIFT_SOLD_OUT"
        | "GIFT_INSUFFICIENT_QUANTITY"
        | "GIFT_INVALID_PAYLOAD"
        | "INVALID_EVENT_UUID"
        | "INVALID_SLUG"
        | "CROSS_EVENT_OPERATION";
      error: string;
      available?: number;
      items: NatanielAtaliaPublicGiftItem[];
    };

const DEFAULT_LOCAL_TEST_STORE_PATH = path.join(
  process.cwd(),
  ".data",
  "nataniel-atalia-gift-reservations.json"
);

let fileStoreLock: Promise<void> = Promise.resolve();

function withFileStoreLock<T>(fn: () => Promise<T>): Promise<T> {
  const previous = fileStoreLock;
  let release!: () => void;
  fileStoreLock = new Promise<void>((resolve) => {
    release = resolve;
  });

  return previous.then(async () => {
    try {
      return await fn();
    } finally {
      release();
    }
  });
}

function getGiftStorePath(): string {
  return (
    process.env.NATANIEL_ATALIA_GIFTS_STORE_PATH ||
    DEFAULT_LOCAL_TEST_STORE_PATH
  );
}

export function isValidUuid(value: string | undefined | null): boolean {
  if (!value || typeof value !== "string") return false;
  return UUID_PATTERN.test(value.trim());
}

export const NATANIEL_ATALIA_GIFT_RESERVATIONS_ENV_VAR =
  "NATANIEL_ATALIA_GIFT_RESERVATIONS_ENABLED" as const;

export function isNatanielAtaliaDraftLocked(): boolean {
  const invitation = INVITATIONS[NATANIEL_ATALIA_SLUG];
  return !invitation || invitation.status !== "active";
}

/**
 * Runtime reservation gate exclusivo para Atália & Nataniel (fail-closed por omissão).
 * Mantém a lista e canais de contribuição visíveis mesmo quando as reservas estão fechadas,
 * e garante bloqueio imediato no rollback independentemente de `public.events.is_active`.
 */
export function isNatanielAtaliaGiftReservationsOpen(
  env: Readonly<Record<string, string | undefined>> = process.env
): boolean {
  if (isNatanielAtaliaDraftLocked()) return false;
  return (
    env[NATANIEL_ATALIA_GIFT_RESERVATIONS_ENV_VAR]?.trim().toLowerCase() ===
    "true"
  );
}

/**
 * Defeito A corrigido: segue integralmente a prioridade fail-closed da matriz
 * cerimonial oficial. NATANIEL_ATALIA_GIFTS_STORE_PATH ou flags locais NUNCA
 * podem sobrepor-se à detecção de produção ou Vercel Preview.
 */
export function isNatanielAtaliaProductionRuntime(): boolean {
  return (
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL_ENV === "production" ||
    process.env.VERCEL_ENV === "preview" ||
    process.env.VERCEL === "1"
  );
}

/**
 * Armazenamento local em ficheiro é estritamente proibido em Production / Preview.
 */
export function isNatanielAtaliaGiftFileStoreAllowed(): boolean {
  if (isNatanielAtaliaProductionRuntime()) {
    return false;
  }
  if (process.env.NATANIEL_ATALIA_GIFTS_STORE_PATH) {
    return true;
  }
  if (process.env.GIFT_REGISTRY_FORCE_FILE === "1") {
    return true;
  }
  const provider = getEditionDatabaseProvider();
  if (!provider.isConfigured()) {
    return process.env.NODE_ENV === "test";
  }
  return false;
}

function hasOtherEventUuidConflict(
  normalizedConfigured: string,
  env: Readonly<Record<string, string | undefined>>
): boolean {
  for (const [envKey, rawValue] of Object.entries(env)) {
    if (
      envKey !== NATANIEL_ATALIA_ADMIN_ENV_VAR &&
      /^EDITION_EVENT_[A-Z0-9_]+_ID$/.test(envKey)
    ) {
      const otherVal = rawValue?.trim().toLowerCase();
      if (otherVal && otherVal === normalizedConfigured) {
        return true;
      }
    }
  }
  return false;
}

export function resolveNatanielAtaliaEventId(
  requestedEventId?: string,
  env: Readonly<Record<string, string | undefined>> = process.env,
  eventIdOverride?: string
):
  | { ok: true; eventId: string | null }
  | { ok: false; code: "INVALID_EVENT_UUID" | "CROSS_EVENT_OPERATION"; error: string } {
  const configuredRaw = (eventIdOverride ?? env[NATANIEL_ATALIA_ADMIN_ENV_VAR])?.trim();

  if (configuredRaw) {
    if (!isValidUuid(configuredRaw)) {
      return {
        ok: false,
        code: "INVALID_EVENT_UUID",
        error: `${NATANIEL_ATALIA_ADMIN_ENV_VAR} não contém um UUID válido.`,
      };
    }

    const normalizedConfigured = configuredRaw.toLowerCase();
    if (hasOtherEventUuidConflict(normalizedConfigured, env)) {
      return {
        ok: false,
        code: "CROSS_EVENT_OPERATION",
        error: "Conflito de isolamento: o UUID pertence a outro evento Edition.",
      };
    }

    if (requestedEventId !== undefined) {
      const reqTrimmed = requestedEventId.trim();
      if (!isValidUuid(reqTrimmed)) {
        return {
          ok: false,
          code: "INVALID_EVENT_UUID",
          error: "O UUID do evento informado é inválido.",
        };
      }
      if (reqTrimmed.toLowerCase() !== normalizedConfigured) {
        return {
          ok: false,
          code: "CROSS_EVENT_OPERATION",
          error: "Operação rejeitada: identificador não corresponde ao evento Atália & Nataniel.",
        };
      }
    }

    return { ok: true, eventId: normalizedConfigured };
  }

  if (requestedEventId !== undefined) {
    const reqTrimmed = requestedEventId.trim();
    if (!isValidUuid(reqTrimmed)) {
      return {
        ok: false,
        code: "INVALID_EVENT_UUID",
        error: "O UUID do evento informado é inválido.",
      };
    }
    const normalizedReq = reqTrimmed.toLowerCase();
    if (hasOtherEventUuidConflict(normalizedReq, env)) {
      return {
        ok: false,
        code: "CROSS_EVENT_OPERATION",
        error: "Operação rejeitada: UUID pertence a outro evento Edition.",
      };
    }
    return { ok: true, eventId: normalizedReq };
  }

  return { ok: true, eventId: null };
}

function getEffectiveRegistryKey(
  dbOptions?: NatanielAtaliaDbTestOptions
): string {
  if (!isNatanielAtaliaProductionRuntime() && dbOptions?.registryKeyOverride) {
    return dbOptions.registryKeyOverride;
  }
  return NATANIEL_ATALIA_REGISTRY_KEY;
}

function getEffectivePool(dbOptions?: NatanielAtaliaDbTestOptions): Pool {
  if (!isNatanielAtaliaProductionRuntime() && dbOptions?.poolOverride) {
    return dbOptions.poolOverride;
  }
  return getNeonPool();
}

export function mergeNatanielAtaliaCatalogWithReservations(
  reservations: NatanielAtaliaReservation[],
  registryKey: string = NATANIEL_ATALIA_REGISTRY_KEY
): NatanielAtaliaPublicGiftItem[] {
  const validIds = new Set(NATANIEL_ATALIA_GIFT_CATALOG.map((g) => g.id));
  const reservedMap = new Map<string, number>();

  for (const res of reservations) {
    if (res.registryKey !== registryKey) continue;
    const baseItemId = res.itemId.split("#")[0];
    if (!validIds.has(baseItemId)) continue;
    const current = reservedMap.get(baseItemId) || 0;
    reservedMap.set(baseItemId, current + (res.quantity || 1));
  }

  return NATANIEL_ATALIA_GIFT_CATALOG.map((item) => {
    const selected = Math.min(
      item.totalQuantity,
      Math.max(0, reservedMap.get(item.id) || 0)
    );
    const available = Math.max(0, item.totalQuantity - selected);
    const status: "available" | "partial" | "sold_out" =
      available === 0
        ? "sold_out"
        : selected > 0
          ? "partial"
          : "available";

    return {
      ...item,
      selectedQuantity: selected,
      availableQuantity: available,
      status,
    };
  });
}

export async function getNatanielAtaliaReservationsFromFile(
  registryKey: string = NATANIEL_ATALIA_REGISTRY_KEY
): Promise<NatanielAtaliaReservation[]> {
  if (!isNatanielAtaliaGiftFileStoreAllowed()) {
    return [];
  }
  const filePath = getGiftStorePath();
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item: unknown): item is NatanielAtaliaReservation =>
        Boolean(item) &&
        typeof item === "object" &&
        (item as NatanielAtaliaReservation).registryKey === registryKey
    );
  } catch {
    return [];
  }
}

async function saveNatanielAtaliaReservationsToFile(
  reservations: NatanielAtaliaReservation[]
): Promise<void> {
  if (!isNatanielAtaliaGiftFileStoreAllowed()) {
    throw new Error(
      "[Atália & Nataniel Gifts] File store estritamente proibido em runtime de Produção/Preview."
    );
  }
  const filePath = getGiftStorePath();
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const tmpFile = `${filePath}.${randomUUID()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(reservations, null, 2), "utf-8");
  await fs.rename(tmpFile, filePath);
}

/**
 * Defeito B corrigido: lê directamente de `public.edition_gift_reservations`
 * utilizando as colunas oficiais (`id`, `gift_id`, `reserved_by`, `created_at`)
 * com filtro estrito por `registry_key` e catálogo oficial do evento.
 */
export async function getNatanielAtaliaReservationsFromDb(
  dbOptions?: NatanielAtaliaDbTestOptions
): Promise<NatanielAtaliaReservation[]> {
  const pool = getEffectivePool(dbOptions);
  const registryKey = getEffectiveRegistryKey(dbOptions);
  const validIds = new Set(NATANIEL_ATALIA_GIFT_CATALOG.map((g) => g.id));

  const res = await pool.query<{
    id?: string;
    gift_id: string;
    reserved_by: string;
    created_at: string | Date;
  }>(
    `SELECT id, gift_id, reserved_by, created_at
       FROM public.edition_gift_reservations
      WHERE registry_key = $1
      ORDER BY created_at ASC`,
    [registryKey]
  );

  const mapped: NatanielAtaliaReservation[] = [];
  for (const row of res.rows) {
    const rawGiftId = String(row.gift_id || "");
    const baseItemId = rawGiftId.split("#")[0];
    if (!validIds.has(baseItemId)) continue;
    const itemDef = NATANIEL_ATALIA_GIFT_CATALOG.find((g) => g.id === baseItemId);
    mapped.push({
      id: String(row.id || rawGiftId),
      itemId: baseItemId,
      itemName: itemDef?.name ?? baseItemId,
      quantity: 1,
      guestName: String(row.reserved_by || ""),
      slug: NATANIEL_ATALIA_SLUG,
      registryKey,
      createdAt:
        typeof row.created_at === "object" && row.created_at
          ? row.created_at.toISOString()
          : String(row.created_at || ""),
    });
  }
  return mapped;
}

/**
 * Em estado "draft", nunca executa leitura nem escrita na Neon de produção.
 * Em estado activo, utiliza Neon fail-closed em Produção/Preview.
 */
export async function getNatanielAtaliaPublicGifts(
  options?: {
    allowDraftTestOverride?: boolean;
    dbOptions?: NatanielAtaliaDbTestOptions;
  }
): Promise<NatanielAtaliaPublicGiftItem[]> {
  const registryKey = getEffectiveRegistryKey(options?.dbOptions);

  if (isNatanielAtaliaGiftFileStoreAllowed()) {
    if (
      process.env.NATANIEL_ATALIA_GIFTS_STORE_PATH ||
      !isNatanielAtaliaDraftLocked() ||
      options?.allowDraftTestOverride
    ) {
      const reservations = await getNatanielAtaliaReservationsFromFile(registryKey);
      return mergeNatanielAtaliaCatalogWithReservations(reservations, registryKey);
    }
  }

  if (isNatanielAtaliaDraftLocked() && !options?.allowDraftTestOverride) {
    return mergeNatanielAtaliaCatalogWithReservations([], registryKey);
  }

  const isProd = isNatanielAtaliaProductionRuntime();
  const hasPoolOverride = Boolean(
    !isProd && options?.dbOptions?.poolOverride
  );
  const provider = getEditionDatabaseProvider();
  if (!hasPoolOverride && !provider.isConfigured()) {
    if (isProd) {
      throw new Error(
        "[Atália & Nataniel Gifts] Fail-closed: Neon database unconfigured in production/preview runtime."
      );
    }
    return mergeNatanielAtaliaCatalogWithReservations([], registryKey);
  }

  if (!hasPoolOverride) {
    const eventCheck = resolveNatanielAtaliaEventId(
      undefined,
      process.env,
      options?.dbOptions?.eventIdOverride
    );
    if (!eventCheck.ok) {
      throw new Error(`[Atália & Nataniel Gifts] ${eventCheck.error}`);
    }
    if (isProd && !eventCheck.eventId) {
      throw new Error(
        `[Atália & Nataniel Gifts] Fail-closed: ${NATANIEL_ATALIA_ADMIN_ENV_VAR} em falta.`
      );
    }
  }

  try {
    const reservations = await getNatanielAtaliaReservationsFromDb(
      options?.dbOptions
    );
    return mergeNatanielAtaliaCatalogWithReservations(reservations, registryKey);
  } catch (err) {
    if (isProd || hasPoolOverride) {
      console.error(
        "[Atália & Nataniel Gifts] Fail-closed: database read failed:",
        err
      );
      throw err;
    }
    return mergeNatanielAtaliaCatalogWithReservations([], registryKey);
  }
}

/**
 * Defeito C corrigido: execução ACID transaccional em Neon PostgreSQL
 * idêntica ao motor da matriz cerimonial oficial:
 * - Advisory lock transaccional `pg_advisory_xact_lock(hashtext($1))`
 * - Verificação de idempotência por convidado no mesmo artigo
 * - Verificação de stock disponível com ROLLBACK em conflito
 * - Atribuição de slots discretos (`itemId`, `itemId#2`, ...)
 * - RPC `reserve_edition_gift($1, $2, $3, $4)` com commit explícito
 */
export async function reserveNatanielAtaliaGiftInDb(
  input: ReserveNatanielAtaliaGiftInput,
  item: NatanielAtaliaGiftCatalogItem
): Promise<ReserveNatanielAtaliaGiftResult> {
  const registryKey = getEffectiveRegistryKey(input.dbOptions);
  const pool = getEffectivePool(input.dbOptions);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
      `${registryKey}:${item.id}`,
    ]);

    const rowsRes = await client.query<{
      id?: string;
      gift_id: string;
      reserved_by: string;
      created_at: string | Date;
    }>(
      `SELECT gift_id, reserved_by, created_at
         FROM public.edition_gift_reservations
        WHERE registry_key = $1
          AND (gift_id = $2 OR gift_id LIKE $2 || '#%')
        ORDER BY created_at ASC`,
      [registryKey, item.id]
    );

    const existingRows = rowsRes.rows;
    const cleanName = input.guestName.trim();
    const normalizedGuestName = cleanName.toLowerCase();

    const duplicateRow = existingRows.find(
      (r) => (r.reserved_by || "").trim().toLowerCase() === normalizedGuestName
    );
    if (duplicateRow) {
      await client.query("COMMIT");
      const currentReservations = await getNatanielAtaliaReservationsFromDb(
        input.dbOptions
      );
      return {
        success: true,
        alreadyReserved: true,
        message: "A tua oferta para este artigo já estava registada.",
        items: mergeNatanielAtaliaCatalogWithReservations(
          currentReservations,
          registryKey
        ),
        reservation: {
          id: String(duplicateRow.gift_id),
          itemId: item.id,
          itemName: item.name,
          quantity: 1,
          guestName: duplicateRow.reserved_by,
          slug: NATANIEL_ATALIA_SLUG,
          registryKey,
          createdAt:
            typeof duplicateRow.created_at === "object" &&
            duplicateRow.created_at
              ? duplicateRow.created_at.toISOString()
              : String(duplicateRow.created_at || ""),
        },
      };
    }

    const reservedCount = existingRows.length;
    const available = Math.max(0, item.totalQuantity - reservedCount);
    const requestedQuantity = Math.floor(input.quantity || 1);

    if (available <= 0) {
      await client.query("ROLLBACK");
      const currentReservations = await getNatanielAtaliaReservationsFromDb(
        input.dbOptions
      );
      return {
        success: false,
        code: "GIFT_SOLD_OUT",
        error: `O presente "${item.name}" já foi oferecido por outro convidado.`,
        available: 0,
        items: mergeNatanielAtaliaCatalogWithReservations(
          currentReservations,
          registryKey
        ),
      };
    }

    if (requestedQuantity > available) {
      await client.query("ROLLBACK");
      const currentReservations = await getNatanielAtaliaReservationsFromDb(
        input.dbOptions
      );
      return {
        success: false,
        code: "GIFT_INSUFFICIENT_QUANTITY",
        error: `Apenas ${available} unidade(s) disponível(is) para "${item.name}".`,
        available,
        items: mergeNatanielAtaliaCatalogWithReservations(
          currentReservations,
          registryKey
        ),
      };
    }

    const takenSlots = new Set(existingRows.map((r) => r.gift_id));
    let lastAssignedSlot = item.id;
    for (let q = 0; q < requestedQuantity; q++) {
      let assignedSlot = item.id;
      if (takenSlots.has(assignedSlot)) {
        let slotNum = 2;
        while (takenSlots.has(`${item.id}#${slotNum}`)) {
          slotNum++;
        }
        assignedSlot = `${item.id}#${slotNum}`;
      }
      takenSlots.add(assignedSlot);
      lastAssignedSlot = assignedSlot;

      const rpcRes = await client.query<{
        result: { ok?: boolean; error?: string } | null;
      }>("SELECT public.reserve_edition_gift($1, $2, $3, $4) AS result", [
        registryKey,
        assignedSlot,
        cleanName,
        item.name,
      ]);

      const rpcResult = rpcRes.rows[0]?.result;
      if (!rpcResult || !rpcResult.ok) {
        await client.query("ROLLBACK");
        const currentReservations = await getNatanielAtaliaReservationsFromDb(
          input.dbOptions
        );
        return {
          success: false,
          code: "GIFT_SOLD_OUT",
          error: `O presente "${item.name}" já foi oferecido por outro convidado.`,
          available: 0,
          items: mergeNatanielAtaliaCatalogWithReservations(
            currentReservations,
            registryKey
          ),
        };
      }
    }

    await client.query("COMMIT");

    const updatedReservations = await getNatanielAtaliaReservationsFromDb(
      input.dbOptions
    );
    const createdAt = new Date().toISOString();

    return {
      success: true,
      alreadyReserved: false,
      message: `Presente "${item.name}" confirmado com carinho.`,
      items: mergeNatanielAtaliaCatalogWithReservations(
        updatedReservations,
        registryKey
      ),
      reservation: {
        id: lastAssignedSlot,
        itemId: item.id,
        itemName: item.name,
        quantity: requestedQuantity,
        guestName: cleanName,
        guestPhone: input.guestPhone?.trim() || undefined,
        message: input.message?.trim() || undefined,
        slug: NATANIEL_ATALIA_SLUG,
        registryKey,
        createdAt,
      },
    };
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch {}
    console.error("[Atália & Nataniel Gifts] Neon transaction error:", err);
    throw err;
  } finally {
    client.release();
  }
}

async function reserveNatanielAtaliaGiftInFile(
  input: ReserveNatanielAtaliaGiftInput,
  item: NatanielAtaliaGiftCatalogItem
): Promise<ReserveNatanielAtaliaGiftResult> {
  const registryKey = getEffectiveRegistryKey(input.dbOptions);
  const cleanName = input.guestName.trim();

  return withFileStoreLock(async () => {
    const reservations = await getNatanielAtaliaReservationsFromFile(registryKey);

    const existingDuplicate = reservations.find(
      (r) =>
        r.registryKey === registryKey &&
        r.itemId === item.id &&
        r.guestName.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (existingDuplicate) {
      return {
        success: true,
        alreadyReserved: true,
        message: "A tua oferta para este artigo já estava registada.",
        items: mergeNatanielAtaliaCatalogWithReservations(reservations, registryKey),
        reservation: existingDuplicate,
      };
    }

    const reservedSoFar = reservations
      .filter((r) => r.itemId === item.id)
      .reduce((sum, r) => sum + (r.quantity || 1), 0);
    const available = Math.max(0, item.totalQuantity - reservedSoFar);

    if (available <= 0) {
      return {
        success: false,
        code: "GIFT_SOLD_OUT",
        error: `O presente "${item.name}" já foi oferecido por outro convidado.`,
        available: 0,
        items: mergeNatanielAtaliaCatalogWithReservations(reservations, registryKey),
      };
    }

    const quantity = Math.floor(input.quantity || 1);
    if (quantity > available) {
      return {
        success: false,
        code: "GIFT_INSUFFICIENT_QUANTITY",
        error: `Apenas ${available} unidade(s) disponível(is) para "${item.name}".`,
        available,
        items: mergeNatanielAtaliaCatalogWithReservations(reservations, registryKey),
      };
    }

    const created: NatanielAtaliaReservation = {
      id: `na-res-${randomUUID()}`,
      itemId: item.id,
      itemName: item.name,
      quantity,
      guestName: cleanName,
      guestPhone: input.guestPhone?.trim() || undefined,
      message: input.message?.trim() || undefined,
      slug: NATANIEL_ATALIA_SLUG,
      registryKey,
      createdAt: new Date().toISOString(),
    };

    reservations.push(created);
    await saveNatanielAtaliaReservationsToFile(reservations);

    return {
      success: true,
      alreadyReserved: false,
      message: `Presente "${item.name}" confirmado com carinho.`,
      items: mergeNatanielAtaliaCatalogWithReservations(reservations, registryKey),
      reservation: created,
    };
  });
}

export async function reserveNatanielAtaliaGift(
  input: ReserveNatanielAtaliaGiftInput
): Promise<ReserveNatanielAtaliaGiftResult> {
  const normalizedSlug = (input.slug || "").trim().toLowerCase();
  if (normalizedSlug !== NATANIEL_ATALIA_SLUG) {
    return {
      success: false,
      code: "INVALID_SLUG",
      error: "Identificador de convite inválido para a lista de Atália & Nataniel.",
      items: mergeNatanielAtaliaCatalogWithReservations([]),
    };
  }

  if (isNatanielAtaliaDraftLocked() && !input.allowDraftTestOverride) {
    return {
      success: false,
      code: "GIFT_REGISTRY_CLOSED",
      error:
        "A lista de presentes de Atália & Nataniel encontra-se em modo de revisão (draft). Reservas temporariamente bloqueadas.",
      items: mergeNatanielAtaliaCatalogWithReservations([]),
    };
  }

  if (
    !isNatanielAtaliaGiftReservationsOpen() &&
    !input.allowDraftTestOverride
  ) {
    return {
      success: false,
      code: "GIFT_REGISTRY_CLOSED",
      error:
        "As reservas online de presentes encontram-se temporariamente bloqueadas até confirmação final da organização.",
      items: mergeNatanielAtaliaCatalogWithReservations([]),
    };
  }

  if (isNatanielAtaliaProductionRuntime() && input.allowDraftTestOverride) {
    return {
      success: false,
      code: "GIFT_REGISTRY_CLOSED",
      error: "Bypass de teste não é permitido em runtime de Produção/Preview.",
      items: mergeNatanielAtaliaCatalogWithReservations([]),
    };
  }

  const eventValidation = resolveNatanielAtaliaEventId(
    input.eventId,
    process.env,
    input.dbOptions?.eventIdOverride
  );
  if (!eventValidation.ok) {
    return {
      success: false,
      code: eventValidation.code,
      error: eventValidation.error,
      items: mergeNatanielAtaliaCatalogWithReservations([]),
    };
  }

  const item = NATANIEL_ATALIA_GIFT_CATALOG.find(
    (i) => i.id === input.itemId
  );
  if (!item) {
    return {
      success: false,
      code: "GIFT_NOT_FOUND",
      error: "Presente não encontrado no catálogo oficial de Atália & Nataniel.",
      items: mergeNatanielAtaliaCatalogWithReservations([]),
    };
  }

  const rawQty = Number(input.quantity ?? 1);
  if (!Number.isInteger(rawQty) || rawQty <= 0 || rawQty > item.totalQuantity) {
    return {
      success: false,
      code: "GIFT_INVALID_QUANTITY",
      error: "Quantidade inválida para a disponibilidade do artigo.",
      items: mergeNatanielAtaliaCatalogWithReservations([]),
    };
  }

  const cleanName = (input.guestName || "").trim();
  if (cleanName.length < 2) {
    return {
      success: false,
      code: "GIFT_INVALID_PAYLOAD",
      error: "Indica o teu nome completo.",
      items: mergeNatanielAtaliaCatalogWithReservations([]),
    };
  }

  const isProd = isNatanielAtaliaProductionRuntime();
  const hasPoolOverride = Boolean(!isProd && input.dbOptions?.poolOverride);

  if (hasPoolOverride) {
    return reserveNatanielAtaliaGiftInDb(input, item);
  }

  if (isNatanielAtaliaGiftFileStoreAllowed()) {
    return reserveNatanielAtaliaGiftInFile(input, item);
  }

  const provider = getEditionDatabaseProvider();
  if (!provider.isConfigured()) {
    if (isProd) {
      throw new Error(
        "[Atália & Nataniel Gifts] Fail-closed: DATABASE_URL ausente em produção/preview."
      );
    }
    return {
      success: false,
      code: "GIFT_REGISTRY_CLOSED",
      error:
        "Base de dados não configurada para persistência de presentes fora do modo de teste.",
      items: mergeNatanielAtaliaCatalogWithReservations([]),
    };
  }

  if (isProd && !eventValidation.eventId) {
    throw new Error(
      `[Atália & Nataniel Gifts] Fail-closed: ${NATANIEL_ATALIA_ADMIN_ENV_VAR} ausente em produção/preview.`
    );
  }

  return reserveNatanielAtaliaGiftInDb(input, item);
}

export async function __clearNatanielAtaliaReservationsForTests(): Promise<void> {
  if (isNatanielAtaliaProductionRuntime()) return;
  try {
    await fs.unlink(getGiftStorePath());
  } catch {
    // No-op when absent
  }
}
