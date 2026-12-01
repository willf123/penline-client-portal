import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/legal/"], disallow: ["/admin", "/api/", "/auth/", "/dashboard", "/orders", "/settings"] },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
