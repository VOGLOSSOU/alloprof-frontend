import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Seules les pages vitrine sont à indexer : les espaces connectés et les liens à usage unique restent hors des moteurs.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/client", "/prof", "/admin", "/compte", "/invitation", "/reset-password"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
