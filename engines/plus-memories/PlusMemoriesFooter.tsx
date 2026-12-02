import React from "react";
import Image from "next/image";
import { Globe, Mail } from "lucide-react";
import { HAXR_AUTH } from "@lib/brand/authorship";
import type { MemoriesEventProfile } from "@lib/memories/events/types";

interface PlusMemoriesFooterProps {
  profile: MemoriesEventProfile;
}

export function PlusMemoriesFooter({ profile }: PlusMemoriesFooterProps) {
  const { copy, theme } = profile;
  const currentYear = new Date().getFullYear();

  return (
    <footer
      className="mt-16 pt-12 pb-10 px-6 border-t text-center"
      style={{
        backgroundColor: theme.footerBg,
        borderColor: theme.borderColor,
      }}
    >
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-col items-center justify-center space-y-3">
          <a
            href={HAXR_AUTH.website}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block transition-transform hover:scale-[1.02]"
            aria-label={`${HAXR_AUTH.brand} — site oficial`}
          >
            <div className="relative w-56 h-20 sm:w-72 sm:h-24 mx-auto my-1">
              <Image
                src={HAXR_AUTH.assets.logoHorizontal}
                alt={HAXR_AUTH.brand}
                fill
                sizes="288px"
                className="object-contain object-center"
                unoptimized
                quality={100}
              />
            </div>
          </a>

          <div
            className="w-44 h-px mx-auto"
            style={{ backgroundColor: theme.borderColor }}
            aria-hidden
          />
        </div>

        <div className="space-y-1">
          <p
            className="font-display text-[10px] sm:text-[11px] font-medium tracking-[0.45em] uppercase"
            style={{ color: theme.accentText }}
          >
            {copy.footer.signatureEyebrow}
          </p>
          <p
            className="font-body text-xs sm:text-sm italic max-w-md mx-auto"
            style={{ color: theme.mutedText }}
          >
            &ldquo;{copy.footer.signatureQuote}&rdquo;
          </p>
        </div>

        <div
          className="pt-2 flex flex-wrap items-center justify-center gap-4 text-xs font-display"
          style={{ color: theme.inkText }}
        >
          <a
            href="https://www.haxrsignature.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full plus-memories-btn-outline"
          >
            <Globe className="w-3.5 h-3.5" style={{ color: theme.accentText }} aria-hidden />
            <span>www.haxrsignature.com</span>
          </a>

          <a
            href="https://instagram.com/haxrsignature"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full plus-memories-btn-outline"
          >
            <svg
              className="w-3.5 h-3.5"
              style={{ color: theme.accentText }}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
            </svg>
            <span>@haxrsignature</span>
          </a>

          <a
            href="mailto:hello@haxrsignature.com"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full plus-memories-btn-outline"
          >
            <Mail className="w-3.5 h-3.5" style={{ color: theme.accentText }} aria-hidden />
            <span>hello@haxrsignature.com</span>
          </a>
        </div>

        <div
          className="pt-4 border-t text-[10px] tracking-[0.2em] uppercase space-y-1"
          style={{
            borderColor: theme.borderColor,
            color: theme.mutedText,
          }}
        >
          <p>© {currentYear} HAXR Signature · Todos os direitos reservados.</p>
          <p
            className="text-[9px] font-medium tracking-[0.25em]"
            style={{ color: theme.accentText }}
          >
            {copy.footer.editionBadge}
          </p>
        </div>
      </div>
    </footer>
  );
}
