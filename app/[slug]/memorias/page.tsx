import Image from "next/image";
import { headers } from "next/headers";
import { PrivateGuestExperience } from "@engines/plus-memories/PrivateGuestExperience";
import { PlusMemoriesFooter } from "@engines/plus-memories/PlusMemoriesFooter";
import { NEIDY_JOSE_MEMORIES_PROFILE } from "@lib/memories/events/neidy-jose";
import { privateLabAccess } from "@lib/memories/private-lab";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getInvitation, getActiveInvitations } from "@data/invitations";
import { getTheme } from "@theme/resolver";
import { resolveSlug } from "@lib/engine";
import { resolveMemoriesConfig } from "@lib/memories/config";
import { getMemoriesEventProfile } from "@lib/memories/events/registry";
import { MemoriasExperience } from "@engines/true-theme/profiles/primavera-lobolo/memories/MemoriasExperience";
import { PlusMemoriesExperienceCore } from "@engines/plus-memories/PlusMemoriesExperienceCore";

interface MemoriasPageProps {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export function generateStaticParams() {
  const params: Array<{ slug: string }> = [];
  for (const invitation of getActiveInvitations()) {
    if (invitation.features?.memories?.enabled) {
      params.push({ slug: invitation.slug });
      if (invitation.aliases) {
        for (const alias of invitation.aliases) {
          params.push({ slug: alias });
        }
      }
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: MemoriasPageProps): Promise<Metadata> {
  const { slug } = await params;
  const canonicalSlug = resolveSlug(slug);
  const invitation = canonicalSlug ? getInvitation(canonicalSlug) : null;

  if (!invitation || invitation.status !== "active" || !invitation.features?.memories?.enabled) {
    return {
      title: "Página não encontrada",
      robots: { index: false, follow: false },
    };
  }

  const variant = invitation.features.memories.variant;
  const title = variant === "plus-memories"
    ? `Plus Memories — ${invitation.metadata.title}`
    : `Memórias do Nosso Dia — ${invitation.metadata.title}`;

  return {
    title,
    description: canonicalSlug === "neidyejosewedding"
      ? "Recolha privada de fotografias e vídeos para Neidy e José."
      : "Partilhe fotos e vídeos do nosso casamento. Um álbum de memórias colectivo.",
    robots: { index: false, follow: false },
  };
}

export default async function MemoriasPage({
  params,
  searchParams,
}: MemoriasPageProps) {
  const { slug } = await params;
  const sp = searchParams ? await searchParams : undefined;

  const canonicalSlug = resolveSlug(slug);
  if (!canonicalSlug) {
    notFound();
  }

  const invitation = getInvitation(canonicalSlug);
  if (
    !invitation ||
    invitation.status !== "active" ||
    !invitation.features?.memories?.enabled
  ) {
    notFound();
  }

  if (canonicalSlug === "neidyejosewedding") {
    const headerList = await headers();
    const rawHost = (headerList.get("x-forwarded-host")?.split(",")[0] ?? headerList.get("host") ?? "").trim();
    const isLoopback = /^(127\.0\.0\.1|localhost)(:\d{1,5})?$/i.test(rawHost);
    const lab = Boolean(rawHost)
      && privateLabAccess(new Request(`${isLoopback ? "http" : "https"}://${rawHost}`));
    const memoriesEventConfig = lab ? resolveMemoriesConfig(canonicalSlug) : null;
    return (
      <div className="min-h-screen flex flex-col justify-between bg-[#F7F3EB] text-[#0A211A]">
        <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-10 sm:py-16">
          <section className="w-full max-w-3xl rounded-sm border border-[#CBB994] bg-[#FCFDFC] p-6 text-center sm:p-12 shadow-xs">
            <div className="relative mx-auto mb-4 h-24 w-24 sm:h-28 sm:w-28">
              <Image
                src="/images/neidy-jose/monogram-nj-transparent.png"
                alt="Monograma Oficial Neidy Marino e José Mateus"
                fill
                sizes="112px"
                className="object-contain object-center"
                quality={100}
                unoptimized
                priority
              />
            </div>
            <p className="font-display text-[10px] sm:text-[11px] font-medium tracking-[0.34em] uppercase text-[#2D5A4C]">
              HAXR PLUS MEMORIES · O VÍNCULO DA PERFEIÇÃO
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-light text-[#0A211A]">
              Memórias de Neidy &amp; José
            </h1>
            <p className="mt-2 font-body text-[10px] sm:text-[11px] tracking-[0.22em] uppercase text-[#4A5E56]">
              5 DE DEZEMBRO DE 2026 · ESPAÇO ÁGUIA, MARRACUENE
            </p>
            <p className="mt-2 font-display italic text-xs sm:text-sm text-[#9E8960]">
              Colossenses 3:14 — &laquo;Acima de tudo, revesti-vos do amor, que é o vínculo da perfeição.&raquo;
            </p>
            <p className="mt-5 font-display italic text-base sm:text-lg leading-relaxed text-[#0A211A]">
              {lab
                ? "O dia passou. O amor permanece. E as memórias continuam a escrever a nossa história."
                : "O acesso individual está em preparação. Os convidados autorizados terão 14 dias para enviar memórias após a abertura."}
            </p>
            {lab && (
              <PrivateGuestExperience
                maxImageFileSizeBytes={memoriesEventConfig?.maxImageFileSizeBytes}
                maxVideoFileSizeBytes={memoriesEventConfig?.maxVideoFileSizeBytes}
              />
            )}
            <p className="mt-6 font-body text-xs sm:text-sm leading-relaxed text-[#4A5E56]">
              O álbum fica reservado aos anfitriões e operadores autorizados. A retenção é de 90 dias após o encerramento. A utilização comercial exige consentimento separado.
            </p>
          </section>
        </main>
        <PlusMemoriesFooter profile={NEIDY_JOSE_MEMORIES_PROFILE} />
      </div>
    );
  }

  const theme = getTheme(invitation.theme);

  // Extrair ?mesa=XX (opcional)
  const mesaRaw = sp?.mesa;
  const mesa = typeof mesaRaw === "string" ? mesaRaw.trim() : undefined;

  // Variant determina o perfil funcional — theme é apenas apresentação
  const variant = invitation.features.memories.variant;

  if (variant === "plus-memories") {
    const memoriesConfig = resolveMemoriesConfig(canonicalSlug);
    const memoriesProfile = getMemoriesEventProfile(canonicalSlug);
    if (!memoriesConfig || !memoriesProfile) {
      notFound();
    }

    return (
      <PlusMemoriesExperienceCore
        config={memoriesConfig}
        profile={memoriesProfile}
        tableId={mesa}
      />
    );
  }

  // Default: traditional-memories
  return (
    <MemoriasExperience
      config={invitation}
      theme={theme}
      tableId={mesa}
    />
  );
}
