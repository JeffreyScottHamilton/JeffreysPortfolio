"use client";
import GatherText from "@/components/shared/GatherText";
import Portrait from "@/components/shared/Portrait";
import Ribbon from "@/components/shared/Ribbon";
import CertOrbit from "./CertOrbit";
import Words from "./Words";

/* Desktop: two threads that come out from behind the portrait (the field is
   masked over the body) and run down off the hero toward the work below. */
const HERO_RIBBON =
  "M900,560 C760,560 600,590 500,650 C400,710 360,800 420,880 C450,920 500,950 540,990";
const HERO_RIBBON_2 =
  "M915,590 C1060,600 1200,640 1290,710 C1370,775 1360,880 1300,990";

/** phones: one ribbon under the shoulders (never across the face) */
const HERO_RIBBON_M =
  "M-30,250 C40,214 120,236 200,212 C270,190 330,150 420,96";

const EXPERIENCE: [string, string][] = [
  ["Software Engineering", "Provo CAPS"],
  ["Intern", "Doing Business Intelligently"],
  ["Timpview High School", "Graduating 2027"],
];

const DOT = <span className="dot-accent">.</span>;

function Statement({ ghost = false }: { ghost?: boolean }) {
  return (
    <p className="wk-statement">
      <Words text="I turn ideas into" ghost={ghost} />{" "}
      <br />
      <Words text="things you can use" ghost={ghost} end={DOT} />
    </p>
  );
}

/**
 * The opening composition. Rendered once as the real hero and once (`reprise`)
 * as the decorative frame the page re-forms into after contact.
 */
export default function HeroScene({ reprise = false }: { reprise?: boolean }) {
  const Title = reprise ? "div" : "h1";
  return (
    <>
      <div className="wk-hero-field" aria-hidden="true">
        <Ribbon
          path={HERO_RIBBON}
          strands={7}
          spread={3.4}
          className="wk-hero-ribbon"
        />
        <Ribbon
          path={HERO_RIBBON_2}
          strands={5}
          spread={2.6}
          className="wk-hero-ribbon wk-hero-ribbon-2"
        />
        <Ribbon
          path={HERO_RIBBON_M}
          viewBox="0 0 390 300"
          strands={6}
          spread={2.6}
          className="wk-hero-ribbon-m"
        />
      </div>

      <div
        className="wk-hero-portrait"
        data-intro={reprise ? undefined : "portrait"}
      >
        <Portrait
          tone="dark"
          framing="bust"
          interactive={!reprise}
          assemble={!reprise}
          decorative={reprise}
        />
      </div>

      <CertOrbit still={reprise} />

      <div className="wk-hero-copy">
        <Title
          className="wk-title"
          data-intro={reprise ? undefined : "title"}
          {...(reprise ? {} : { id: "hero-title", tabIndex: -1 })}
        >
          <GatherText text="Jeffrey Hamilton" seed={reprise ? 7 : 1} />
        </Title>
        <span
          className="rule-accent wk-rule"
          aria-hidden="true"
          data-intro={reprise ? undefined : "rule"}
        />
        {reprise ? (
          <div>
            {/* Same frame as the live hero, but the statement text is drawn via
                CSS so the decorative copy never duplicates real page text. */}
            <Statement ghost />
          </div>
        ) : (
          <div data-intro="support">
            <Statement />
          </div>
        )}
      </div>

      <div
        className="wk-experience"
        {...(reprise
          ? {}
          : {
              "data-intro": "support",
              "aria-label": "Experience",
              role: "region",
            })}
      >
        <ul>
          {EXPERIENCE.map(([role, place], i) => (
            <li key={role}>
              {i > 0 && (
                <span className="wk-slash" aria-hidden="true">
                  /
                </span>
              )}
              <span>
                <Words text={role} />
              </span>
              <span className="wk-sep-dot" aria-hidden="true">
                ·
              </span>
              <span className="sr-only">, </span>
              <span>
                <Words text={place} />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
