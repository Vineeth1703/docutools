"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { ToolCard } from "@/components/ToolCard";
import { TOOL_CATEGORIES, TOOLS } from "@/config/tools";
import type { ToolCategoryId } from "@/types/tool";

export function ToolCategoriesSection() {
  const [selectedCategory, setSelectedCategory] = useState<"all" | ToolCategoryId>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredCategories = useMemo(() => {
    return TOOL_CATEGORIES.filter(
      (category) => selectedCategory === "all" || category.id === selectedCategory
    )
      .map((category) => {
        const categoryTools = TOOLS.filter((tool) => {
          if (tool.category !== category.id) return false;
          if (!normalizedQuery) return true;
          return (
            tool.name.toLowerCase().includes(normalizedQuery) ||
            tool.description.toLowerCase().includes(normalizedQuery) ||
            tool.acceptedFormats.some((fmt) => fmt.includes(normalizedQuery))
          );
        });
        return {
          ...category,
          tools: categoryTools,
        };
      })
      .filter((category) => category.tools.length > 0);
  }, [selectedCategory, normalizedQuery]);

  return (
    <section
      id="all-tools"
      className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
      aria-labelledby="tool-categories-heading"
    >
      <div id="pdf-tools" className="scroll-mt-24" />
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h2
            id="tool-categories-heading"
            className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white"
          >
            All PDF &amp; Image Tool Categories
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base dark:text-slate-400">
            Browse tools organized by workflow—every tool lives at its own dedicated URL.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search tools (e.g. merge, jpg, ocr)"
            aria-label="Search tools"
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Filter tools by category"
        className="mt-6 flex gap-2 overflow-x-auto pb-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategory === "all"}
          onClick={() => setSelectedCategory("all")}
          className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
            selectedCategory === "all"
              ? "bg-slate-900 text-white dark:bg-blue-600"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          All Tools ({TOOLS.length})
        </button>

        {TOOL_CATEGORIES.map((category) => (
          <button
            key={category.id}
            type="button"
            role="tab"
            aria-selected={selectedCategory === category.id}
            onClick={() => setSelectedCategory(category.id)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
              selectedCategory === category.id
                ? "bg-slate-900 text-white dark:bg-blue-600"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            {category.label}
          </button>
        ))}
      </div>

      {filteredCategories.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center dark:border-slate-700 dark:bg-slate-900/60">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No tools matched &ldquo;{searchQuery}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("all");
            }}
            className="mt-3 text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-12">
          {filteredCategories.map((category) => (
            <div
              key={category.id}
              id={category.id === "image" ? "image-tools" : `category-${category.id}`}
              className="scroll-mt-24"
            >
              <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                <div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                    {category.label}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {category.description}
                  </p>
                </div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {category.tools.length} {category.tools.length === 1 ? "tool" : "tools"}
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {category.tools.map((tool) => (
                  <ToolCard key={tool.id} tool={tool} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
