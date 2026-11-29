"use client";

import React, { useState, useEffect, useRef } from "react";
import { MotionConfig } from "framer-motion";
import "./nataniel-atalia.css";

import { NatanielAtaliaAmbient } from "./NatanielAtaliaAmbient";
import { NatanielAtaliaCoverGate } from "./NatanielAtaliaCoverGate";
import {
  NatanielAtaliaAudioToggle,
  type NatanielAtaliaAudioHandle,
} from "./NatanielAtaliaAudioToggle";
import { NatanielAtaliaFloatingNav } from "./NatanielAtaliaFloatingNav";
import { NatanielAtaliaHero } from "./NatanielAtaliaHero";
import { NatanielAtaliaScripture } from "./NatanielAtaliaScripture";
import { NatanielAtaliaCouple } from "./NatanielAtaliaCouple";
import { NatanielAtaliaEvents } from "./NatanielAtaliaEvents";
import { NatanielAtaliaJourney } from "./NatanielAtaliaJourney";
import { NatanielAtaliaLocation } from "./NatanielAtaliaLocation";
import { NatanielAtaliaCountdown } from "./NatanielAtaliaCountdown";
import { NatanielAtaliaRsvp } from "./NatanielAtaliaRsvp";
import { NatanielAtaliaGifts } from "./NatanielAtaliaGifts";
import { NatanielAtaliaPhotoUpload } from "./NatanielAtaliaPhotoUpload";
import { NatanielAtaliaFooter } from "./NatanielAtaliaFooter";
import { NATANIEL_ATALIA_COUPLE } from "@lib/nataniel-atalia-wedding/event-details";

export function NatanielAtaliaExperience() {
  const [isCoverOpen, setIsCoverOpen] = useState(true);
  const audioHandleRef = useRef<NatanielAtaliaAudioHandle>(null);

  const handleOpenInvite = () => {
    setIsCoverOpen(false);
    void audioHandleRef.current?.playOnUserGesture();
  };

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash) {
      setIsCoverOpen(false);
    }
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="nataniel-atalia-experience-root relative w-full overflow-x-hidden min-h-screen text-[#29343D] bg-[#F7F2EA]"
        style={{
          fontFamily: "'Montserrat', sans-serif",
        }}
        data-render-profile="nataniel-atalia-wedding"
        data-theme-collection="midnight-blue-dusty-rose"
        data-experience-version="v2-single-ceremony"
      >
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Great+Vibes&family=Montserrat:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&display=swap"
          rel="stylesheet"
        />

        {/* 1. Cover Gate — Envelope Cinematográfico */}
        <NatanielAtaliaCoverGate
          isOpen={isCoverOpen}
          onOpen={handleOpenInvite}
        />

        {/* 2. Floating Audio Toggle */}
        <NatanielAtaliaAudioToggle
          ref={audioHandleRef}
          showToggle={!isCoverOpen}
        />

        {/* 2.1 Floating Navigation Menu */}
        {!isCoverOpen && <NatanielAtaliaFloatingNav />}

        {/* 3. Ambient Visual Effects (GPU silk motes) */}
        <NatanielAtaliaAmbient paused={isCoverOpen} />

        {/* 4. Main Invitation Flow */}
        <div className="nataniel-atalia-flow w-full">
          {/* Segunda Capa / Hero Intro */}
          <NatanielAtaliaHero
            hasEntered={!isCoverOpen}
            onBackToCover={() => setIsCoverOpen(true)}
            showBackToCover={!isCoverOpen}
          />

          {/* Mensagem Cerimonial */}
          <NatanielAtaliaScripture />

          {/* Os Noivos + Pais */}
          <NatanielAtaliaCouple />

          {/* Cerimónia Única: Casamento em Xai-Xai (05 Dez 2026) */}
          <NatanielAtaliaEvents />

          {/* Galeria / Nossa Jornada */}
          <NatanielAtaliaJourney />

          {/* Localização & Mapa Interativo · Xai-Xai */}
          <NatanielAtaliaLocation />

          {/* Contagem Regressiva */}
          <NatanielAtaliaCountdown />

          {/* Confirmação (RSVP), Presentes & Contribuições, Fotos */}
          <section
            className="rsvp-gifts"
            id="rsvp"
            aria-labelledby="rsvp-heading"
          >
            <div className="container">
              <div className="section-title">Confirmação</div>
              <h2 className="script-title" id="rsvp-heading">
                Contamos contigo?
              </h2>
              <p className="lead rsvp-lead">
                A vossa presença é a nossa maior alegria.{" "}
                <strong>{NATANIEL_ATALIA_COUPLE.guestPassNote}</strong>.
              </p>

              <div className="info-grid rsvp-info-grid">
                {/* Coluna Esquerda: Formulário RSVP (Cerimónia Única 05/12/2026) */}
                <NatanielAtaliaRsvp />

                {/* Coluna Direita: Contribuições, Lista de Presentes & Upload de Fotos */}
                <div className="right-column-stack right-column-stack--layout">
                  <NatanielAtaliaGifts />
                  <NatanielAtaliaPhotoUpload />
                </div>
              </div>
            </div>
          </section>

          {/* Rodapé Editorial Midnight Blue & Dusty Rose */}
          <NatanielAtaliaFooter />
        </div>
      </div>
    </MotionConfig>
  );
}
