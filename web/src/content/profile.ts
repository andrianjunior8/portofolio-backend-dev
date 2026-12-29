// Profile details shown across the site (hero, about, contact, metadata).

export const profile = {
  firstName: "Andrian",
  lastName: "Karloys",
  /** Legal name, used where the full name belongs (footer, metadata, CV). */
  fullName: "Andrian Junior Karloys Ng",
  role: "Backend Engineer",
  tagline: "Backend engineer. Go, concurrency, distributed systems.",
  intro:
    "I design and ship the parts of a product nobody sees until they break: APIs, queues, data pipelines and the infrastructure that keeps them fast under load.",
  location: "Bekasi, Indonesia · UTC+7",
  availability: "Open to backend roles & freelance work",
  about: [
    "I write Go for a living and think in request paths: where the latency hides, which call can fail, and what happens when traffic spikes.",
    "I care about boring reliability: idempotent writes, bounded queues, honest metrics and code a teammate can debug without me.",
    // Hidden until the Go API is deployed:
    // "This site is backed by a small Go service I wrote.",
  ],
  email: "andriankarloys@gmail.com",
  links: {
    github: "https://github.com/andrianjunior8",
    linkedin: "https://www.linkedin.com/in/andrian-karloys/",
    lazulab: "https://www.lazulab.com",
  },
  // The file name is what browsers save it as, so it stands out in a recruiter's downloads.
  // The old /cv.pdf link redirects here (next.config.ts).
  cv: "/Andrian_Junior_Karloys_Ng_Backend_Engineer.pdf",
  // Page images of the CV for the in-page preview; re-render them whenever the PDF changes.
  cvPages: ["/cv-preview/page-1.webp", "/cv-preview/page-2.webp"],
  // Transparent cutout PNG in web/public, shown centred in the hero.
  photo: "/andrian-bust.png",
  marquee: [
    "Go",
    "Microservices",
    "gRPC",
    "MySQL",
    "Redis",
    "Elasticsearch",
    "Debezium",
    "Docker",
    "Kubernetes",
    "GCP",
    "Datadog",
  ],
};
