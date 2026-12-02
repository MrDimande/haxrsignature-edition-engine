import type { MemoriesChallengeDefinition, MemoriesEventProfile, MemoriesTableDefinition } from "./types";

export const JESSICA_SAMUEL_CHALLENGES: readonly MemoriesChallengeDefinition[] = [
  {
    id: "01",
    number: "01",
    title: "Uma fotografia de grupo da sua mesa",
    description: "Reúna todos os seus companheiros de mesa para um registo colectivo.",
  },
  {
    id: "02",
    number: "02",
    title: "A entrada dos noivos",
    description: "Capture a emoção do momento em que os noivos entram na celebração.",
  },
  {
    id: "03",
    number: "03",
    title: "Um brinde com os noivos",
    description: "Erga o copo e celebre a união com uma fotografia de brinde.",
  },
  {
    id: "04",
    number: "04",
    title: "A primeira dança do casal",
    description: "A cumplicidade e a emoção do primeiro passo dos noivos juntos.",
  },
  {
    id: "05",
    number: "05",
    title: "O sorriso mais bonito da noite",
    description: "Encontre e congele o sorriso mais genuíno e luminoso da celebração.",
  },
  {
    id: "06",
    number: "06",
    title: "Alguém emocionado em lágrimas de alegria",
    description: "Um olhar emocionado, um abraço apertado ou uma lágrima sincera.",
  },
  {
    id: "07",
    number: "07",
    title: "O melhor passo de dança",
    description: "Registe o momento mais animado e contagiante da pista.",
  },
  {
    id: "08",
    number: "08",
    title: "Um momento doce à mesa",
    description: "O bolo, os doces ou um gesto carinhoso entre convidados.",
  },
  {
    id: "09",
    number: "09",
    title: "Alguém a fazer um discurso",
    description: "Fotografe as palavras de honra, bênção ou carinho aos noivos.",
  },
  {
    id: "10",
    number: "10",
    title: "Uma selfie elegante",
    description: "O seu sorriso e a sua presença neste dia inesquecível.",
  },
  {
    id: "11",
    number: "11",
    title: "Um detalhe bonito da decoração",
    description: "Flores, luzes, candelabros ou qualquer pormenor que mereça ser lembrado.",
  },
  {
    id: "12",
    number: "12",
    title: "Um momento espontâneo que merece ser lembrado",
    description: "Porque as melhores memórias não se planeiam.",
  },
];

const FRENCH_NUMBERS: Record<number, string> = {
  1: "Un", 2: "Deux", 3: "Trois", 4: "Quatre", 5: "Cinq",
  6: "Six", 7: "Sept", 8: "Huit", 9: "Neuf", 10: "Dix",
  11: "Onze", 12: "Douze", 13: "Treize", 14: "Quatorze", 15: "Quinze",
  16: "Seize", 17: "Dix-sept", 18: "Dix-huit", 19: "Dix-neuf", 20: "Vingt",
  21: "Vingt et un",
};

export const JESSICA_SAMUEL_TABLES: readonly MemoriesTableDefinition[] = Array.from(
  { length: 21 },
  (_, i) => {
    const n = i + 1;
    const id = n < 10 ? `0${n}` : `${n}`;
    const french = FRENCH_NUMBERS[n] ?? id;
    return {
      id,
      number: n,
      label: `Table ${id} · ${french}`,
      shortLabel: french,
    };
  }
);

export const JESSICA_SAMUEL_TABLE_LABELS: Readonly<Record<string, string>> = Object.fromEntries(
  JESSICA_SAMUEL_TABLES.map((t) => [t.id, t.label])
);

export const JESSICA_SAMUEL_CHALLENGE_LABELS: Readonly<
  Record<string, { number: string; title: string }>
> = Object.fromEntries(
  JESSICA_SAMUEL_CHALLENGES.map((c) => [c.id, { number: c.number, title: c.title }])
);

