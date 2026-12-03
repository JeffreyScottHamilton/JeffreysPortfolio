"use client";
import type { ReactNode } from "react";

/** Heading lines with the trailing period rendered as the red accent. */
export function AccentLines({ lines }: { lines: string[] }) {
  return (
    <>
      {lines.map((l, i) => {
        const dot = l.endsWith(".");
        return (
          <span className="x-line" key={i}>
            {dot ? l.slice(0, -1) : l}
            {dot ? <span className="dot-accent">.</span> : null}
          </span>
        );
      })}
    </>
  );
}

export function ExternalLink({
  href,
  children,
  className = "",
  label,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <a
      href={href}
      className={className}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
    >
      {children}
    </a>
  );
}

/** The YouTube channels as words: a small "On YouTube" label, then each
 *  channel name as an underlined link (no icons). */
export function YouTubeLinks({
  links,
  className = "",
}: {
  links: { href: string; name: string; note?: string }[];
  className?: string;
}) {
  return (
    <div className={`x-yt ${className}`}>
      <p className="x-yt-label">On YouTube</p>
      <ul>
        {links.map((l) => (
          <li key={l.href}>
            <ExternalLink
              href={l.href}
              className="x-yt-link"
              label={`${l.name}${l.note ? `, ${l.note}` : ""}, on YouTube (opens in a new tab)`}
            >
              <span className="x-yt-name">{l.name}</span>
              {l.note ? <span className="x-yt-note">{l.note}</span> : null}
            </ExternalLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
