export type LifeModuleId =
  | "today" | "finance" | "habits" | "fitness" | "schedule" | "shopping"
  | "media" | "meals" | "travel" | "learning" | "home" | "relationships"
  | "journal" | "digital" | "pets" | "insights" | "backup";

export type LifeFieldType = "text" | "number" | "date" | "time" | "select" | "rating" | "textarea";

export interface LifeFieldOption { value: string; label: string }

export interface LifeFieldDefinition {
  key: string;
  label: string;
  type: LifeFieldType;
  placeholder?: string;
  unit?: string;
  required?: boolean;
  options?: LifeFieldOption[];
  min?: number;
  max?: number;
  step?: number;
}

export interface LifeRecord {
  id?: number;
  module: LifeModuleId;
  kind: string;
  title: string;
  status: string;
  occurredOn: string;
  numericValue?: number;
  tags: string[];
  note: string;
  payload: Record<string, string | number | boolean | null>;
  createdAt: Date;
  updatedAt: Date;
  archivedAt?: Date;
}

export interface LifeSetting {
  key: string;
  value: unknown;
  updatedAt: Date;
}

export interface LifeModuleDefinition {
  id: LifeModuleId;
  path: string;
  group: "生活总览" | "财务健康" | "计划执行" | "收藏生活" | "系统数据";
  icon: string;
  title: string;
  eyebrow: string;
  description: string;
  accent: string;
  kinds: LifeFieldOption[];
  statuses: LifeFieldOption[];
  fields: LifeFieldDefinition[];
  features: string[];
  quickPrompts: string[];
}
