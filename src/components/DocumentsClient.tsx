"use client";

import { useEffect, useRef, useState } from "react";
import { DOCUMENT_META } from "@/data/fixtures";
import { cleanNumber, requiresExpiry, requiresNumber, validateDocumentNumber } from "@/lib/validation";
import { formatBytes, formatDate } from "@/lib/format";
import { Icon, type IconName } from "@/components/Icon";
import type { DocumentType, StoredDocument } from "@/lib/types";

const TYPES: DocumentType[] = ["aadhaar", "pan", "passport", "visa", "bank", "selfie"];

const typeIcon: Record<DocumentType, IconName> = {
  aadhaar: "idcard",
  pan: "file",
  passport: "shield",
  visa: "globe",
  bank: "file",
  selfie: "camera",
};

type Status = "loading" | "ready" | "error";

export function DocumentsClient() {
  const [docs, setDocs] = useState<StoredDocument[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [attempt, setAttempt] = useState(0);

  const [type, setType] = useState<DocumentType>("aadhaar");
  const [holder, setHolder] = useState("");
  const [number, setNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [listError, setListError] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const todayIso = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");

    fetch("/api/documents", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Request failed");
        return response.json();
      })
      .then((data: { documents?: StoredDocument[] }) => {
        setDocs(data.documents ?? []);
        setStatus("ready");
      })
      .catch((error: Error) => {
        if (error.name !== "AbortError") setStatus("error");
      });

    return () => controller.abort();
  }, [attempt]);

  useEffect(() => () => streamRef.current?.getTracks().forEach((track) => track.stop()), []);

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOn(false);
  }

  async function startCamera() {
    setCameraError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOn(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setCameraError("Camera permission was blocked. Allow it in the browser, or attach a photo instead.");
    }
  }

  function capturePhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) {
      setCameraError("The camera is still starting. Try again in a second.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError("Could not capture the photo. Try again.");
          return;
        }
        pickFile(new File([blob], `selfie-${Date.now()}.jpg`, { type: "image/jpeg" }));
        stopCamera();
      },
      "image/jpeg",
      0.85,
    );
  }

  function pickFile(next: File | null) {
    setSuccess("");
    if (!next) {
      setFile(null);
      return;
    }
    if (!["application/pdf", "image/jpeg", "image/png"].includes(next.type)) {
      setFile(null);
      setErrors((current) => ({ ...current, file: "Only PDF, JPG or PNG files are accepted." }));
      return;
    }
    if (next.size > 4 * 1024 * 1024) {
      setFile(null);
      setErrors((current) => ({ ...current, file: "Keep the file under 4 MB." }));
      return;
    }
    setErrors((current) => {
      const nextErrors = { ...current };
      delete nextErrors.file;
      return nextErrors;
    });
    setFile(next);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setSuccess("");

    const nextErrors: Record<string, string> = {};
    if (holder.trim().length < 2) nextErrors.holder = "Enter the name printed on the document.";
    const numberError = validateDocumentNumber(type, number);
    if (numberError) nextErrors.number = numberError;
    if (requiresExpiry(type)) {
      if (!expiry) nextErrors.expiry = "Expiry date is required for this document.";
      else if (expiry < todayIso) nextErrors.expiry = "This document has expired.";
    }
    if (!file) nextErrors.file = "Attach a PDF, JPG or PNG scan.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setUploading(true);
    try {
      const body = new FormData();
      body.append("type", type);
      body.append("holder", holder.trim());
      body.append("number", cleanNumber(number));
      body.append("expiry", expiry);
      if (file) body.append("file", file);

      const response = await fetch("/api/documents", { method: "POST", body });
      const data = (await response.json()) as {
        document?: StoredDocument;
        error?: string;
        fields?: Record<string, string>;
      };

      if (!response.ok || !data.document) {
        setFormError(data.error ?? "The document could not be saved.");
        if (data.fields) setErrors((current) => ({ ...current, ...data.fields }));
        return;
      }

      setDocs((current) => [data.document as StoredDocument, ...current]);
      setSuccess(`${DOCUMENT_META[type].name} saved to the vault — it is now in review.`);
      setHolder("");
      setNumber("");
      setExpiry("");
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch {
      setFormError("Network problem — check your connection and try again.");
    } finally {
      setUploading(false);
    }
  }

  async function removeDoc(doc: StoredDocument) {
    const confirmed = window.confirm(
      `Remove ${DOCUMENT_META[doc.type].name} for ${doc.holder} from the vault?`,
    );
    if (!confirmed) return;

    setListError("");
    setRemoving(doc.id);
    try {
      const response = await fetch(`/api/documents/${doc.id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setListError(data.error ?? "Could not remove that document.");
        return;
      }
      setDocs((current) => current.filter((item) => item.id !== doc.id));
    } catch {
      setListError("Network problem — the document was not removed.");
    } finally {
      setRemoving(null);
    }
  }

  return (
    <div className="doc-layout">
      <form className="form-card" onSubmit={handleSubmit} noValidate>
        <h2>Add a document</h2>
        <p className="hint">
          One file per traveller. Numbers are masked once saved and never shown in full again.
        </p>

        <div className="doc-types" role="group" aria-label="Document type">
          {TYPES.map((item) => (
            <button
              key={item}
              type="button"
              className="doc-type"
              aria-pressed={type === item}
              onClick={() => {
                stopCamera();
                setType(item);
                setNumber("");
                setExpiry("");
                setErrors({});
                setFormError("");
                setSuccess("");
              }}
            >
              <Icon name={typeIcon[item]} size={20} />
              {DOCUMENT_META[item].name}
            </button>
          ))}
        </div>

        {formError ? (
          <div className="form-alert form-alert--error" role="alert">
            <Icon name="alert" size={17} />
            <span>{formError}</span>
          </div>
        ) : null}

        {success ? (
          <div className="form-alert form-alert--ok" role="status">
            <Icon name="check" size={17} />
            <span>{success}</span>
          </div>
        ) : null}

        <div className="form-grid">
          <div className="field field--full">
            <label htmlFor="doc-holder">Name on document</label>
            <input
              id="doc-holder"
              value={holder}
              onChange={(event) => {
                setHolder(event.target.value);
                setErrors((current) => ({ ...current, holder: "" }));
              }}
              aria-invalid={Boolean(errors.holder)}
              aria-describedby={errors.holder ? "doc-holder-error" : undefined}
              placeholder="Rohit Sharma"
              autoComplete="name"
            />
            {errors.holder ? (
              <span className="field-error" id="doc-holder-error">
                {errors.holder}
              </span>
            ) : null}
          </div>

          {requiresNumber(type) ? (
            <div className="field field--full">
              <label htmlFor="doc-number">{DOCUMENT_META[type].name} number</label>
              <input
                id="doc-number"
                value={number}
                onChange={(event) => {
                  setNumber(event.target.value);
                  setErrors((current) => ({ ...current, number: "" }));
                }}
                aria-invalid={Boolean(errors.number)}
                aria-describedby={errors.number ? "doc-number-error" : "doc-number-help"}
                placeholder={DOCUMENT_META[type].placeholder}
                inputMode={type === "aadhaar" || type === "bank" ? "numeric" : "text"}
                autoComplete="off"
                spellCheck={false}
              />
              {errors.number ? (
                <span className="field-error" id="doc-number-error">
                  {errors.number}
                </span>
              ) : (
                <span className="field-help" id="doc-number-help">
                  {DOCUMENT_META[type].hint}
                </span>
              )}
            </div>
          ) : null}

          {requiresExpiry(type) ? (
            <div className="field field--full">
              <label htmlFor="doc-expiry">Expiry date</label>
              <input
                id="doc-expiry"
                type="date"
                min={todayIso}
                value={expiry}
                onChange={(event) => {
                  setExpiry(event.target.value);
                  setErrors((current) => ({ ...current, expiry: "" }));
                }}
                aria-invalid={Boolean(errors.expiry)}
                aria-describedby={errors.expiry ? "doc-expiry-error" : undefined}
              />
              {errors.expiry ? (
                <span className="field-error" id="doc-expiry-error">
                  {errors.expiry}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        {type === "selfie" ? (
          <div className="selfie-panel">
            <div className="selfie-panel__head">
              <div>
                <h3>Live selfie</h3>
                <p className="hint">Taken in the browser, in this session. Nothing is recorded until you press Capture.</p>
              </div>
              {cameraOn ? (
                <button type="button" className="btn btn--ghost btn--sm" onClick={stopCamera}>
                  Stop camera
                </button>
              ) : (
                <button type="button" className="btn btn--gold btn--sm" onClick={startCamera}>
                  <Icon name="camera" size={16} /> Open camera
                </button>
              )}
            </div>
            {cameraOn ? (
              <div className="selfie-stage">
                <video ref={videoRef} playsInline muted aria-label="Live camera preview" />
                <button type="button" className="btn btn--gold" onClick={capturePhoto}>
                  Capture photo
                </button>
              </div>
            ) : null}
            {cameraError ? (
              <p className="field-error" role="alert">
                {cameraError}
              </p>
            ) : null}
          </div>
        ) : null}

        <label
          className={`dropzone ${dragging ? "is-drag" : ""}`}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            pickFile(event.dataTransfer.files?.[0] ?? null);
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
            aria-describedby={errors.file ? "doc-file-error" : "doc-file-help"}
          />
          <span className="ico">
            <Icon name="upload" size={20} />
          </span>
          <strong>{file ? "Replace the scan" : "Drop the scan here, or browse"}</strong>
          <span id="doc-file-help">PDF, JPG or PNG · up to 4 MB</span>
        </label>
        {errors.file ? (
          <span className="field-error" id="doc-file-error" role="alert">
            {errors.file}
          </span>
        ) : null}

        {file ? (
          <p className="file-picked">
            <Icon name="file" size={15} />
            {file.name} · {formatBytes(file.size)}
          </p>
        ) : null}

        <button
          type="submit"
          className="btn btn--primary"
          style={{ width: "100%", marginTop: "var(--s-5)" }}
          disabled={uploading}
        >
          {uploading ? "Saving document…" : "Save to vault"}
          {uploading ? null : <Icon name="arrow" size={17} />}
        </button>

        <div className="privacy-note">
          <Icon name="alert" size={17} />
          <span>
            <strong>Preview build.</strong> Files are stored on this local server and are not encrypted or
            tied to a signed-in account yet. Connect sign-in and encrypted storage before uploading real
            Aadhaar, PAN, passport or visa files.
          </span>
        </div>
      </form>

      <section aria-labelledby="vault-heading">
        <div className="vault-list-head">
          <h2 id="vault-heading">The vault</h2>
          <span className="vault-count">
            {status === "ready" ? `${docs.length} ${docs.length === 1 ? "file" : "files"}` : "—"}
          </span>
        </div>

        <ul className="doc-checks" style={{ marginBottom: "var(--s-4)" }}>
          <li>
            <Icon name="check" size={15} />
            Aadhaar for hill permits, PAN for GST invoices, passport and visa for international trips.
          </li>
          <li>
            <Icon name="check" size={15} />
            Numbers show only the last four digits once saved.
          </li>
        </ul>

        {listError ? (
          <div className="form-alert form-alert--error" role="alert">
            <Icon name="alert" size={17} />
            <span>{listError}</span>
          </div>
        ) : null}

        {status === "loading" ? (
          <div className="doc-list" aria-hidden="true">
            {[0, 1, 2].map((item) => (
              <div className="sk" key={item} style={{ height: 78, borderRadius: "var(--r-md)" }} />
            ))}
          </div>
        ) : null}

        {status === "error" ? (
          <div className="state-box error-state" role="alert">
            <span className="ico">
              <Icon name="alert" size={22} />
            </span>
            <h3>The vault did not load</h3>
            <p>Your saved documents could not be fetched. Try again in a moment.</p>
            <button type="button" className="btn btn--dark" onClick={() => setAttempt((value) => value + 1)}>
              Try again
            </button>
          </div>
        ) : null}

        {status === "ready" && docs.length === 0 ? (
          <div className="doc-empty">
            <span className="ico">
              <Icon name="shield" size={24} />
            </span>
            <h3>No documents yet</h3>
            <p>
              Start with Aadhaar for the lead traveller. It takes a minute and every future booking can
              reuse it.
            </p>
          </div>
        ) : null}

        {status === "ready" && docs.length > 0 ? (
          <ul className="doc-list">
            {docs.map((doc) => (
              <li className="doc-item" key={doc.id}>
                <span className="ico">
                  <Icon name={typeIcon[doc.type]} size={19} />
                </span>
                <div>
                  <h3>
                    {DOCUMENT_META[doc.type].name}
                    <span className={`doc-status ${doc.status === "verified" ? "doc-status--verified" : ""}`}>
                      {doc.status === "verified" ? "Verified" : "In review"}
                    </span>
                  </h3>
                  <p>
                    {doc.holder} · <span className="doc-num">•••• {doc.last4}</span>
                  </p>
                  <p>
                    {doc.fileName} · {formatBytes(doc.size)} · {formatDate(doc.createdAt)}
                    {doc.expiry ? ` · valid to ${formatDate(doc.expiry)}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Remove ${DOCUMENT_META[doc.type].name} for ${doc.holder}`}
                  onClick={() => removeDoc(doc)}
                  disabled={removing === doc.id}
                >
                  <Icon name="trash" size={17} />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
