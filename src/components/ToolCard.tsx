import {
  ArrowRight,
  ArrowUpDown,
  Code,
  Combine,
  FileImage,
  FileSpreadsheet,
  FileText,
  GitCompare,
  Hash,
  Image as ImageIcon,
  Images,
  Lock,
  Minimize2,
  PanelTop,
  PenTool,
  Presentation,
  RefreshCw,
  RotateCw,
  ScanText,
  Scissors,
  Stamp,
  Tags,
  Trash2,
  Unlock,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { ToolDefinition, ToolIconName } from "@/types/tool";

const TOOL_ICON_MAP: Record<ToolIconName, LucideIcon> = {
  combine: Combine,
  scissors: Scissors,
  "minimize-2": Minimize2,
  "rotate-cw": RotateCw,
  "trash-2": Trash2,
  "arrow-up-down": ArrowUpDown,
  image: ImageIcon,
  images: Images,
  "file-text": FileText,
  "file-spreadsheet": FileSpreadsheet,
  presentation: Presentation,
  code: Code,
  lock: Lock,
  unlock: Unlock,
  stamp: Stamp,
  hash: Hash,
  "panel-top": PanelTop,
  "pen-tool": PenTool,
  tags: Tags,
  "git-compare": GitCompare,
  "scan-text": ScanText,
  "file-image": FileImage,
  "refresh-cw": RefreshCw,
};

interface ToolCardProps {
  tool: ToolDefinition;
}

export function ToolCard({ tool }: ToolCardProps) {
  const Icon = TOOL_ICON_MAP[tool.icon];

  return (
    <Link
      href={`/${tool.slug}`}
      className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-blue-700"
    >
      <div>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div
            className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${tool.accentColor}`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 uppercase dark:bg-slate-800 dark:text-slate-300">
            {tool.acceptedFormats[0].replace(".", "")}
          </span>
        </div>

        <h3 className="text-base font-semibold text-slate-900 transition group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
          {tool.name}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {tool.description}
        </p>
      </div>

      <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
        Open tool
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
      </div>
    </Link>
  );
}
