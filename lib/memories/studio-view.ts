import { createHash } from "node:crypto";
import type { AdminMemoryPhotoRow, MemoriesStatusCounts, ModerationStatus } from "@lib/db/types";

type StudioRecipient = {
  participantId: string;
  role: "guest" | "host";
};

type StudioView = {
  status: ModerationStatus;
  page: number;
  pageSize: number;
  counts?: MemoriesStatusCounts;
  rows?: AdminMemoryPhotoRow[];
  review?: AdminMemoryPhotoRow & { identity: string };
  reviewUnavailable?: boolean;
  notice?: string | null;
  error?: boolean;
  fixture?: boolean;
  credentialRecipients?: readonly StudioRecipient[];
};

const tabs = [
  ["pending", "Pendentes", "Pendente"],
  ["approved", "Aprovadas", "Aprovada"],
  ["rejected", "Rejeitadas", "Rejeitada ou ocultada"],
] as const;


const feedbackScript = `(() => {
  const feedback = document.getElementById("studio-feedback");
  const approve = document.querySelector('button[value="approve"]');
  const media = document.querySelector(".preview :is(img,video)");
  if (media && feedback) {
    const ready = () => {
      feedback.textContent = "";
      if (approve) approve.disabled = false;
    };
    const failed = () => {
      feedback.textContent = "Não foi possível pré-visualizar este ficheiro neste browser.";
      if (approve) approve.disabled = true;
    };
    if (media instanceof HTMLImageElement && media.complete) {
      if (media.naturalWidth) ready(); else failed();
    } else if (media instanceof HTMLVideoElement && media.error) {
      failed();
    } else if (media instanceof HTMLVideoElement && media.readyState >= 1) {
      ready();
    } else {
      media.addEventListener(media instanceof HTMLVideoElement ? "loadedmetadata" : "load", ready, { once: true });
    }
    media.addEventListener("error", failed, { once: true });
  }
  document.querySelector("#review form")?.addEventListener("submit", () => {
    if (feedback) feedback.textContent = "A guardar a decisão…";
  });
  const credSelect = document.getElementById("cred-recipient-select");
  const credInput = document.getElementById("cred-participant-id");
  const credForm = document.getElementById("credentials-form");
  const credResult = document.getElementById("credential-result");
  if (credSelect instanceof HTMLSelectElement && credInput instanceof HTMLInputElement) {
    credSelect.addEventListener("change", () => {
      if (credSelect.value) credInput.value = credSelect.value;
    });
  }
  if (credForm instanceof HTMLFormElement && credResult && credInput instanceof HTMLInputElement) {
    const runCredentialAction = async (operation) => {
      const participantId = credInput.value.trim();
      if (!participantId) {
        credResult.textContent = "Indique o UUID do participante.";
        return;
      }
      credResult.textContent = "A processar operação…";
      try {
        const res = await fetch("?slug=neidyejosewedding&credential=" + encodeURIComponent(operation), {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ participantId }),
        });
        const data = await res.json().catch(() => null);
        credResult.textContent = "";
        if (res.ok && data?.success) {
          const msg = document.createElement("p");
          if (data.token) {
            msg.textContent = "Credencial emitida (apresentada uma única vez — entregue por canal verificado):";
            const box = document.createElement("input");
            box.type = "text";
            box.readOnly = true;
            box.value = data.token;
            box.className = "cred-token";
            box.setAttribute("aria-label", "Credencial gerada");
            const copy = document.createElement("button");
            copy.type = "button";
            copy.className = "button outline";
            copy.textContent = "Copiar credencial";
            copy.addEventListener("click", () => {
              navigator.clipboard?.writeText(data.token).then(() => { copy.textContent = "Copiada"; }).catch(() => {});
            });
            credResult.append(msg, box, copy);
          } else {
            msg.textContent = "Acesso individual revogado e sessão invalidada.";
            credResult.append(msg);
          }
          return;
        }
        credResult.textContent = res.status === 409
          ? "Já existe uma credencial activa para este participante. Utilize Reemitir para substituir."
          : res.status === 403
            ? "Operação recusada: operador ou destinatário fora da lista autorizada."
            : res.status === 400
              ? "Identificador inválido. Introduza um UUID válido."
              : (data?.error || "Serviço indisponível para gestão de credenciais.");
      } catch {
        credResult.textContent = "Erro de ligação ao executar a operação.";
      }
    };
    credForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const submitter = event.submitter;
      const op = submitter instanceof HTMLButtonElement ? submitter.dataset.credentialOp || "issue" : "issue";
      void runCredentialAction(op);
    });
  }
})();`;
const feedbackHash = createHash("sha256").update(feedbackScript).digest("base64");

