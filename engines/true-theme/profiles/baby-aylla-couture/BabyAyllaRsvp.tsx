"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { BABY_AYLLA_EVENT } from "@lib/aylla/event-details";
import { resolveBabyAyllaRsvpState } from "@lib/aylla/rsvp-state";
import { submitUniversalRsvp } from "@lib/rsvp/universal-client";
import { useExperience } from "../../context";
import { CoutureReveal } from "./BabyAyllaCouture";
import { BabyAyllaDigitalPass } from "./BabyAyllaDigitalPass";
import styles from "./BabyAyllaCelebration.module.css";

type Confirmation = {
  attending: boolean;
  fullName: string;
  ticket?: { checkinUrl: string; partySize: number };
};

export function BabyAyllaRsvp() {
  const { config } = useExperience();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [attending, setAttending] = useState<"yes" | "no">("yes");
  const [guests, setGuests] = useState("1");
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const confirmationHeading = useRef<HTMLHeadingElement>(null);
  const rsvpState = resolveBabyAyllaRsvpState(
    BABY_AYLLA_EVENT.rsvp.isConfigured,
    config.status
  );

  useEffect(() => {
    if (confirmation) confirmationHeading.current?.focus();
  }, [confirmation]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "sending" || !rsvpState.canSubmit) return;
    setStatus("sending");
    setError("");

    try {
      const result = await submitUniversalRsvp({
        slug: config.slug,
        name,
        email,
        phone,
        attending: attending === "yes",
        guests: attending === "yes" ? Number(guests) : 0,
      });
      if (result.outcome.kind === "error") throw new Error(result.outcome.message);

      const confirmed = result.data.status ? result.data.status === "confirmed" : attending === "yes";
      setConfirmation({
        attending: confirmed,
        fullName: name.trim(),
        ticket: confirmed && result.data.checkinUrl
          ? { checkinUrl: result.data.checkinUrl, partySize: result.data.partySize ?? Number(guests) }
          : undefined,
      });
      setStatus("success");
    } catch (submissionError) {
      setStatus("error");
      setError(submissionError instanceof Error ? submissionError.message : "Não foi possível registar a confirmação.");
    }
  };

  return (
    <section id="rsvp" aria-labelledby="aylla-presence-title" className={`${styles.section} ${styles.rsvpSection}`}>
      <CoutureReveal className={styles.replyCard}>
        <span aria-hidden="true" className={`aylla-font-calligraphy ${styles.embossedA}`}>A</span>
        <p className={`aylla-font-calligraphy ${styles.scriptLead}`}>Um lugar para ti.</p>
        <h2 id="aylla-presence-title" className={`aylla-font-serif ${styles.sectionTitle}`}>A tua presença faz parte<br />deste dia.</h2>
        <p className={`aylla-font-serif ${styles.sectionLead}`}>Será ainda mais especial celebrar contigo.</p>
        {rsvpState.showForm ? (
          confirmation ? (
            <div className={styles.rsvpSuccess}>
              <h3 ref={confirmationHeading} tabIndex={-1} className={`aylla-font-serif ${styles.confirmationTitle}`}>
                {confirmation.attending ? "A tua presença está confirmada." : "Agradecemos por nos avisar."}
              </h3>
              {confirmation.ticket ? (
                <BabyAyllaDigitalPass fullName={confirmation.fullName} partySize={confirmation.ticket.partySize} checkinUrl={confirmation.ticket.checkinUrl} />
              ) : confirmation.attending ? (
                <p className={styles.quietNote}>A confirmação foi registada. O passe de entrada será disponibilizado pela família.</p>
              ) : null}
            </div>
          ) : (
            <>
              {rsvpState.isDraftPreview ? (
                <p className={styles.quietNote} role="status">Pré-visualização do formulário de confirmação. O envio permanece indisponível até à publicação do convite.</p>
              ) : null}
              <form className={styles.rsvpForm} onSubmit={(event) => void submit(event)}>
              <input className={styles.rsvpInput} required value={name} onChange={(event) => setName(event.target.value)} placeholder="Nome completo" autoComplete="name" aria-label="Nome completo" />
              <div className={styles.rsvpGrid}>
                <input className={styles.rsvpInput} type="email" required={rsvpState.canSubmit && !phone.trim()} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email" autoComplete="email" aria-label="Email" />
                <input className={styles.rsvpInput} type="tel" required={rsvpState.canSubmit && !email.trim()} value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Telefone" autoComplete="tel" aria-label="Telefone" />
              </div>
              <p className={styles.quietNote}>
                Indique o seu e-mail se pretender escolher um mimo na Lista de Presentes (o código de confirmação é enviado por e-mail).
              </p>
              <div className={styles.rsvpGrid}>
                <select className={styles.rsvpSelect} value={attending} onChange={(event) => setAttending(event.target.value as "yes" | "no")} aria-label="Presença">
                  <option value="yes">Confirmar presença</option>
                  <option value="no">Não poderei estar presente</option>
                </select>
                {attending === "yes" ? (
                  <select className={styles.rsvpSelect} value={guests} onChange={(event) => setGuests(event.target.value)} aria-label="Número de pessoas">
                    <option value="1">1 pessoa</option>
                    <option value="2">2 pessoas</option>
                  </select>
                ) : <span className={styles.rsvpSpacer} aria-hidden="true" />}
              </div>
              {error ? <p className={styles.rsvpError} role="alert">{error}</p> : null}
              <button className={styles.rsvpSubmit} type="submit" disabled={!rsvpState.canSubmit || status === "sending"}>
                {rsvpState.isDraftPreview ? "Confirmar presença" : status === "sending" ? "A registar…" : "Confirmar presença"}
              </button>
              </form>
            </>
          )
        ) : (
          <div className={styles.availability}>
            <p className={`aylla-font-serif ${styles.availabilityTitle}`}>As confirmações de presença ainda não estão abertas.</p>
            <p className={styles.quietNote}>A família comunicará quando estiverem disponíveis.</p>
          </div>
        )}
      </CoutureReveal>
    </section>
  );
}
