import { NextResponse } from "next/server";
import { removeDocument } from "@/lib/store";

export const runtime = "nodejs";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!id) {
    return NextResponse.json({ error: "Missing document id." }, { status: 400 });
  }

  try {
    const removed = await removeDocument(id);
    if (!removed) {
      return NextResponse.json({ error: "That document is no longer in the vault." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not remove the document." }, { status: 500 });
  }
}
