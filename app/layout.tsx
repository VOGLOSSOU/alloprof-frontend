import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Adresse publique du site : sert aux liens absolus de l'aperçu de partage (opengraph-image).
  metadataBase: new URL(SITE_URL),
  applicationName: "Trouve Un Prof Particulier",
  title: {
    default: "Trouve Un Prof Particulier – Cours à domicile ou en ligne",
    template: "%s · Trouve Un Prof Particulier",
  },
  description:
    "Décrivez votre besoin, nous trouvons le professeur particulier qu'il vous faut, et vous suivez chaque cours avec un code de présence.",
};

export const viewport: Viewport = {
  themeColor: "#0F5C63",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
