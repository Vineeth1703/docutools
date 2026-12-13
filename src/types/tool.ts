export type ToolCategoryId =
  | "organize"
  | "optimize"
  | "convert"
  | "edit"
  | "secure"
  | "image";

export type ToolIconName =
  | "combine"
  | "scissors"
  | "minimize-2"
  | "rotate-cw"
  | "trash-2"
  | "arrow-up-down"
  | "image"
  | "images"
  | "file-text"
  | "file-spreadsheet"
  | "presentation"
  | "code"
  | "lock"
  | "unlock"
  | "stamp"
  | "hash"
  | "panel-top"
  | "pen-tool"
  | "tags"
  | "git-compare"
  | "scan-text"
  | "file-image"
  | "refresh-cw";

export interface ToolDefinition {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: ToolCategoryId;
  icon: ToolIconName;
  accentColor: string;
  popular?: boolean;
  acceptedFormats: string[];
}

export interface ToolCategoryDefinition {
  id: ToolCategoryId;
  label: string;
  description: string;
}

export interface WhyFeatureItem {
  title: string;
  description: string;
  icon: "sparkles" | "shield-check" | "mouse-pointer-click" | "laptop" | "smartphone";
}

export interface FaqItem {
  question: string;
  answer: string;
}
