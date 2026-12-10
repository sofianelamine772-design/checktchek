import { ImageResponse } from "next/og";
import { CardIcon } from "@/lib/card-icon";

// Icônes PNG du manifeste (Android, bureau) : /pwa/192 et /pwa/512.
export async function GET(_req: Request, ctx: { params: Promise<{ size: string }> }) {
  const { size } = await ctx.params;
  const px = size === "192" ? 192 : 512;
  return new ImageResponse(<CardIcon size={px} />, { width: px, height: px });
}
