import Link from "next/link";
import { profile } from "@/content/profile";
import { ApiStatusPill } from "@/components/ui/ApiStatusPill";
import { MobileMenu } from "./MobileMenu";

const LINKS = [
  { href: "/#work", label: "Work" },
  { href: "/#experience", label: "Experience" },
  { href: "/#education", label: "Education" },
  { href: "/#certifications", label: "Certs" },
  { href: "/#contact", label: "Contact" },
];

export function Nav() {
  const initials = `${profile.firstName[0]}${profile.lastName[0]}`;
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-line bg-bg/75 backdrop-blur-md">
      <nav className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 md:px-8">
        <Link href="/" className="font-display text-xl font-extrabold tracking-tight" aria-label={`${profile.firstName} ${profile.lastName}, home`}>
          {initials}
          <span className="text-accent">/</span>
        </Link>
        <ul className="hidden items-center gap-8 font-mono md:ml-auto text-xs tracking-[0.15em] uppercase md:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="text-subtle transition-colors hover:text-accent">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-3">
          <ApiStatusPill />
          <MobileMenu links={LINKS} />
        </div>
      </nav>
    </header>
  );
}
