import { NextResponse } from "next/server";
import { PACKAGES } from "@/data/fixtures";
import { saveBooking } from "@/lib/store";
import { validateEmail, validatePhone } from "@/lib/validation";
import type { Booking } from "@/lib/types";

export const runtime = "nodejs";

interface BookingPayload {
  packageSlug?: string;
  name?: string;
  email?: string;
  phone?: string;
  travellers?: number;
  departure?: string;
  city?: string;
  addons?: string[];
  notes?: string;
  consent?: boolean;
}

function reference(): string {
  const now = new Date();
  const year = String(now.getFullYear()).slice(2);
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 5; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `AIT-${year}${month}-${code}`;
}

export async function POST(request: Request) {
  let payload: BookingPayload;
  try {
    payload = (await request.json()) as BookingPayload;
  } catch {
    return NextResponse.json({ error: "Send the form as JSON." }, { status: 400 });
  }

  const pkg = PACKAGES.find((item) => item.slug === payload.packageSlug);
  if (!pkg) {
    return NextResponse.json({ error: "That package was not found." }, { status: 404 });
  }

  const errors: Record<string, string> = {};
  const name = (payload.name ?? "").trim();
  const email = (payload.email ?? "").trim();
  const phone = (payload.phone ?? "").trim();
  const city = (payload.city ?? "").trim();
  const travellers = Number(payload.travellers);
  const departure = (payload.departure ?? "").trim();
  const notes = (payload.notes ?? "").trim();

  if (name.length < 2) errors.name = "Enter the lead traveller's full name.";
  if (!validateEmail(email)) errors.email = "Enter a valid email address.";
  if (!validatePhone(phone)) errors.phone = "Enter a phone number with 10–15 digits.";
  if (!Number.isInteger(travellers) || travellers < 1 || travellers > 12) {
    errors.travellers = "Travellers must be between 1 and 12.";
  }
  if (!city) errors.city = "Enter your departure city.";
  if (!departure) {
    errors.departure = "Choose a travel date.";
  } else if (Number.isNaN(new Date(departure).getTime()) || new Date(departure) < new Date(new Date().toDateString())) {
    errors.departure = "Choose today or a future date.";
  }
  if (!payload.consent) errors.consent = "Please agree to be contacted about this booking.";

  const requestedAddons = Array.isArray(payload.addons) ? payload.addons : [];
  const addons = pkg.addons.filter((addon) => requestedAddons.includes(addon.key));
  if (addons.length !== requestedAddons.length) {
    errors.addons = "One of the selected extras is not available on this package.";
  }

  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ error: "Please fix the highlighted fields.", fields: errors }, { status: 422 });
  }

  const addonTotal = addons.reduce(
    (sum, addon) => sum + addon.price * (addon.unit === "person" ? travellers : 1),
    0,
  );
  const total = pkg.price * travellers + addonTotal;

  const booking: Booking = {
    reference: reference(),
    packageSlug: pkg.slug,
    packageTitle: pkg.title,
    name,
    email,
    phone,
    travellers,
    departure,
    city,
    addons: addons.map((addon) => addon.key),
    notes,
    total,
    createdAt: new Date().toISOString(),
    status: "requested",
  };

  try {
    await saveBooking(booking);
  } catch {
    return NextResponse.json(
      { error: "We could not save the request right now. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ booking }, { status: 201 });
}
