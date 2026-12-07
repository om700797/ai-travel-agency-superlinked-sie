import { NextResponse } from "next/server";
import { listDocuments, saveDocument } from "@/lib/store";
import { cleanNumber, requiresExpiry, validateDocumentNumber } from "@/lib/validation";
import type { DocumentType, StoredDocument } from "@/lib/types";

export const runtime = "nodejs";

const ALLOWED_TYPES = new Set(["application/pdf", "image/jpeg", "image/png"]);
const MAX_BYTES = 4 * 1024 * 1024;

function isDocumentType(value: string): value is DocumentType {
  return ["aadhaar", "pan", "passport", "visa", "bank", "selfie"].includes(value);
}

export async function GET() {
  try {
    const documents = await listDocuments();
    return NextResponse.json({ documents });
  } catch {
    return NextResponse.json({ error: "Could not read the vault." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Send the upload as form data." }, { status: 400 });
  }

  const type = String(form.get("type") ?? "");
  const holder = String(form.get("holder") ?? "").trim();
  const rawNumber = String(form.get("number") ?? "");
  const expiry = String(form.get("expiry") ?? "").trim();
  const file = form.get("file");

  const fields: Record<string, string> = {};

  if (!isDocumentType(type)) {
    return NextResponse.json({ error: "Unknown document type." }, { status: 400 });
  }

  if (holder.length < 2) fields.holder = "Enter the name printed on the document.";

  const numberError = validateDocumentNumber(type, rawNumber);
  if (numberError) fields.number = numberError;

  if (requiresExpiry(type)) {
    if (!expiry) {
      fields.expiry = "Expiry date is required for this document.";
    } else if (Number.isNaN(new Date(expiry).getTime()) || new Date(expiry) < new Date()) {
      fields.expiry = "This document has expired.";
    }
  }

  if (!(file instanceof File) || file.size === 0) {
    fields.file = "Attach a PDF, JPG or PNG scan.";
  } else {
    if (!ALLOWED_TYPES.has(file.type)) fields.file = "Only PDF, JPG or PNG files are accepted.";
    if (file.size > MAX_BYTES) fields.file = "Keep the file under 4 MB.";
  }

  if (Object.keys(fields).length > 0) {
    return NextResponse.json(
      { error: "Please fix the highlighted fields.", fields },
      { status: 422 },
    );
  }

  const uploaded = file as File;
  const cleaned = cleanNumber(rawNumber);
  const id = crypto.randomUUID();

  const doc: StoredDocument = {
    id,
    type,
    holder,
    last4: cleaned.slice(-4) || "live",
    expiry: requiresExpiry(type) ? expiry : null,
    fileName: uploaded.name,
    size: uploaded.size,
    createdAt: new Date().toISOString(),
    status: "in-review",
  };

  try {
    const bytes = new Uint8Array(await uploaded.arrayBuffer());
    await saveDocument(doc, { name: uploaded.name || "document", bytes });
  } catch {
    return NextResponse.json(
      { error: "The file could not be saved. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ document: doc }, { status: 201 });
}
