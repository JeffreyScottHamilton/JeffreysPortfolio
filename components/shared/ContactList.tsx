"use client";
import { useState } from "react";
import { contact } from "@/content/portfolio";

const email = contact.email.replace(/^mailto:/, "");

/** The address as the one clear action (shown, so it can be copied when a
 *  mailto link has no mail app), the phone when set, then a quiet row of
 *  text links. No icons: words read faster and look calmer. */
export default function ContactList({ className = "" }: { className?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the address is still on screen to select */
    }
  };
  const ext = { target: "_blank", rel: "noopener noreferrer" } as const;
  return (
    <ul className={`contact-list ${className}`} aria-label="Contact">
      <li className="contact-email">
        <a href={contact.email}>{email}</a>
        <button type="button" className="contact-copy" onClick={copy} aria-label={copied ? "Email copied" : "Copy email address"}>
          <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
        </button>
      </li>
      {contact.phone && (
        <li className="contact-phone">
          <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}>{contact.phone}</a>
        </li>
      )}
      <li>
        <a href={contact.github} {...ext}>GitHub</a>
      </li>
      <li>
        <a href={contact.linkedin} {...ext}>LinkedIn</a>
      </li>
      <li>
        <a href={contact.youtube} {...ext}>YouTube</a>
      </li>
    </ul>
  );
}
