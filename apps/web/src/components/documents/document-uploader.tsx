"use client";

import React, { useState } from "react";
import { ExternalLink, FileText, Paperclip, Trash2 } from "lucide-react";
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_SIZE_BYTES,
  type HealthDocument,
  type RelatedDocumentCollection
} from "@saude-familiar/core";
import { useApp } from "@/lib/app-context";

interface DocumentUploaderProps {
  relatedCollection: RelatedDocumentCollection;
  relatedId: string;
  documents: HealthDocument[];
  onChanged: () => Promise<void> | void;
}

export function DocumentUploader({
  relatedCollection,
  relatedId,
  documents,
  onChanged
}: DocumentUploaderProps) {
  const { user, repository, activeFamily, activeProfile } = useApp();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const attached = documents.filter(
    (d) => d.relatedCollection === relatedCollection && d.relatedId === relatedId
  );

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user || !activeFamily || !activeProfile) return;
    setError(null);

    if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
      setError("Arquivo excede o limite de 10 MB.");
      return;
    }
    if (!(ALLOWED_DOCUMENT_MIME_TYPES as readonly string[]).includes(file.type)) {
      setError("Formato inválido. Utilize PDF, JPG, PNG ou WebP.");
      return;
    }

    setUploading(true);
    try {
      await repository.uploadDocument(activeFamily.id, {
        profileId: activeProfile.id,
        relatedCollection,
        relatedId,
        file,
        fileName: file.name,
        mimeType: file.type as HealthDocument["mimeType"],
        sizeBytes: file.size,
        uploadedBy: user.uid
      });
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao anexar arquivo.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2 pt-2">
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <Paperclip className="h-3.5 w-3.5 text-teal-600" />
          {uploading ? "Enviando..." : "Anexar PDF/Imagem"}
          <input
            type="file"
            accept=".pdf,image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
        <span className="text-[11px] text-slate-400">Máx. 10 MB (privado)</span>
      </div>

      {error && <p className="text-xs text-rose-600">{error}</p>}

      {attached.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {attached.map((doc) => (
            <div
              key={doc.id}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <FileText className="h-3.5 w-3.5 text-teal-600" />
              <span className="max-w-[180px] truncate">{doc.fileName}</span>
              {doc.downloadUrl && (
                <a
                  href={doc.downloadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-teal-700 hover:underline dark:text-teal-400"
                  title="Abrir documento"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={async () => {
                  if (!user || !activeFamily) return;
                  await repository.deleteDocument(activeFamily.id, doc.id, user.uid);
                  await onChanged();
                }}
                className="text-slate-400 hover:text-rose-600"
                title="Remover anexo"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