const notices: Record<string, string> = {
  approve: "Memória aprovada. Já pode aparecer na galeria do evento.",
  reject: "Memória rejeitada.",
  hide: "Memória ocultada. Pedidos novos da galeria deixam de a listar.",
  changed: "A memória mudou ou deixou de estar disponível. Volte a abrir a revisão.",
  unavailable: "Não foi possível guardar a decisão. Confirme o estado na fila antes de tentar novamente.",
  unbound: "Esta memória anterior não tem uma identidade verificável e não pode ser aprovada.",
};

const dateFormat = new Intl.DateTimeFormat("pt-PT", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Maputo",
});

function escapeHtml(value: string | number | null | undefined) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char] ?? char);
}

export function studioUrl(status: ModerationStatus, page: number, options?: Record<string, string>) {
  return "?" + new URLSearchParams({ status, page: String(page), ...options }).toString();
}

export function studioHeaders(contentType: string) {
  return new Headers({
    "Content-Type": contentType,
    "Cache-Control": "private, no-store, max-age=0",
    "Content-Security-Policy": `default-src 'none'; style-src 'unsafe-inline'; script-src 'sha256-${feedbackHash}'; connect-src 'self'; img-src 'self'; media-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'`,
    "Cross-Origin-Resource-Policy": "same-origin",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  });
}

function renderRow(row: AdminMemoryPhotoRow, status: ModerationStatus, page: number) {
  const video = row.content_type.startsWith("video/");
  const date = new Date(row.created_at);
  const when = Number.isFinite(+date) ? dateFormat.format(date) : "Data indisponível";
  return `<article class="memory">
    <div><p class="primary">${escapeHtml(row.original_filename)}</p>
    <p class="secondary">${video ? "Vídeo" : "Fotografia"} · ${escapeHtml(when)}</p>
    ${row.caption ? `<p class="caption">${escapeHtml(row.caption)}</p>` : ""}</div>
    <a class="button outline" href="${escapeHtml(studioUrl(status, page, { review: row.id }))}#review">Rever <span class="sr-only">${escapeHtml(row.original_filename)}</span></a>
  </article>`;
}

function renderReview(view: StudioView) {
  const row = view.review;
  if (!row) {
    return view.reviewUnavailable ? '<p class="notice" role="alert">A memória seleccionada está indisponível.</p>' : "";
  }

  const video = row.content_type.startsWith("video/");
  const source = escapeHtml(studioUrl(view.status, view.page, { preview: row.id, identity: row.identity }));
  const immutable = row.identity !== "legacy";
  const preview = view.fixture
    ? `<p class="fixture-media">${video ? "Vídeo" : "Fotografia"} de demonstração</p>`
    : immutable
      ? video
        ? `<video controls preload="metadata" playsinline src="${source}">Este browser não suporta a reprodução do vídeo.</video>`
        : `<img src="${source}" alt="Memória em revisão" decoding="async">`
      : '<p class="fixture-media">Pré-visualização indisponível para esta memória anterior.</p>';
  const filename = escapeHtml(row.original_filename);
  const recordStatus = tabs.find(([status]) => status === row.moderation_status)?.[2] ?? "";
  const actionButton = (action: string, text: string, blocked = false) =>
    `<button type="submit" class="button${action === "approve" ? "" : " outline"}" name="action" value="${action}"${blocked || view.fixture ? " disabled" : ""}${action !== "approve" ? " formnovalidate" : ""}>${text}</button>`;

  return `<section id="review" class="review" aria-labelledby="review-title">
    <div class="section-head">
      <div><h2 id="review-title">${filename}</h2><p class="secondary">${recordStatus}</p></div>
      <a class="button outline" href="${escapeHtml(studioUrl(view.status, view.page))}">Fechar revisão</a>
    </div>
    <div class="preview">${preview}</div>
    <p class="feedback" id="studio-feedback" role="status">${!view.fixture && immutable ? "A carregar a pré-visualização…" : ""}</p>
    ${!immutable && row.moderation_status === "pending" ? '<p class="notice" role="status">Esta memória não tem uma identidade verificável. A aprovação está indisponível.</p>' : ""}
    ${row.moderation_status === "rejected" ? "" : `
      <form method="post" action="${escapeHtml(studioUrl(view.status, view.page))}">
        <input type="hidden" name="id" value="${escapeHtml(row.id)}">
        <input type="hidden" name="identity" value="${escapeHtml(row.identity)}">
        ${row.moderation_status === "pending" && immutable ? `
          <label class="confirm"><input type="checkbox" name="reviewed" value="yes" required${view.fixture ? " disabled" : ""}> Confirmei a memória nesta pré-visualização.</label>` : ""}
        <div class="actions">
        ${row.moderation_status === "pending"
          ? actionButton("approve", "Aprovar", true) + actionButton("reject", "Rejeitar")
          : actionButton("hide", "Ocultar da galeria")}
        </div>
      </form>`}
  </section>`;
}

