export interface MemoriesConsentNotice {
  consentLabel: string;
  moderationNote: string;
  privacyNote: string;
}

/**
 * Texto padronizado de consentimento e privacidade alinhado com
 * `docs/legal/plus-memories-ugc-terms.md`.
 */
export function getMemoriesConsentNotice(options: {
  moderationRequired: boolean;
  retentionMonths?: number;
}): MemoriesConsentNotice {
  const months = options.retentionMonths ?? 6;
  return {
    consentLabel:
      "Confirmo que sou o autor deste registo ou tenho autorização expressa, que foi captado nesta celebração e aceito a sua inclusão no álbum privado dos noivos.",
    moderationNote: options.moderationRequired
      ? "Para segurança dos anfitriões, cada memória passa por revisão editorial antes de surgir no mural público."
      : "As fotografias e vídeos enviados ficam protegidos no álbum privado dos anfitriões.",
    privacyNote: `Conservação privada durante ${months} meses. A HAXR Signature não utiliza qualquer imagem para marketing ou portefólio sem consentimento escrito separado (remoções: privacidade@haxrsignature.com).`,
  };
}
