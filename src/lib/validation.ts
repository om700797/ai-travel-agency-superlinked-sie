import { DOCUMENT_META } from "@/data/fixtures";
import type { DocumentType } from "@/lib/types";

export function cleanNumber(value: string): string {
  return value.replace(/\s|-/g, "").toUpperCase();
}

export function validateDocumentNumber(type: DocumentType, raw: string): string | null {
  if (type === "selfie") return null;
  const number = cleanNumber(raw);
  if (!number) return `${DOCUMENT_META[type].name} number is required.`;

  switch (type) {
    case "aadhaar":
      return /^\d{12}$/.test(number) ? null : "Aadhaar is 12 digits.";
    case "pan":
      return /^[A-Z]{5}\d{4}[A-Z]$/.test(number) ? null : "PAN looks like ABCDE1234F.";
    case "passport":
      return /^[A-Z]\d{7}$/.test(number) ? null : "Indian passport is a letter plus 7 digits.";
    case "visa":
      return /^[A-Z0-9]{6,15}$/.test(number) ? null : "Visa numbers are 6–15 letters or digits.";
    case "bank":
      return /^\d{9,18}$/.test(number) ? null : "Account number is 9 to 18 digits.";
    default:
      return "Unsupported document type.";
  }
}

export function requiresNumber(type: DocumentType): boolean {
  return type !== "selfie";
}

export function requiresExpiry(type: DocumentType): boolean {
  return type === "passport" || type === "visa";
}

export function validateEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

export function validatePhone(value: string): boolean {
  const digits = value.replace(/[^\d]/g, "");
  return digits.length >= 10 && digits.length <= 15;
}
