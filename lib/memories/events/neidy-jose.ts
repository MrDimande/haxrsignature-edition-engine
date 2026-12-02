import type { MemoriesChallengeDefinition, MemoriesEventProfile } from "./types";

export const NEIDY_JOSE_CHALLENGES: readonly MemoriesChallengeDefinition[] = [
  {
    id: "01",
    number: "01",
    title: "A chegada ao Espaço Águia",
    description: "Registe os primeiros abraços, reencontros e a expectativa da nossa tarde em Marracuene.",
  },
  {
    id: "02",
    number: "02",
    title: "Retrato de família ou companhia especial",
    description: "Junte os seus queridos e eternize quem esteve consigo neste dia de aliança.",
  },
  {
    id: "03",
    number: "03",
    title: "A entrada solene dos noivos",
    description: "Capte o instante sublime em que Neidy e José caminham ao encontro um do outro.",
  },
  {
    id: "04",
    number: "04",
    title: "Um olhar de emoção e bênção",
    description: "Lágrimas discretas de alegria, mãos entrelaçadas ou o sorriso comovido dos pais.",
  },
  {
    id: "05",
    number: "05",
    title: "O brinde ao Vínculo da Perfeição",
    description: "Erga a taça em homenagem à promessa selada em Colossenses 3:14.",
  },
  {
    id: "06",
    number: "06",
    title: "A primeira dança de Neidy & José",
    description: "A leveza, a música e a cumplicidade do casal ao centro da pista.",
  },
  {
    id: "07",
    number: "07",
    title: "O sorriso mais luminoso da celebração",
    description: "Encontre a gargalhada mais sincera e radiante desta festa.",
  },
  {
    id: "08",
    number: "08",
    title: "Um gesto carinhoso entre gerações",
    description: "Um abraço apertado entre avós, pais, filhos ou amigos de longa data.",
  },
  {
    id: "09",
    number: "09",
    title: "O corte do bolo e os momentos doces",
    description: "O instante solene junto ao bolo dos noivos ou um detalhe doce da mesa.",
  },
  {
    id: "10",
    number: "10",
    title: "Um pormenor de alta-costura e decoração",
    description: "Flores brancas, fios dourados, o monograma NJ ou a luz do entardecer.",
  },
  {
    id: "11",
    number: "11",
    title: "Alegria em movimento na pista",
    description: "O melhor passo de dança ou o instante de maior entusiasmo da festa.",
  },
  {
    id: "12",
    number: "12",
    title: "Um instante espontâneo para eternizar",
    description: "Aquela cena irrepetível que só o seu olhar testemunhou.",
  },
];

export const NEIDY_JOSE_CHALLENGE_LABELS: Readonly<
  Record<string, { number: string; title: string }>
> = Object.fromEntries(
  NEIDY_JOSE_CHALLENGES.map((c) => [c.id, { number: c.number, title: c.title }])
);

