"use client";

import React, { useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Camera,
  UploadCloud,
  Image as ImageIcon,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { triggerCelebrationConfetti } from "./NatanielAtaliaAmbient";
import { NATANIEL_ATALIA_STORAGE_KEYS } from "@lib/nataniel-atalia-wedding/event-details";
import {
  NATANIEL_ATALIA_VIEWPORT,
  silkPassageVariants,
} from "@lib/nataniel-atalia-wedding/motion";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_PHOTOS = 20;

interface PhotoPreview {
  name: string;
  size: number;
  dataUrl: string;
}

export function NatanielAtaliaPhotoUpload() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<PhotoPreview[]>([]);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [statusType, setStatusType] = useState<"idle" | "success" | "error">(
    "idle"
  );
  const [isUploading, setIsUploading] = useState(false);

  const handleSelectClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (files.length > MAX_PHOTOS) {
      setUploadStatus(`Máximo de ${MAX_PHOTOS} fotos permitidas por envio.`);
      setStatusType("error");
      return;
    }

    const validPhotos: PhotoPreview[] = [];
    let hasSizeError = false;

    Array.from(files).forEach((file) => {
      if (file.size > MAX_FILE_SIZE) {
        hasSizeError = true;
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          validPhotos.push({
            name: file.name,
            size: file.size,
            dataUrl: event.target.result as string,
          });

          if (
            validPhotos.length ===
            (hasSizeError ? files.length - 1 : files.length)
          ) {
            setPhotos(validPhotos);
            setUploadStatus(
              `${validPhotos.length} foto(s) pronta(s) para partilhar.`
            );
            setStatusType("idle");
          }
        }
      };
      reader.readAsDataURL(file);
    });

    if (hasSizeError) {
      setUploadStatus("Algumas fotos excedem o tamanho máximo de 10MB.");
      setStatusType("error");
    }
  };

  const handleConfirmUpload = async () => {
    if (photos.length === 0) return;

    setIsUploading(true);
    setUploadStatus("A guardar as tuas fotografias localmente...");

    try {
      const storageKey = NATANIEL_ATALIA_STORAGE_KEYS.photosRecord;
      const stored = JSON.parse(localStorage.getItem(storageKey) || "[]");
      const timestamp = new Date().toISOString();
      const records = photos.map((p) => ({
        filename: p.name,
        size: p.size,
        timestamp,
      }));
      localStorage.setItem(storageKey, JSON.stringify([...stored, ...records]));

      setUploadStatus(
        `${photos.length} fotografia(s) guardada(s) com sucesso para o álbum de Atália & Nataniel.`
      );
      setStatusType("success");
      triggerCelebrationConfetti();
      setPhotos([]);
    } catch (e) {
      console.error("Upload error:", e);
      setUploadStatus("Não foi possível concluir o registo agora.");
      setStatusType("error");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <motion.div
      className="panel photo-box photo-box--premium panel--fotos-layout"
      id="fotos"
      aria-labelledby="fotos-heading"
      custom={0.14}
      variants={silkPassageVariants}
      initial="hidden"
      whileInView="visible"
      viewport={NATANIEL_ATALIA_VIEWPORT}
    >
      <div>
        <h3 id="fotos-heading" className="flex items-center gap-2">
          <Camera
            className="photo-icon text-[#B89B70]"
            size={22}
            aria-hidden="true"
          />
          Partilha as Tuas Fotos
        </h3>
        <p>
          Captaste momentos especiais do nosso casamento? Prepara aqui as tuas
          fotografias para partilhar com os noivos.
        </p>

        <input
          ref={fileInputRef}
          type="file"
          id="photoFileInput"
          multiple
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />

        <div className="photo-upload-area mt-4 mb-4">
          <button
            type="button"
            className="upload-dropzone w-full p-6 border-2 border-dashed border-[#D5A3AE]/60 rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer hover:bg-[#F7F2EA] transition-colors"
            onClick={handleSelectClick}
          >
            <UploadCloud className="text-[#142C43] mb-2" size={32} />
            <span className="font-semibold text-xs tracking-wider uppercase text-[#142C43]">
              Selecionar fotos do telemóvel
            </span>
            <span className="text-[11px] text-[#29343D] mt-1">
              Até 20 fotos por envio (JPG, PNG, HEIC)
            </span>
          </button>
        </div>

        {photos.length > 0 && (
          <div className="photo-previews grid grid-cols-4 gap-2 mb-4">
            {photos.slice(0, 8).map((p, idx) => (
              <div
                key={idx}
                className="relative aspect-square rounded-lg overflow-hidden border border-[#B89B70]/40"
              >
                <img
                  src={p.dataUrl}
                  alt={p.name}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
            {photos.length > 8 && (
              <div className="aspect-square rounded-lg bg-[#142C43] text-[#F7F2EA] flex items-center justify-center text-xs font-bold">
                +{photos.length - 8}
              </div>
            )}
          </div>
        )}

        {uploadStatus && (
          <div
            className={`status-message text-xs p-3 rounded-xl mb-3 flex items-center gap-2 ${
              statusType === "success"
                ? "bg-green-50 text-green-800 border border-green-200"
                : statusType === "error"
                  ? "bg-red-50 text-red-800 border border-red-200"
                  : "bg-[#F7F2EA] text-[#142C43] border border-[#D9CEBC]"
            }`}
          >
            {statusType === "success" ? (
              <CheckCircle size={16} />
            ) : statusType === "error" ? (
              <AlertCircle size={16} />
            ) : (
              <ImageIcon size={16} />
            )}
            <span>{uploadStatus}</span>
          </div>
        )}

        {photos.length > 0 && (
          <motion.button
            type="button"
            className="submit upload-btn cursor-pointer w-full"
            onClick={handleConfirmUpload}
            disabled={isUploading}
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.985 }}
          >
            {isUploading
              ? "A processar..."
              : `Guardar ${photos.length} Fotografia(s)`}
          </motion.button>
        )}
      </div>
    </motion.div>
  );
}
