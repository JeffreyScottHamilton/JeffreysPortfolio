"use client";
import { Github, Linkedin, Mail } from "lucide-react";
import type { Mode } from "./context";
import { contact } from "@/content/portfolio";

/** the professional links, top right on both pages */
const LINKS = [
  { label: "GitHub", href: contact.github, Icon: Github, external: true },
  { label: "Email", href: contact.email, Icon: Mail, external: false },
  { label: "LinkedIn", href: contact.linkedin, Icon: Linkedin, external: true },
];

export default function Header({
  mode,
  onMode,
  disabled,
}: {
  mode: Mode;
  onMode: (m: Mode) => void;
  disabled?: boolean;
}) {
  return (
    <header className="site-header">
      <nav className="mode-switch" aria-label="Portfolio mode">
        {(["work", "explore"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            disabled={disabled}
            data-intro="nav"
            onClick={() => onMode(m)}
          >
            {m === "work" ? "Work" : "About"}
          </button>
        ))}
      </nav>
      <ul className="site-links" aria-label="Contact">
        {LINKS.map(({ label, href, Icon, external }) => (
          <li key={label}>
            <a
              href={href}
              aria-label={label}
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              <Icon size={22} strokeWidth={1.7} aria-hidden="true" />
              <span className="site-links-tip" aria-hidden="true">
                {label}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </header>
  );
}
