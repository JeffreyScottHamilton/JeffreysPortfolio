"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { contact } from "@/content/portfolio";

const email = contact.email.replace(/^mailto:/, "");

/* brand marks (24×24) for the link row; the VR channel gets a headset */
const ICON = {
  github:
    "M12 .3a12 12 0 0 0-3.8 23.38c.6.12.83-.26.83-.57l-.02-2.04c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92.42.36.81 1.1.81 2.22l-.01 3.29c0 .31.2.69.82.57A12 12 0 0 0 12 .3",
  linkedin:
    "M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zm1.78 13.02H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z",
  youtube:
    "M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.5A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.88.5 9.38.5 9.38.5s7.5 0 9.38-.5a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81zM9.55 15.57V8.43L15.82 12l-6.27 3.57z",
  vr: "M5.5 6h13A3.5 3.5 0 0 1 22 9.5v5a3.5 3.5 0 0 1-3.5 3.5h-3.1a2.5 2.5 0 0 1-2.12-1.18l-.6-.96a.8.8 0 0 0-1.36 0l-.6.96A2.5 2.5 0 0 1 8.6 18H5.5A3.5 3.5 0 0 1 2 14.5v-5A3.5 3.5 0 0 1 5.5 6zm1.75 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm9.5 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
};
const links = [
  { href: contact.github, d: ICON.github, tip: "GitHub", label: "GitHub (opens in a new tab)" },
  { href: contact.linkedin, d: ICON.linkedin, tip: "LinkedIn", label: "LinkedIn (opens in a new tab)" },
  { href: contact.youtube, d: ICON.youtube, tip: "YouTube", label: "YouTube: Jeffrey_Creates (opens in a new tab)" },
  { href: contact.vr, d: ICON.vr, tip: "VR channel", label: "YouTube: JeffreyVR (opens in a new tab)" },
];

/** The address as the one clear action: clicking it copies it and a small
 *  "Email copied" note pops up (if the clipboard is blocked it opens the mail
 *  app instead). The phone when set, then a row of icon links (name shows on hover/focus). */
export default function ContactList({ className = "" }: { className?: string }) {
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false); // portal only after hydration
  const timer = useRef(0);
  useEffect(() => {
    setMounted(true);
    return () => clearTimeout(timer.current);
  }, []);
  const copy = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    // modified clicks keep the link's own behaviour (new window, etc.)
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = contact.email; // clipboard blocked: open the mail app
    }
  };
  const ext = { target: "_blank", rel: "noopener noreferrer" } as const;
  return (
    <ul className={`contact-list ${className}`} aria-label="Contact">
      <li className="contact-email">
        <a href={contact.email} onClick={copy} title="Click to copy">
          {email}
        </a>
      </li>
      {contact.phone && (
        <li className="contact-phone">
          <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}>{contact.phone}</a>
        </li>
      )}
      <li className="contact-icons">
        {links.map((l) => (
          <a key={l.href} href={l.href} {...ext} aria-label={l.label} data-tip={l.tip} className="contact-icon">
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
              <path d={l.d} fill="currentColor" fillRule="evenodd" />
            </svg>
          </a>
        ))}
      </li>
      {mounted &&
        createPortal(
          <p className={`copy-toast${copied ? " is-on" : ""}`} role="status" aria-live="polite">
            {copied ? "Email copied" : ""}
          </p>,
          document.body,
        )}
    </ul>
  );
}
