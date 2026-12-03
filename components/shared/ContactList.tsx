"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { contact } from "@/content/portfolio";

const email = contact.email.replace(/^mailto:/, "");

/** The address as the one clear action: clicking it copies it and a small
 *  "Email copied" note pops up (if the clipboard is blocked it opens the mail
 *  app instead). The phone when set, then a quiet row of text links. */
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
      <li>
        <a href={contact.github} {...ext}>GitHub</a>
      </li>
      <li>
        <a href={contact.linkedin} {...ext}>LinkedIn</a>
      </li>
      <li>
        <a href={contact.youtube} {...ext} aria-label="YouTube: Jeffrey_Creates (opens in a new tab)">
          YouTube
        </a>
      </li>
      <li>
        <a href={contact.vr} {...ext} aria-label="YouTube: JeffreyVR (opens in a new tab)">
          VR channel
        </a>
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
