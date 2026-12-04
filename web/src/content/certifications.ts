export type CertImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

export type Certification = {
  title: string;
  issuer: string;
  /** Issuing institutions, shown as small white tiles above the title. */
  logos: { src: string; name: string }[];
  issued: string;
  credentialId?: string;
  verifyUrl?: string;
  /** The first image is the certificate itself; the rest are photos from the event. */
  images: CertImage[];
};

export const certifications: Certification[] = [
  {
    title: "Innovation in Action",
    issuer: "Apple Developer Institute × BINUS University",
    logos: [
      { src: "/logos/apple.svg", name: "Apple Developer Institute" },
      { src: "/logos/binus.svg", name: "BINUS University" },
    ],
    issued: "Oct 2026",
    images: [
      { src: "/certs/innovation-in-action.png", alt: "Innovation in Action certificate of completion", width: 845, height: 600 },
      { src: "/certs/innovation-in-action-group.jpg", alt: "Innovation in Action cohort at the Apple Developer Institute", width: 1280, height: 854 },
      { src: "/certs/innovation-in-action-team.jpg", alt: "Team photo at the Apple Developer Institute", width: 1280, height: 854 },
    ],
  },
  {
    title: "Programming with Google Go Specialization",
    issuer: "University of California, Irvine · Coursera",
    logos: [
      { src: "/logos/uci.svg", name: "University of California, Irvine" },
      { src: "/logos/coursera.svg", name: "Coursera" },
    ],
    issued: "Sep 2025",
    credentialId: "5AN07WJN8V1E",
    verifyUrl: "https://coursera.org/verify/specialization/5AN07WJN8V1E",
    images: [
      { src: "/certs/go-specialization.jpg", alt: "Programming with Google Go Specialization certificate", width: 1164, height: 928 },
    ],
  },
  {
    title: "Foundations of Project Management",
    issuer: "Google · Coursera",
    logos: [
      { src: "/logos/google.svg", name: "Google" },
      { src: "/logos/coursera.svg", name: "Coursera" },
    ],
    issued: "Sep 2025",
    credentialId: "8K42668SG5WC",
    verifyUrl: "https://coursera.org/verify/8K42668SG5WC",
    images: [
      { src: "/certs/project-management.png", alt: "Foundations of Project Management certificate", width: 696, height: 538 },
    ],
  },
  {
    title: "Model in Machine Learning",
    issuer: "Pharos Workshop Series 2 · Kedaireka Matching Fund 2022 (SMAPHA)",
    logos: [
      { src: "/logos/binus.svg", name: "BINUS University" },
      { src: "/logos/pharos.svg", name: "Pharos" },
    ],
    issued: "Sep 2022",
    images: [
      { src: "/certs/pharos-ml-workshop.jpg", alt: "Model in Machine Learning workshop certificate", width: 1584, height: 1118 },
    ],
  },
];
