"use client";
import { useState } from "react";
import { Check, Copy, Github, Linkedin, Mail, Phone } from "lucide-react";
import { contact } from "@/content/portfolio";

const email = contact.email.replace(/^mailto:/, "");

/** Email, phone, GitHub and LinkedIn as readable rows. The address is shown
 *  and can be copied, since a mailto link does nothing without a mail app. */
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
  return (
    <ul className={`contact-list ${className}`} aria-label="Contact">
      <li>
        <a href={contact.email}>
          <Mail size={20} strokeWidth={1.7} aria-hidden="true" />
          <span>{email}</span>
        </a>
        <button type="button" className="contact-copy" onClick={copy} aria-label={copied ? "Email copied" : "Copy email address"}>
          {copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
          <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
        </button>
      </li>
      {contact.phone && (
        <li>
          <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}>
            <Phone size={20} strokeWidth={1.7} aria-hidden="true" />
            <span>{contact.phone}</span>
          </a>
        </li>
      )}
      <li>
        <a href={contact.github} target="_blank" rel="noopener noreferrer">
          <Github size={20} strokeWidth={1.7} aria-hidden="true" />
          <span>GitHub</span>
        </a>
      </li>
      <li>
        <a href={contact.linkedin} target="_blank" rel="noopener noreferrer">
          <Linkedin size={20} strokeWidth={1.7} aria-hidden="true" />
          <span>LinkedIn</span>
        </a>
      </li>
    </ul>
  );
}