export const NEIDY_JOSE_MEMORIES_PROFILE: MemoriesEventProfile = {
  slug: "neidyejosewedding",
  variant: "plus-memories",
  challenges: NEIDY_JOSE_CHALLENGES,
  tables: [],
  tableLabels: {},
  challengeLabels: NEIDY_JOSE_CHALLENGE_LABELS,
  theme: {
    profileId: "neidy-jose-vinculo",
    containerClass: "plus-memories-neidy-jose",
    surfaceBg: "#FCFDFC",
    cardBg: "#FFFFFF",
    cardCompletedBg: "rgba(45, 90, 76, 0.06)",
    mutedSurfaceBg: "#F7F3EB",
    footerBg: "#F5F7F4",
    accentBg: "#0A211A",
    accentHoverBg: "#2D5A4C",
    accentText: "#0A211A",
    accentSoftBg: "rgba(10, 33, 26, 0.06)",
    inkText: "#0A211A",
    secondaryText: "#2D5A4C",
    mutedText: "#4A5E56",
    borderColor: "rgba(203, 185, 148, 0.48)",
    accentBorderColor: "rgba(10, 33, 26, 0.28)",
    highlightColor: "#9E8960",
    ctaText: "#FCFDFC",
  },
  copy: {
    eyebrow: "HAXR PLUS MEMORIES · O VÍNCULO DA PERFEIÇÃO",
    couplePrimary: "Neidy Marino",
    coupleSecondary: "José Mateus",
    coupleConnector: "e",
    eventLocationLine: "5 DE DEZEMBRO DE 2026 · ESPAÇO ÁGUIA, MARRACUENE",
    biblicalReference: "Colossenses 3:14 — «Acima de tudo, revesti-vos do amor, que é o vínculo da perfeição.»",
    monogramSrc: "/images/neidy-jose/monogram-nj-transparent.png",
    monogramAlt: "Monograma Oficial Neidy Marino e José Mateus",
    monogramSizePx: 120,
    introQuote:
      "Cada olhar, cada bênção e cada gesto desta aliança. Ajude-nos a guardar este dia através dos seus olhos no nosso álbum privado.",
    introInstruction:
      "Acolhimento às 12h00 · Cerimónia Civil às 13h30. Escolha um momento para registar ou partilhe qualquer memória espontânea.",
    tableGuestPrefix: "Convidado de Honra",
    timeCapsule: {
      enabled: true,
      opensAfterIso: "2026-12-05T19:00:00+02:00",
      closesAfterIso: "2026-12-12T23:59:59+02:00",
      openTitle: "Cápsula do Tempo Aberta · Até 12 de Dezembro",
      openDescription:
        "Ainda guarda fotografias ou pequenos vídeos da celebração? Partilhe-os aqui durante a nossa janela pós-festa de 7 dias.",
      closedTitle: "Cápsula do Tempo Encerrada",
      closedDescription:
        "O período oficial de envios terminou. Agradecemos de coração cada memória eternizada connosco.",
    },
    challengesSection: {
      eyebrow: "Eu Espio…",
      title: "12 Momentos Para Eternizar",
      subtitle: "Toque num momento para fotografar, gravar ou escolher da sua galeria.",
      badgePending: "REGISTAR",
      badgeCompleted: "ENVIADO",
      ctaPending: "Captar este momento →",
      ctaCompleted: "Adicionar outro registo →",
    },
    progressSection: {
      title: "O Seu Álbum Pessoal",
      counterUnitSingular: "momento registado por si",
      counterUnitPlural: "momentos registados por si",
    },
    spontaneousSection: {
      title: "Momento Livre",
      description:
        "Há instantes irrepetíveis que nascem fora de qualquer lista. Se presenciou algo especial, partilhe-o aqui com os noivos.",
      ctaLabel: "PARTILHAR MOMENTO LIVRE",
    },
    liveGallery: {
      eyebrow: "Álbum Colectivo dos Noivos",
      title: "Memórias Aprovadas da Celebração",
      countSingular: "memória aprovada",
      countPlural: "memórias aprovadas",
      emptyTitle: "As primeiras memórias estão a ser preparadas",
      emptySubtitle:
        "Cada fotografia ou vídeo enviado passa pela curadoria dos anfitriões antes de iluminar este mural.",
      loadMoreLabel: "Carregar mais memórias",
      downloadPrefix: "plus-memories-neidy-jose",
      shareTitle: "Plus Memories · Neidy Marino e José Mateus",
      shareFallbackText:
        "Veja esta memória da celebração de Neidy Marino e José Mateus · O Vínculo da Perfeição",
      showToast: false,
      toastEyebrow: "O Vínculo da Perfeição",
      toastPromptPrefix: "Inspire-se no",
      hiddenGalleryMessage:
        "O mural colectivo encontra-se temporariamente reservado aos anfitriões.",
    },
    captureModal: {
      freeMomentEyebrow: "Momento Livre",
      freeMomentTitle: "Partilhar outro momento da celebração",
      choosePrompt: "Como prefere registar este momento?",
      optimizeLabel: "Optimizar fotografia para envio rápido",
      optimizeDescription:
        "Ajusta orientação EXIF e comprime com alta fidelidade para poupar dados móveis.",
      captionLabel: "Dedicatória ou Legenda (opcional)",
      captionPlaceholder: "Ex: Que Deus abençoe eternamente o vosso Vínculo da Perfeição!",
      nameToggleLabel: "+ Deseja assinar esta memória? (opcional)",
      nameFieldLabel: "Seu Nome (opcional)",
      namePlaceholder: "Ex: Família Matsinhe",
      consentRequired: true,
      submitLabel: "ENVIAR PARA O ÁLBUM",
      optimizingLabel: "A PREPARAR FOTOGRAFIA...",
      uploadingLabel: "A ENVIAR...",
      confirmedTitle: "MEMÓRIA RECEBIDA",
      confirmedDescription: "Muito obrigado por ajudar a eternizar este dia.",
      moderatedDescription:
        "A sua memória foi entregue aos noivos em segurança e ficará visível no álbum após aprovação.",
      queuedTitle: "GUARDADO NO TELEMÓVEL",
      queuedDescription:
        "Detectámos ausência de internet. A sua memória ficou segura neste dispositivo e será enviada automaticamente quando o sinal regressar.",
      retentionMonths: 6,
    },
    footer: {
      signatureEyebrow: "ALTA-COSTURA DIGITAL",
      signatureQuote:
        "O Vínculo da Perfeição · Arquitectura digital sob medida com elegância, privacidade e permanência.",
      editionBadge: "EDITION · NEIDY MARINO & JOSÉ MATEUS · 05.12.2026",
    },
  },
};
