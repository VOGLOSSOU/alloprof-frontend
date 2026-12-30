import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Pages publiques à proposer aux moteurs de recherche.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/guide`, changeFrequency: "monthly", priority: 0.7 },
    { url: SITE_URL, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/a-propos`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/inscription`, changeFrequency: "yearly", priority: 0.6 },
    { url: `${SITE_URL}/connexion`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/credits`, changeFrequency: "yearly", priority: 0.1 },
  ];
}