function renderCredentials(view: StudioView) {
  if (view.fixture) return "";
  const recipients = view.credentialRecipients ?? [];
  const options = recipients
    .map((r) => `<option value="${escapeHtml(r.participantId)}">${escapeHtml(r.participantId)} (${r.role === "host" ? "Anfitrião" : "Convidado"})</option>`)
    .join("");
  const defaultValue = recipients[0]?.participantId ?? "";

  return `<section id="credentials" class="review" aria-labelledby="credentials-title">
    <div class="section-head">
      <div><h2 id="credentials-title">Credenciais Individuais · Edição Privada</h2><p class="secondary">Emissão, substituição e revogação autenticadas pela sessão administrativa Core.</p></div>
    </div>
    <form id="credentials-form" method="post" action="?slug=neidyejosewedding&amp;credential=issue" class="cred-form">
      ${recipients.length > 0 ? `<label class="cred-field">Destinatário autorizado<select id="cred-recipient-select">${options}</select></label>` : ""}
      <label class="cred-field">UUID do participante<input id="cred-participant-id" name="participantId" type="text" value="${escapeHtml(defaultValue)}" required pattern="[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}" placeholder="00000000-0000-4000-8000-000000000000"></label>
      <div class="actions">
        <button type="submit" class="button" data-credential-op="issue">Emitir credencial</button>
        <button type="submit" class="button outline" data-credential-op="reissue" formaction="?slug=neidyejosewedding&amp;credential=reissue">Reemitir</button>
        <button type="submit" class="button outline" data-credential-op="revoke" formaction="?slug=neidyejosewedding&amp;credential=revoke">Revogar acesso</button>
      </div>
    </form>
    <div id="credential-result" class="notice cred-result" role="status" aria-live="polite"></div>
  </section>`;
}