export const JESSICA_SAMUEL_MEMORIES_PROFILE: MemoriesEventProfile = {
  slug: "jessicasamuelwedding",
  variant: "plus-memories",
  challenges: JESSICA_SAMUEL_CHALLENGES,
  tables: JESSICA_SAMUEL_TABLES,
  tableLabels: JESSICA_SAMUEL_TABLE_LABELS,
  challengeLabels: JESSICA_SAMUEL_CHALLENGE_LABELS,
  theme: {
    profileId: "jessica-samuel-wedding",
    containerClass: "plus-memorias-container",
    surfaceBg: "#F1E3CF",
    cardBg: "#FFF9F2",
    cardCompletedBg: "rgba(201, 147, 155, 0.12)",
    mutedSurfaceBg: "#F1E3CF",
    footerBg: "#F1E3CF",
    accentBg: "#7A2332",
    accentHoverBg: "#5A1825",
    accentText: "#7A2332",
    accentSoftBg: "rgba(122, 35, 50, 0.10)",
    inkText: "#171312",
    secondaryText: "#171312",
    mutedText: "rgba(23, 19, 18, 0.60)",
    borderColor: "rgba(201, 147, 155, 0.30)",
    accentBorderColor: "rgba(122, 35, 50, 0.35)",
    highlightColor: "#C9939B",
    ctaText: "#FFF9F2",
  },
  copy: {
    eyebrow: "EDITION · PLUS MEMORIES",
    couplePrimary: "Jessica Muege",
    coupleSecondary: "Samuel Govene",
    coupleConnector: "&",
    eventLocationLine: "CASAMENTO PRINCIPAL · MAPUTO, MOÇAMBIQUE",
    monogramSrc: "/images/jessica-samuel-wedding/monogram.png",
    monogramAlt: "Monograma Oficial Jessica & Samuel",
    monogramSizePx: 112,
    introQuote:
      "Cada olhar, cada gargalhada, cada gesto de celebração. Ajude-nos a guardar este dia através dos seus olhos.",
    introInstruction:
      "Escolha um dos momentos abaixo para registar ou partilhe qualquer memória espontânea.",
    tableGuestPrefix: "Convidado de Honra",
    timeCapsule: {
      enabled: true,
      opensAfterIso: "2026-08-15T23:59:59+02:00",
      closesAfterIso: null,
      openTitle: "Cápsula do Tempo Aberta",
      openDescription:
        "Ainda tem fotografias na galeria do seu telemóvel? A nossa cápsula continua aberta para guardar cada momento.",
    },
    challengesSection: {
      eyebrow: "Eu Espio…",
      title: "12 Momentos Para Descobrir",
      subtitle: "Toque num desafio para registar a fotografia ou vídeo correspondente.",
      badgePending: "REGISTAR",
      badgeCompleted: "CONCLUÍDO",
      ctaPending: "Fotografar agora →",
      ctaCompleted: "Adicionar outro registo →",
    },
    progressSection: {
      title: "O Seu Progresso",
      counterUnitSingular: "momento encontrado",
      counterUnitPlural: "momentos encontrados",
    },
    spontaneousSection: {
      title: "Outro momento especial?",
      description:
        "Nem todas as memórias cabem numa lista. Se presenciou algo mágico que não está nos desafios, partilhe connosco.",
      ctaLabel: "PARTILHAR OUTRO MOMENTO",
    },
    liveGallery: {
      eyebrow: "Mural Vivo",
      title: "Álbum Colectivo",
      countSingular: "memória captada",
      countPlural: "memórias captadas",
      emptyTitle: "O álbum ainda não tem fotos neste desafio",
      emptySubtitle: "Seja o primeiro a registar um momento e a inaugurar esta secção!",
      loadMoreLabel: "Carregar mais momentos",
      downloadPrefix: "plus-memories-jessica-samuel",
      shareTitle: "Plus Memories · Jessica Muege & Samuel Govene",
      shareFallbackText: "Veja esta memória do Casamento de Jessica Muege & Samuel Govene",
      showToast: true,
      toastEyebrow: "Plus Memories · Acabou de ser cumprido!",
      toastPromptPrefix: "Acha que a sua mesa consegue fazer melhor no",
      hiddenGalleryMessage: "O álbum público deste evento encontra-se em preparação.",
    },
    captureModal: {
      freeMomentEyebrow: "Momento Especial",
      freeMomentTitle: "Partilhar outro momento",
      choosePrompt: "Escolha como pretende registar este momento:",
      optimizeLabel: "Optimizar fotografia",
      optimizeDescription: "Corrige orientação e optimiza qualidade antes do envio.",
      captionLabel: "Mensagem / Legenda (opcional)",
      captionPlaceholder: "Ex: Um brinde à felicidade do casal!",
      nameToggleLabel: "+ Quer assinar esta memória? (opcional)",
      nameFieldLabel: "Seu Nome (opcional)",
      namePlaceholder: "Ex: Maria & João",
      consentRequired: false,
      submitLabel: "GUARDAR MOMENTO",
      optimizingLabel: "A OPTIMIZAR...",
      uploadingLabel: "A GUARDAR...",
      confirmedTitle: "MOMENTO GUARDADO",
      confirmedDescription: "Obrigado por nos ajudar a guardar este dia.",
      moderatedDescription:
        "O seu registo foi recebido e será publicado no álbum após revisão editorial.",
      queuedTitle: "GUARDADO NESTE DISPOSITIVO",
      queuedDescription:
        "Sem ligação de momento. O seu ficheiro ficou guardado em segurança neste dispositivo e será enviado assim que a rede voltar.",
      retentionMonths: 6,
    },
    footer: {
      signatureEyebrow: "ALTA-COSTURA DIGITAL",
      signatureQuote:
        "Engenharia de experiências digitais de luxo, desenhadas à medida com precisão, arte e sofisticação.",
      editionBadge: "EDITION · CASAMENTO JESSICA MUEGE & SAMUEL GOVENE",
    },
  },
};
