/**
 * The site's primary pages, in menu order. Shared by the navbar's menu and
 * the footer's "Navigate" list so the two cannot drift apart.
 *
 * A plain module rather than an export of navbar.tsx: that file is a client
 * component, and a server component (the footer) importing a value from a
 * "use client" module gets a client reference, not the array.
 *
 * The Dholera path is written out rather than imported from
 * lib/seo/dholera.ts, which would pull every scheme's data into the
 * navbar's client bundle; tests/nav.test.ts keeps the two in step.
 */
export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/dholera-tp-scheme-map", label: "Dholera Maps" },
  { href: "/jantri-calculator", label: "Jantri Calculator" },
  { href: "/blog", label: "Journal" },
  { href: "/contact", label: "Contact" },
  { href: "/areas", label: "Areas" },
] as const;
