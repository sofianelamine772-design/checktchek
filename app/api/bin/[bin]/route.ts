import { NextResponse } from "next/server";
import { lookup } from "@/lib/bindb";

export const runtime = "nodejs";

export async function GET(_req: Request, ctx: { params: Promise<{ bin: string }> }) {
  const { bin } = await ctx.params;
  // On ne garde jamais plus de 8 chiffres : un BIN, pas un numéro de carte.
  const digits = bin.replace(/\D/g, "").slice(0, 8);
  if (digits.length < 6) {
    return NextResponse.json({ error: "Un BIN contient au moins 6 chiffres." }, { status: 400 });
  }
  return NextResponse.json(await lookup(digits));
}
