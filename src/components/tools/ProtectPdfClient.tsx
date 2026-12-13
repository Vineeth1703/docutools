import { ArrowRight, Lock, ShieldAlert } from "lucide-react";
import Link from "next/link";

export function ProtectPdfClient() {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5 text-sm text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="space-y-2">
            <p className="font-semibold">
              Browser-Side Encryption Disclosure (No Fake Protection)
            </p>
            <p className="leading-relaxed">
              Standard browser <code>pdf-lib</code> does not implement cryptographic AES-256 PDF password encryption. Rather than outputting an unencrypted file or weak workaround, DocuTools reserves real password encryption for an isolated server/WASM <code>qpdf</code> engine in our backend scalability milestone.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Lock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          Available privacy &amp; document protection tools today:
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            href="/add-watermark"
            className="inline-flex items-center gap-1 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700"
          >
            Add Watermark <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/edit-metadata"
            className="inline-flex items-center gap-1 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700"
          >
            Strip Author Metadata <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/unlock-pdf"
            className="inline-flex items-center gap-1 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700"
          >
            Unlock Authorized PDF <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
