"use client";

import { useExperience } from "./context";
import { ExperienceFlow as StandardExperienceFlow } from "./ExperienceFlow";
import { IllustrationIntroFlow } from "./profiles/illustration-ceremony/IllustrationIntroFlow";
import { RoseEleganceIntroFlow } from "./profiles/rose-elegance/RoseEleganceIntroFlow";
import { PrimaveraLoboloIntroFlow } from "./profiles/primavera-lobolo/PrimaveraLoboloIntroFlow";
import { JessicaSamuelIntroFlow } from "./profiles/jessica-samuel-wedding/JessicaSamuelIntroFlow";

/** Routes intro flow by theme render profile — not by slug */
export function ExperienceFlowRouter() {
  const { theme } = useExperience();

  if (theme.renderProfile === "illustration-ceremony") {
    return <IllustrationIntroFlow />;
  }

  if (theme.renderProfile === "rose-elegance") {
    return <RoseEleganceIntroFlow />;
  }

  if (theme.renderProfile === "primavera-lobolo") {
    return <PrimaveraLoboloIntroFlow />;
  }

  if (theme.renderProfile === "jessica-samuel-wedding") {
    return <JessicaSamuelIntroFlow />;
  }

  /* Gate pr??prio em StanGateOverlay ??? evita o StandardExperienceFlow */
  if (theme.renderProfile === "stan-real-madrid") {
    return null;
  }

  /* Gate próprio NianRitualGate — evita o StandardExperienceFlow */
  if (theme.renderProfile === "nian-night-of-the-web") {
    return null;
  }

  /* Gate próprio QueenKailaneGate — evita o StandardExperienceFlow */
  if (theme.renderProfile === "queen-kailane-luz-da-graca") {
    return null;
  }

  /* Gate próprio NeidyJoseTecituraGate — evita o StandardExperienceFlow */
  if (theme.renderProfile === "neidy-jose-o-vinculo-perfeito") {
    return null;
  }

  /* Gate próprio AlexandrinaKennethCoverGate — evita o StandardExperienceFlow */
  if (theme.renderProfile === "alexandrina-kenneth-wedding") {
    return null;
  }

  /* Gate próprio BabyAyllaCoverGate — evita o StandardExperienceFlow */
  if (theme.renderProfile === "baby-aylla-couture") {
    return null;
  }

  /* Gate próprio NatanielAtaliaCoverGate — evita o StandardExperienceFlow */
  if (theme.renderProfile === "nataniel-atalia-wedding") {
    return null;
  }

  return <StandardExperienceFlow />;
}
