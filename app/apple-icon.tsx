import { ImageResponse } from "next/og";
import { CardIcon } from "@/lib/card-icon";

// Icône utilisée par iPhone/iPad lors de « Sur l'écran d'accueil ».
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(<CardIcon size={180} />, size);
}
