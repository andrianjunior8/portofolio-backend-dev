import { profile } from "@/content/profile";
import { ApiStatusPill } from "@/components/ui/ApiStatusPill";

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-4 px-4 py-8 font-mono text-[11px] tracking-[0.15em] text-subtle uppercase md:flex-row md:items-center md:justify-between md:px-8">
        <p>
          © {profile.fullName} · built with next.js{/* restore " + go" once the API is deployed */}
        </p>
        <ApiStatusPill className="self-start md:self-auto" />
      </div>
    </footer>
  );
}
