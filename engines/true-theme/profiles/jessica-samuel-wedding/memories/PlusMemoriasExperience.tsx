"use client";

import React from "react";
import type { InvitationConfig } from "@data/invitations";
import type { TrueTheme } from "@theme/true-types";
import { resolveMemoriesConfig } from "@lib/memories/config";
import { getMemoriesEventProfile } from "@lib/memories/events/registry";
import { PlusMemoriesExperienceCore } from "@engines/plus-memories/PlusMemoriesExperienceCore";

interface PlusMemoriasExperienceProps {
  config: InvitationConfig;
  theme: TrueTheme;
  tableId?: string;
}

/**
 * Wrapper retrocompatível do perfil Plus Memories para eventos legados e novos.
 */
export function PlusMemoriasExperience({
  config,
  tableId,
}: PlusMemoriasExperienceProps) {
  const memoriesConfig = resolveMemoriesConfig(config.slug);
  const profile = getMemoriesEventProfile(config.slug);

  if (!memoriesConfig || !profile) {
    return null;
  }

  return (
    <PlusMemoriesExperienceCore
      config={memoriesConfig}
      profile={profile}
      tableId={tableId}
    />
  );
}
