import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://tetheros.example.com";
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/about", "/features", "/how-it-works", "/pricing"],
      disallow: ["/api/", "/dashboard/"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
