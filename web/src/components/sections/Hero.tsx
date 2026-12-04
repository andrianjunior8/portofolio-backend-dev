import { profile } from "@/content/profile";
import { buttonClass } from "@/components/ui/button";
import { Marquee } from "@/components/ui/Marquee";
import { HeroProbe } from "./HeroProbe";

export function Hero() {
  return (
    <section id="top" className="relative overflow-x-clip pt-24 md:pt-32">
      <div className="mx-auto max-w-[1400px] px-4 md:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] tracking-[0.2em] text-subtle uppercase">
          <span>
            <span className="text-accent">●</span> {profile.role} · {profile.location}
          </span>
          <span>{profile.availability}</span>
        </div>

        <h1 className="mt-6 font-display text-[clamp(4.25rem,18.5vw,17rem)] leading-[0.8] font-extrabold tracking-[-0.06em] uppercase">
          <span className="block">{profile.firstName}</span>
          <span className="block md:pl-[14vw]">
            <span className="text-outline">{profile.lastName}</span>
            <span className="text-accent">.</span>
          </span>
        </h1>

        <div className="mt-10 grid gap-8 border-t border-line pt-8 md:mt-14 md:grid-cols-12">
          <p className="font-display text-3xl leading-[1.05] font-semibold tracking-tight md:col-span-6 md:text-5xl">
            {profile.tagline}
          </p>
          <div className="flex flex-col gap-6 md:col-span-5 md:col-start-8">
            <p className="text-lg text-subtle">{profile.intro}</p>
            <HeroProbe />
            <div className="flex flex-wrap gap-3">
              <a href="#work" className={buttonClass("ghost")}>
                See the work ↓
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-16 -ml-[5%] w-[110%] -rotate-2 border-y-2 border-bg bg-accent py-3 text-bg md:mt-24 md:py-4">
        <Marquee
          items={profile.marquee}
          className="font-display text-3xl font-extrabold tracking-tight uppercase md:text-5xl"
        />
      </div>
    </section>
  );
}
