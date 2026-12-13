import { ShieldCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const FOOTER_LINKS = [
  { label: "About", href: "/about" },
  { label: "Pricing & API", href: "/pricing" },
  { label: "Contact", href: "/contact" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms of Service", href: "/terms-of-service" },
  { label: "Cookie Policy", href: "/cookie-policy" },
  { label: "Sitemap", href: "/sitemap.xml" },
];

export function Footer() {
  return (
    <footer
      id="contact"
      className="mt-auto border-t border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950"
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <Image src="/logo.svg" alt="DocuTools logo" width={32} height={32} />
              <span className="text-lg font-bold text-slate-900 dark:text-white">
                DocuTools
              </span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Free, privacy-first online PDF and image utilities designed to run right in
              your browser without mandatory registration or watermarks.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Local browser processing by default
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold tracking-wide text-slate-900 uppercase dark:text-slate-100">
              Platform &amp; Legal
            </h2>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {FOOTER_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-slate-600 transition hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
            <h2 className="text-sm font-semibold tracking-wide text-slate-900 uppercase dark:text-slate-100">
              Privacy &amp; Support
            </h2>
            <p id="privacy-notice">
              <strong className="font-medium text-slate-800 dark:text-slate-200">
                Privacy:
              </strong>{" "}
              Essential PDF operations stay in browser memory and release object URLs after
              download.
            </p>
            <p id="terms-notice">
              <strong className="font-medium text-slate-800 dark:text-slate-200">
                Terms:
              </strong>{" "}
              Process only documents you own or are authorized to modify.
            </p>
            <p id="cookie-notice">
              <strong className="font-medium text-slate-800 dark:text-slate-200">
                Cookies &amp; Contact:
              </strong>{" "}
              Theme preference is saved locally. Reach support at{" "}
              <a
                href="mailto:support@docutools.local"
                className="font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                support@docutools.local
              </a>
              .
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row dark:border-slate-800 dark:text-slate-400">
          <p>&copy; 2026 DocuTools. Built for fast, private document workflows.</p>
          <p>No watermarks &bull; No mandatory signup &bull; Responsive web toolkit</p>
        </div>
      </div>
    </footer>
  );
}
