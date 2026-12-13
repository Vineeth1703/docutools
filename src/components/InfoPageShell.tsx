import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

interface InfoPageShellProps {
  title: string;
  subtitle: string;
  lastUpdated?: string;
  children: ReactNode;
}

export function InfoPageShell({
  title,
  subtitle,
  lastUpdated,
  children,
}: InfoPageShellProps) {
  return (
    <div className="bg-gradient-to-b from-slate-50 via-white to-white px-4 py-12 sm:px-6 lg:px-8 dark:from-slate-950 dark:via-slate-950 dark:to-slate-950">
      <article className="mx-auto max-w-3xl">
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400"
        >
          <Link href="/" className="hover:text-blue-600 dark:hover:text-blue-400">
            Home
          </Link>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          <span className="font-medium text-slate-800 dark:text-slate-200">
            {title}
          </span>
        </nav>

        <header className="border-b border-slate-200 pb-6 dark:border-slate-800">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            {title}
          </h1>
          <p className="mt-2 text-base text-slate-600 dark:text-slate-400">
            {subtitle}
          </p>
          {lastUpdated && (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-500">
              Last updated: {lastUpdated}
            </p>
          )}
        </header>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700 sm:text-base dark:text-slate-300">
          {children}
        </div>
      </article>
    </div>
  );
}
