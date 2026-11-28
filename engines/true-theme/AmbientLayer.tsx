"use client";

import { useExperience } from "./context";
import { AmbientBackground } from "./AmbientBackground";
import { IllustrationAmbient } from "./profiles/illustration-ceremony/IllustrationAmbient";
import { RoseEleganceAmbient } from "./profiles/rose-elegance/RoseEleganceAmbient";
import { PrimaveraLoboloAmbient } from "./profiles/primavera-lobolo/PrimaveraLoboloAmbient";
import { JessicaSamuelAmbient } from "./profiles/jessica-samuel-wedding/JessicaSamuelAmbient";

export function AmbientLayer() {
  const { theme } = useExperience();

  if (theme.renderProfile === "illustration-ceremony") {
    return <IllustrationAmbient />;
  }

  if (theme.renderProfile === "rose-elegance") {
    return <RoseEleganceAmbient />;
  }

  if (theme.renderProfile === "primavera-lobolo") {
    return <PrimaveraLoboloAmbient />;
  }

  if (theme.renderProfile === "jessica-samuel-wedding") {
    return <JessicaSamuelAmbient />;
  }

  /* Ambient pr??prio no hero/est??dio ??? sem AmbientBackground gen??rico */
  if (theme.renderProfile === "stan-real-madrid") {
    return null;
  }

  /* Ambient próprio no hero Nian — sem AmbientBackground genérico */
  if (theme.renderProfile === "nian-night-of-the-web") {
    return null;
  }

  /* Ambient próprio Queen — sem AmbientBackground genérico */
  if (theme.renderProfile === "queen-kailane-luz-da-graca") {
    return null;
  }

  /* Ambient próprio Neidy & José — hero fotográfico full-bleed */
  if (theme.renderProfile === "neidy-jose-o-vinculo-perfeito") {
    return null;
  }

  /* Ambient próprio — sem AmbientBackground genérico */
  if (
    theme.renderProfile === "alexandrina-kenneth-wedding" ||
    theme.renderProfile === "nataniel-atalia-wedding"
  ) {
    return null;
  }

  return <AmbientBackground />;
}
