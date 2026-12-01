"use client";
import GatherText from "@/components/shared/GatherText";
import Portrait from "@/components/shared/Portrait";
import CertOrbit from "./CertOrbit";
import Words from "./Words";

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
