import {
  AlertTriangle,
  BookOpen,
  Box,
  CalendarClock,
  CheckSquare,
  ClipboardList,
  FileArchive,
  FileBarChart2,
  GitFork,
  LayoutDashboard,
  Scale,
  Settings,
} from "lucide-react";
import type { NavSection, WorkspaceBundle } from "../types/cns";

interface LeftRailProps {
  active: NavSection;
  bundle: WorkspaceBundle;
  onSelect: (s: NavSection) => void;
}

export function LeftRail({ active, bundle, onSelect }: LeftRailProps) {
  const items: Array<{
    id: NavSection;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }> = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    {
      id: "portfolio",
      label: "CNS Portfolio & Assets",
      icon: GitFork,
      count: bundle.assets.length,
    },
    {
      id: "graph3d",
      label: "Dependency & Risk Map",
      icon: Box,
      count: bundle.dependencies.length,
    },
    {
      id: "evidence",
      label: "Evidence Library",
      icon: FileArchive,
      count: bundle.evidence.length,
    },
    {
      id: "assessments",
      label: "Assessments",
      icon: ClipboardList,
      count: bundle.assessments.length,
    },
    {
      id: "considerations",
      label: "Considerations & Risks",
      icon: AlertTriangle,
      count: bundle.considerations.length,
    },
    {
      id: "resolution",
      label: "Resolution & Decisions",
      icon: Scale,
      count: bundle.decisions.length,
    },
    {
      id: "actions",
      label: "Actions & Monitoring",
      icon: CheckSquare,
      count: bundle.actions.length,
    },
    {
      id: "minutes",
      label: "Meeting Minutes (BM25)",
      icon: CalendarClock,
      count: bundle.meetingMinutes.length,
    },
    { id: "reports", label: "Reports & Assurance", icon: FileBarChart2 },
    { id: "library", label: "Frameworks & Reg Library", icon: BookOpen },
    { id: "admin", label: "Admin & Audit", icon: Settings },
  ];

  return (
    <aside className="w-60 shrink-0 bg-white border-r border-stone-200 flex flex-col select-none">
      <div className="p-2.5 space-y-0.5 overflow-y-auto">
        <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
          CNS Assurance Modules
        </div>
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                isActive
                  ? "bg-stone-900 text-white"
                  : "text-stone-700 hover:bg-stone-100"
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isActive ? "text-amber-400" : "text-stone-500"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.count !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                    isActive
                      ? "bg-stone-800 text-amber-300"
                      : "bg-stone-100 text-stone-600"
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </aside>
  );
}
