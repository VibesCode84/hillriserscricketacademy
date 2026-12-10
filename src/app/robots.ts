import type { MetadataRoute } from "next";
import { site } from "@/data/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/ask", "/invoice", "/agreement", "/book/checkout", "/book/success", "/book/dev-checkout"] },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
