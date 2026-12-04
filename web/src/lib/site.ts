import { profile } from "@/content/profile";

/**
 * Absolute origin of the deployed site: an explicit NEXT_PUBLIC_SITE_URL,
 * else the Vercel production domain, else the local dev server.
 */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/+$/, "");

/** schema.org Person, so search engines can tie the site to the profiles it links. */
export const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.fullName,
  alternateName: `${profile.firstName} ${profile.lastName}`,
  jobTitle: profile.role,
  description: profile.tagline,
  url: siteUrl,
  image: `${siteUrl}${profile.photo}`,
  email: `mailto:${profile.email}`,
  address: { "@type": "PostalAddress", addressLocality: "Bekasi", addressCountry: "ID" },
  alumniOf: { "@type": "CollegeOrUniversity", name: "Bina Nusantara University" },
  sameAs: Object.values(profile.links),
};
