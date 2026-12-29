import { profile } from "@/content/profile";
import { buttonClass } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/CopyButton";
import { CvPreview } from "@/components/ui/CvPreview";
import { SectionLabel } from "@/components/ui/SectionLabel";

export function Contact() {
  return (
    <section id="contact" className="scroll-mt-16 border-t border-line">
      <div className="mx-auto max-w-[1400px] px-4 py-24 md:px-8 md:py-36">
        <SectionLabel index="07" title="Contact" />
        <h2 className="mt-6 font-display text-[clamp(3.25rem,11vw,10rem)] leading-[0.85] font-extrabold tracking-[-0.05em] uppercase">
          Let&apos;s build
          <br />
          something that <span className="text-accent">scales.</span>
        </h2>

        <div className="mt-14 flex flex-col gap-6 border-t border-line pt-10 md:flex-row md:items-center md:justify-between">
          <a
            href={`mailto:${profile.email}`}
            className="font-display text-2xl font-semibold tracking-tight break-all underline decoration-accent decoration-2 underline-offset-8 hover:text-accent sm:text-3xl md:text-5xl"
          >
            {profile.email}
          </a>
          <CopyButton value={profile.email} label="Copy email" className="self-start md:self-auto" />
        </div>

        <p className="mt-10 max-w-2xl text-lg text-subtle">
          Need a website? I also take on web projects through{" "}
          <a
            href={profile.links.lazulab}
            target="_blank"
            rel="noopener noreferrer"
            className="text-fg underline decoration-accent underline-offset-4 hover:text-accent"
          >
            LazuLab
          </a>
          , my studio. Build your own digital presence.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <a href={profile.links.github} target="_blank" rel="noopener noreferrer" className={buttonClass("ghost")}>
            GitHub ↗
          </a>
          <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer" className={buttonClass("ghost")}>
            LinkedIn ↗
          </a>
          <a href={profile.links.lazulab} target="_blank" rel="noopener noreferrer" className={buttonClass("ghost")}>
            LazuLab ↗
          </a>
          <CvPreview
            pages={profile.cvPages}
            pdf={profile.cv}
            fileName={profile.cvFileName}
            ownerName={profile.fullName}
          />
          <a href={profile.cv} download={profile.cvFileName} className={buttonClass("primary")}>
            Download CV ↓
          </a>
        </div>
      </div>
    </section>
  );
}
