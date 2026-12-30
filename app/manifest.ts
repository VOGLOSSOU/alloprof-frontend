import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Trouve Un Prof Particulier",
    short_name: "Trouve Un Prof",
    description: "Des professeurs particuliers, et un suivi de chaque cours.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF8F3",
    theme_color: "#0F5C63",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