export function renderStudio(view: StudioView) {
  const tabLinks = tabs.map(([status, label]) => `
    <a href="${studioUrl(status, 1)}"${status === view.status ? ' aria-current="page"' : ""}>
      <strong>${view.counts?.[status] ?? "–"}</strong> ${label}
    </a>`).join("");
  const totalPages = Math.max(1, Math.ceil((view.counts?.[view.status] ?? 0) / view.pageSize));
  const message = view.notice && Object.hasOwn(notices, view.notice) ? notices[view.notice] : null;

  return `<!doctype html>
<html lang="pt-MZ"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Moderação de memórias · Neidy &amp; José</title>
<style>
:root{color-scheme:light;font-family:system-ui,sans-serif;color:#202b24;background:#f6f5ee;font-size:16px}
*{box-sizing:border-box}body{margin:0;min-height:100vh}a{color:inherit}
main{max-width:58rem;margin:auto;padding:2.3rem 1.15rem 4rem}
header{padding-block:1rem 2rem;border-bottom:1px solid #bfc8bb}
.event{color:#415d4c;font-size:1rem;margin:0;font-weight:650}
h1,h2{font-family:Georgia,serif;font-weight:400;overflow-wrap:anywhere}
h1{font-size:clamp(2.1rem,6vw,3.9rem);line-height:1.05;margin:.45rem 0 0}
h2{font-size:clamp(1.3rem,3vw,1.9rem);margin:0}
nav.filters{display:flex;border-bottom:1px solid #bfc8bb}
.filters a{flex:1;display:grid;align-content:center;justify-items:center;gap:.15rem;min-height:4.5rem;text-decoration:none;text-align:center;font-size:.85rem;color:#415247;border-bottom:3px solid transparent}
.filters a[aria-current=page]{border-color:#2b543d;background:#e5ebdf;color:#263f2f}
.filters strong{font-size:1.4rem;color:#263f2f;font-variant-numeric:tabular-nums}
.memory,.section-head,.pagination{display:flex;justify-content:space-between;gap:.75rem;align-items:center}
.memory{padding:.95rem 0;border-bottom:1px solid #d5dbd0}
.memory p{margin:.15rem 0;overflow-wrap:anywhere}
.primary{font-weight:650}.secondary,.caption{color:#495a50;font-size:.9rem}
.button{display:inline-flex;min-height:2.75rem;align-items:center;justify-content:center;padding:.4rem .85rem;border:1px solid #254632;border-radius:.2rem;background:#254632;color:white;text-decoration:none;font:inherit;font-weight:650;cursor:pointer;text-align:center}
.outline{background:transparent;color:#254632}.button:hover{background:#1b3626;color:white}
button:disabled{opacity:.55;cursor:default}:focus-visible{outline:3px solid #80511d;outline-offset:3px}
.review{border:1px solid #bfc8bb;background:#fdfdf9;padding:1rem;margin-top:1rem}
.preview{background:#e3e9df;margin-block:.75rem;min-height:6.5rem;display:grid;place-items:center;overflow:hidden}
.preview :is(img,video){display:block;max-width:100%;max-height:60vh;margin:auto}
.preview video{width:100%}.fixture-media{color:#354e40;text-align:center;padding:1.3rem}
.confirm{display:flex;align-items:center;gap:.45rem;min-height:2.75rem}.confirm input{width:1.2rem;height:1.2rem}
.actions,.pagination{display:flex;flex-wrap:wrap;gap:.65rem;margin-top:.8rem}
.notice,.empty{color:#343e35;background:#eaeee5;padding:.85rem 1rem;line-height:1.5}
.cred-form{display:grid;gap:.75rem;margin-top:.85rem}.cred-field{display:grid;gap:.3rem;font-size:.9rem;font-weight:600}
.cred-field :is(input,select){padding:.55rem .65rem;border:1px solid #8a9586;background:#fff;font:inherit;font-weight:400;max-width:100%}
.cred-result:empty{display:none}.cred-result{margin-top:.85rem;display:grid;gap:.5rem}.cred-token{padding:.5rem .65rem;border:1px solid #254632;background:#fff;font-family:monospace;font-size:.85rem;width:100%}
.feedback:empty{display:none}.feedback{font-size:.9rem;color:#415247}.sr-only{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media(max-width:32rem){main{padding-top:1.3rem}.section-head{flex-wrap:wrap}.memory .button{min-width:4.1rem}.notice{padding:.65rem}.pagination{justify-content:flex-start}}
</style></head>
<body><main>
  <header><p class="event">Neidy &amp; José · 5 de Dezembro de 2026</p><h1>Moderação de memórias</h1></header>
  ${view.fixture ? '<p class="notice" role="status">Revisão visual local com dados sintéticos. As decisões estão desactivadas.</p>' : ""}
  ${view.error ? `<p class="notice" role="alert">Não foi possível carregar a fila de moderação.</p><a class="button outline" href="${studioUrl(view.status, view.page)}">Tentar novamente</a>` : `
    <nav class="filters" aria-label="Estado das memórias">${tabLinks}</nav>
    ${message ? `<p class="notice" role="status">${message}</p>` : ""}
    ${renderReview(view)}
    ${renderCredentials(view)}
    <section aria-label="Fila de moderação">
      ${view.rows?.length ? view.rows.map((row) => renderRow(row, view.status, view.page)).join("") : '<p class="empty">Não existem memórias neste estado para esta página.</p>'}
    </section>
    ${view.page > 1 || totalPages > 1 ? `
      <nav class="pagination" aria-label="Páginas de memórias">
        ${view.page > 1 ? `<a class="button outline" href="${studioUrl(view.status, view.page - 1)}">Anterior</a>` : ""}
        <span>Página ${view.page}${view.page <= totalPages ? ` de ${totalPages}` : ""}</span>
        ${view.page < totalPages ? `<a class="button outline" href="${studioUrl(view.status, view.page + 1)}">Seguinte</a>` : ""}
      </nav>` : ""}
  `}
</main><script>${feedbackScript}</script></body></html>`;
}
