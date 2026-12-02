"use client";
import GatherText from "@/components/shared/GatherText";
import Portrait from "@/components/shared/Portrait";
import ContactList from "@/components/shared/ContactList";

export default function Contact() {
  return (
    <section
      id="contact"
      data-map="contact"
      className="wk-contact"
      aria-labelledby="wk-contact-h"
    >
      <div className="wk-contact-portrait">
        <Portrait tone="dark" framing="bust" interactive />
      </div>
      <div className="wk-contact-copy">
        <h2
          id="wk-contact-h"
          className="wk-contact-title"
          aria-label="Let’s build something useful."
        >
          <span className="wk-line">
            <GatherText text="Let’s build" seed={3} />
          </span>
          <span className="wk-line">
            <GatherText text="something" seed={4} />
          </span>
          <span className="wk-line">
            <GatherText text="useful" seed={5} />
            <span className="dot-accent wk-scatter">.</span>
          </span>
        </h2>
        <span className="rule-accent wk-rule wk-scatter" aria-hidden="true" />
        <ContactList className="wk-scatter" />
        <p className="wk-contact-where wk-scatter">Provo, Utah</p>
      </div>
    </section>
  );
}
