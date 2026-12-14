import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CLAREIRA MUSICAL — Descubra a música e a reação visual da época",
  description:
    "Identifique músicas por trecho de letra ou voz na Clareira Musical e receba metadados verificados, links de streaming e uma reação visual contextualizada da época.",
  icons: {
    icon: [{ url: "/images/secret-cat.gif", type: "image/gif" }],
    shortcut: [{ url: "/images/secret-cat.gif", type: "image/gif" }],
    apple: [{ url: "/images/secret-cat.gif", type: "image/gif" }],
  },
};

const GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@600;700&family=IBM+Plex+Mono:wght@400;500;700&family=Press+Start+2P&family=Silkscreen:wght@400;700&display=swap";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={GOOGLE_FONTS_HREF} />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
