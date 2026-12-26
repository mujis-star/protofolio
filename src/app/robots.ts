import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://mujeeb-rahman-protfolio.vercel.app";
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/private/", "/admin", "/api/"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
