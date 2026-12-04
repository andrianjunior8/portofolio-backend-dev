export type Education = {
  period: string;
  degree: string;
  school: string;
  logo?: string;
  campus?: string;
  skills?: string[];
};

export const education: Education[] = [
  {
    period: "2019 — 2023",
    degree: "Bachelor's degree, Computer Science",
    school: "Bina Nusantara University",
    logo: "/logos/binus.svg",
    campus: "Kemanggisan, Jakarta",
    skills: ["Data Structures", "OOP", "Database Systems", "Operating Systems", "Computer Networks", "Java", "C++", "Unity", "PHP", "MySQL"],
  },
];

export type Volunteering = {
  period: string;
  role: string;
  organization: string;
  logo?: string;
  cause: string;
};

// From the LinkedIn volunteering section, done while at BINUS.
export const volunteering: Volunteering[] = [
  {
    period: "Mar 2020 — Apr 2020",
    role: "Volunteer, BSSC Earth Hour 2020",
    organization: "Teach For Indonesia",
    logo: "/logos/teach-for-indonesia.svg",
    cause: "Environment",
  },
  {
    period: "May 2019 — Jun 2019",
    role: "Volunteer, Local Culture Preservation Campaign",
    organization: "Teach For Indonesia",
    logo: "/logos/teach-for-indonesia.svg",
    cause: "Arts and culture",
  },
  {
    period: "Feb 2019",
    role: "Volunteer, Anti-Corruption Campaign",
    organization: "Teach For Indonesia",
    logo: "/logos/teach-for-indonesia.svg",
    cause: "Civil rights and social action",
  },
];
