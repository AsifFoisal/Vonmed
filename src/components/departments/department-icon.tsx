import {
  HeartPulse,
  Brain,
  Baby,
  Sparkles,
  Bone,
  Stethoscope,
  Activity,
  Eye,
  Pill,
  ShieldPlus,
} from "lucide-react";

export const AVAILABLE_DEPARTMENT_ICONS = [
  "HeartPulse",
  "Brain",
  "Baby",
  "Sparkles",
  "Bone",
  "Stethoscope",
  "Activity",
  "Eye",
  "Pill",
  "ShieldPlus",
] as const;

export function DepartmentIcon({
  name,
  className = "h-5 w-5",
}: {
  name: string;
  className?: string;
}) {
  switch (name) {
    case "HeartPulse":
      return <HeartPulse className={className} />;
    case "Brain":
      return <Brain className={className} />;
    case "Baby":
      return <Baby className={className} />;
    case "Sparkles":
      return <Sparkles className={className} />;
    case "Bone":
      return <Bone className={className} />;
    case "Activity":
      return <Activity className={className} />;
    case "Eye":
      return <Eye className={className} />;
    case "Pill":
      return <Pill className={className} />;
    case "ShieldPlus":
      return <ShieldPlus className={className} />;
    case "Stethoscope":
    default:
      return <Stethoscope className={className} />;
  }
}
