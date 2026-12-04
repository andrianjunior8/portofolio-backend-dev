import Image from "next/image";
import { profile } from "@/content/profile";
import { Reveal } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";

export function About() {
  return (
    <section id="about" className="mx-auto max-w-[1400px] px-4 py-24 md:px-8 md:py-36">
      <div className="grid gap-12 md:grid-cols-12">
        <div className="md:col-span-4">
          <SectionLabel index="01" title="About" />
          <Reveal className="mt-8">
            <div className="group relative aspect-4/5 max-w-75 rotate-2 border-2 border-fg bg-surface text-fg">
              <span className="absolute -top-2 -left-2 size-4 border-t-2 border-l-2 border-accent" />
              <span className="absolute -right-2 -bottom-2 size-4 border-r-2 border-b-2 border-accent" />
              <div className="absolute inset-0 overflow-hidden">
                <div className="flex items-start justify-between p-5 font-mono text-[11px] tracking-[0.2em] uppercase">
                  <span>id_card.go</span>
                  <span className="font-display text-2xl leading-none font-extrabold tracking-[-0.06em] text-accent">
                    {profile.firstName[0]}
                    {profile.lastName[0]}
                  </span>
                </div>
                {/* Photo in its natural colours on the dark card. */}
                <Image
                  src={profile.photo}
                  alt={`${profile.firstName} ${profile.lastName}`}
                  width={900}
                  height={862}
                  className="absolute bottom-10 left-1/2 h-[78%] w-auto max-w-none -translate-x-1/2"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between border-t border-line bg-bg px-5 py-3 font-mono text-[11px] tracking-[0.2em] text-accent uppercase">
                  <span>
                    {profile.firstName} {profile.lastName}
                  </span>
                  <span className="text-subtle">{profile.role}</span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
        <div className="flex flex-col gap-8 md:col-span-7 md:col-start-6">
          {profile.about.map((para, i) => (
            <Reveal key={i} delay={i * 0.08}>
              <p
                className={
                  i === 0
                    ? "font-display text-3xl leading-[1.1] font-semibold tracking-tight md:text-5xl"
                    : "text-xl leading-relaxed text-subtle md:text-2xl"
                }
              >
                {para}
              </p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
