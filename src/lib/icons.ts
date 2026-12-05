import {
  type LucideIcon,
  Activity,
  BookOpen,
  Briefcase,
  Circle,
  Diamond,
  Dumbbell,
  FileText,
  FolderKanban,
  Heart,
  LayoutGrid,
  Moon,
  Pencil,
  Sparkles,
  Sun,
  Target,
  Zap,
} from 'lucide-react';

/** Lucide icon names allowed in persisted `icon` fields. */
export type IconName =
  | 'Sun'
  | 'Briefcase'
  | 'Activity'
  | 'Heart'
  | 'Pencil'
  | 'BookOpen'
  | 'Circle'
  | 'Diamond'
  | 'Moon'
  | 'Zap'
  | 'Dumbbell'
  | 'Target'
  | 'Sparkles'
  | 'LayoutGrid'
  | 'FolderKanban'
  | 'FileText';

export const ICON_COMPONENTS: Record<IconName, LucideIcon> = {
  Sun,
  Briefcase,
  Activity,
  Heart,
  Pencil,
  BookOpen,
  Circle,
  Diamond,
  Moon,
  Zap,
  Dumbbell,
  Target,
  Sparkles,
  LayoutGrid,
  FolderKanban,
  FileText,
};

export const SPACE_PICKER_ICONS: IconName[] = [
  'Sun',
  'Briefcase',
  'Activity',
  'Heart',
  'Pencil',
  'BookOpen',
  'Moon',
  'Zap',
  'Target',
  'Sparkles',
  'LayoutGrid',
  'FolderKanban',
  'Dumbbell',
  'Diamond',
  'Circle',
  'FileText',
];

const LEGACY_ICON_MAP: Record<string, IconName> = {
  '☼': 'Sun',
  '◆': 'Briefcase',
  '♥': 'Activity',
  '✎': 'Pencil',
  '◎': 'Circle',
  '❖': 'BookOpen',
  '◐': 'Moon',
  '⚡': 'Zap',
  '▦': 'LayoutGrid',
  '◇': 'Diamond',
  '❏': 'FileText',
  '⚭': 'Sparkles',
  '◷': 'Circle',
  '▶': 'Circle',
  '✓': 'Target',
  '☺': 'Heart',
  '⌖': 'Target',
  '◻': 'FileText',
  '☾': 'Moon',
  '☀': 'Sun',
  '⚙': 'Zap',
  T: 'FileText',
  H: 'Heart',
  R: 'BookOpen',
  J: 'Pencil',
  P: 'FolderKanban',
  S: 'Sun',
};

const SPACE_NAME_DEFAULT: Record<string, IconName> = {
  Life: 'Sun',
  'Job hunt': 'Briefcase',
  Body: 'Activity',
};

const KNOWN = new Set<string>(Object.keys(ICON_COMPONENTS));

export function defaultSpaceIcon(name: string): IconName {
  return SPACE_NAME_DEFAULT[name] ?? 'Sparkles';
}

export function normalizeIconName(raw: string | null | undefined, spaceName?: string): IconName {
  if (!raw || !raw.trim()) return spaceName ? defaultSpaceIcon(spaceName) : 'Sparkles';
  const trimmed = raw.trim();
  if (KNOWN.has(trimmed)) return trimmed as IconName;
  const mapped = LEGACY_ICON_MAP[trimmed];
  if (mapped) return mapped;
  if (spaceName) return defaultSpaceIcon(spaceName);
  return 'Sparkles';
}

export function migrateIconValue(raw: string, spaceOrHabitName?: string): string {
  return normalizeIconName(raw, spaceOrHabitName);
}