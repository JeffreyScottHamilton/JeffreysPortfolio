"use client";
import { ArrowDown } from "lucide-react";
import GatherText from "@/components/shared/GatherText";
import Portrait from "@/components/shared/Portrait";

/**
 * The Explore opening. `replica` renders the identical frame (no ids, hidden
 * from assistive tech, not focusable) as the last frame of the contact
 * reprise, so the loop back to scrollY 0 is invisible.
 */
export default function Arrival({ replica = false }: { replica?: boolean }) {
  const Root = replica ? "div" : "section";
  const Title = replica ? "p" : "h1";
  const intro = (v: string) => (replica ? {} : { "data-intro": v });
  return (
    <Root
      {...(replica
        ? { "aria-hidden": true, className: "x-arrival x-arrival-replica" }
        : { id: "top", "data-map": "hero", className: "x-arrival" })}
    >
      <div className="x-arrival-art" {...intro("portrait")}>
        <div className="x-arrival-portrait">
          <Portrait tone="dark" variant="halftone" framing="bust" interactive assemble={!replica} />
        </div>
      </div>

      <div className="x-arrival-copy">
        <Title
          {...(replica ? {} : { id: "hero-title", tabIndex: -1 })}
          className="x-arrival-title"
          {...intro("title")}
        >
          {replica ? null : <span className="sr-only">The person behind the projects.</span>}
          <span aria-hidden="true" className="x-arrival-title-vis">
            <span className="x-line">
              <GatherText text="The person" seed={2} />
            </span>
            <span className="x-line">
              <GatherText text="behind the" seed={5} />
            </span>
            <span className="x-line">
              <GatherText text="projects" seed={9} />
              <span className="dot-accent">.</span>
            </span>
          </span>
        </Title>
        <div className="x-arrival-support" {...intro("support")}>
          <span className="rule-accent" aria-hidden="true" />
          <p className="x-arrival-who">
            Jeffrey Hamilton <span className="x-slash">/</span> Provo, Utah
          </p>
          <p className="x-arrival-lead">A little of how I got here.</p>
        </div>
      </div>

      <a
        className="x-start"
        href="#journey"
        {...intro("support")}
        {...(replica ? { tabIndex: -1 } : {})}
      >
        Start the story
        <ArrowDown size={22} strokeWidth={1.8} aria-hidden="true" />
      </a>

      
    </Root>
  );
}
