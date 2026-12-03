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
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F7F3EB] px-6 py-16 text-[#0A211A]">
        <section className="w-full max-w-xl rounded-sm border border-[#CBB994] bg-[#FCFDFC] p-8 text-center sm:p-12">
          <h1 className="font-serif text-4xl">Memórias de Neidy &amp; José</h1>
          <p className="mt-5 leading-relaxed">O acesso individual está em preparação. Os convidados autorizados terão 14 dias para enviar memórias após a abertura.</p>
          <p className="mt-4 leading-relaxed">O álbum fica reservado aos anfitriões e operadores autorizados. A retenção é de 90 dias após o encerramento. A utilização comercial exige consentimento separado.</p>
        </section>
      </main>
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

