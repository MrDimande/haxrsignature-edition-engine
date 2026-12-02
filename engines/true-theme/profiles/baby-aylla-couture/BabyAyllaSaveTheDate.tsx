"use client";

import { BABY_AYLLA_EVENT } from "@lib/aylla/event-details";
import { buildAyllaGoogleCalendarUrl, buildAyllaIcs } from "@lib/aylla/calendar";
import { motion } from "motion/react";
import { BabyAyllaCountdown } from "./BabyAyllaCountdown";
import { CoutureBow, CoutureReveal, PearlTransition } from "./BabyAyllaCouture";
import styles from "./BabyAyllaCelebration.module.css";

export function BabyAyllaSaveTheDate() {
  const { eventDateIso, eventDateFormatted, time, venue } = BABY_AYLLA_EVENT;
  const eventDate = new Date(`${eventDateIso}T00:00:00Z`);
  const year = eventDate.getUTCFullYear();
  const month = eventDate.getUTCMonth();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const startDayOffset = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const googleCalendarUrl = buildAyllaGoogleCalendarUrl();

  const handleDownloadIcs = () => {
    const icsContent = buildAyllaIcs();

    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `baby-aylla-${eventDateIso}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section id="data" aria-labelledby="aylla-date-title" className={`${styles.section} ${styles.dateSection}`}>
      <header className={styles.sectionHeader}>
        <p className={`aylla-font-calligraphy ${styles.scriptLead}`}>Save the Date</p>
        <h2 id="aylla-date-title" className={`aylla-font-serif ${styles.sectionTitle}`}>Guarda este dia.</h2>
        <p className={`aylla-font-serif ${styles.sectionLead}`}>Um dia para celebrar a alegria que a Aylla trouxe às nossas vidas.</p>
      </header>
      <CoutureReveal className={styles.calendarSheet}>
        <span aria-hidden="true" className={styles.bookmark} />
        <CoutureBow placement="calendar" />
        <div className={`aylla-font-serif ${styles.dateDisplay}`}>
          <span className={styles.dateDay}>{BABY_AYLLA_EVENT.editorial.saveTheDateDay}</span>
          <div>
            <time dateTime={BABY_AYLLA_EVENT.eventDateIso} className={styles.dateMonth}>{BABY_AYLLA_EVENT.editorial.saveTheDateMonth.toLocaleLowerCase("pt")}</time>
            <span className={styles.dateYear}>{BABY_AYLLA_EVENT.editorial.saveTheDateYear}</span>
          </div>
        </div>
        <p className={`aylla-font-serif ${styles.weekday}`}>{BABY_AYLLA_EVENT.eventDayOfWeek}</p>
        <table data-ceremonial-calendar className={styles.calendar} aria-label={`Calendário da celebração, ${eventDateFormatted}`}>
          <thead><tr>{["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map(day => <th key={day} scope="col">{day}</th>)}</tr></thead>
          <tbody>
            {Array.from({ length: Math.ceil((startDayOffset + daysInMonth) / 7) }, (_, week) => (
              <tr key={week}>{Array.from({ length: 7 }, (_, weekday) => {
                const day = week * 7 + weekday - startDayOffset + 1;
                if (day < 1 || day > daysInMonth) return <td key={weekday} />;
                const selected = day === eventDate.getUTCDate();
                return <td key={weekday} data-day={day} aria-label={selected ? `${eventDateFormatted}, data da celebração` : undefined}>
                  <span className={selected ? styles.selectedDay : undefined}>
                    {selected && (
                      <motion.i
                        aria-hidden="true"
                        className={styles.calendarDayRibbon}
                        initial={{ scaleY: 0.25 }}
                        whileInView={{ scaleY: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                      />
                    )}
                    {day}
                  </span>
                </td>;
              })}</tr>
            ))}
          </tbody>
        </table>
        <BabyAyllaCountdown />
        {time.isConfirmed || venue.isConfirmed ? (
          <div className={`aylla-font-serif ${styles.datePractical}`}>
            {time.isConfirmed && <time dateTime={time.startIso}>{time.display}</time>}
            {time.isConfirmed && venue.isConfirmed && <span aria-hidden="true">·</span>}
            {venue.isConfirmed && <span>{venue.name}, Maputo</span>}
          </div>
        ) : null}
        <div className={styles.calendarActions}>
          <a href={googleCalendarUrl} target="_blank" rel="noopener noreferrer" className={styles.textAction}>Google Calendar <span aria-hidden="true">↗</span></a>
          <button type="button" onClick={handleDownloadIcs} className={styles.textAction}>Apple / Outlook <span aria-hidden="true">↓</span></button>
          {venue.isConfirmed && venue.mapsUrl && <a href={venue.mapsUrl} target="_blank" rel="noopener noreferrer" className={styles.textAction}>Abrir localização <span aria-hidden="true">↗</span></a>}
        </div>
      </CoutureReveal>
      <PearlTransition />
    </section>
  );
}
