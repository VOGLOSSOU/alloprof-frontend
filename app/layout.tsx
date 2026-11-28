import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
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
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://trouveunprof.com"),
  applicationName: "Trouve Un Prof",
  title: {
    default: "Trouve Un Prof : professeurs de maison",
    template: "%s · Trouve Un Prof",
  },
  description:
    "Décrivez votre besoin, nous trouvons le professeur de maison qu'il vous faut, et vous suivez chaque cours avec un code de présence.",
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
