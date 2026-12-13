import { FileQuestion, Home } from "lucide-react";
import Link from "next/link";
import { POPULAR_TOOLS } from "@/config/tools";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
        <FileQuestion className="h-7 w-7" aria-hidden="true" />
      </div>
      <h1 className="mt-5 text-3xl font-extrabold text-slate-900 dark:text-white">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-400">
        The DocuTools page you requested does not exist. Jump back home or pick a popular tool below.
      </p>

      <div className="mt-6 flex justify-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Home className="h-4 w-4" />
          Return Home
        </Link>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-2">
        {POPULAR_TOOLS.map((tool) => (
          <Link
            key={tool.id}
            href={`/${tool.slug}`}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-blue-400 hover:text-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            {tool.name}
          </Link>
        ))}
      </div>
    </div>
  );
}
