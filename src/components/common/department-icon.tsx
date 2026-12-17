import {
  Activity,
  Baby,
  Bone,
  Brain,
  Droplets,
  Ear,
  Eye,
  Heart,
  HeartPulse,
  Microscope,
  Pill,
  Shield,
  Smile,
  Sparkles,
  Stethoscope,
  Syringe,
  Wind,
} from "lucide-react";
import { cn } from "@/lib/utils";

const EXACT_KEYS: Record<string, string> = {
  heartpulse: "HeartPulse",
  heart: "Heart",
  cardiology: "HeartPulse",
  cardiac: "HeartPulse",
  brain: "Brain",
  neurology: "Brain",
  baby: "Baby",
  pediatrics: "Baby",
  paediatrics: "Baby",
  child: "Baby",
  children: "Baby",
  sparkles: "Sparkles",
  dermatology: "Sparkles",
  skin: "Sparkles",
  bone: "Bone",
  orthopedics: "Bone",
  orthopaedics: "Bone",
  stethoscope: "Stethoscope",
  generalmedicine: "Stethoscope",
  medicine: "Stethoscope",
  internalmedicine: "Activity",
  activity: "Activity",
  pill: "Pill",
  pharmacy: "Pill",
  syringe: "Syringe",
  vaccine: "Syringe",
  immunization: "Syringe",
  eye: "Eye",
  ophthalmology: "Eye",
  eyecare: "Eye",
  ear: "Ear",
  ent: "Ear",
  droplets: "Droplets",
  diabetes: "Droplets",
  endocrinology: "Droplets",
  wind: "Wind",
  respiratory: "Wind",
  pulmonology: "Wind",
  microscope: "Microscope",
  diagnostics: "Microscope",
  pathology: "Microscope",
  smile: "Smile",
  dental: "Smile",
  dentistry: "Smile",
  womenshealth: "Heart",
  gynecology: "Heart",
  obstetrics: "Heart",
  preventive: "Shield",
  preventivemedicine: "Shield",
  shield: "Shield",
};

type DepartmentIconKey =
  | "HeartPulse"
  | "Heart"
  | "Brain"
  | "Baby"
  | "Sparkles"
  | "Bone"
  | "Stethoscope"
  | "Activity"
  | "Pill"
  | "Syringe"
  | "Eye"
  | "Ear"
  | "Droplets"
  | "Wind"
  | "Microscope"
  | "Smile"
  | "Shield";

function normalise(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Resolve a department's `icon` or `slug` value to a fixed icon key. */
export function resolveDepartmentIconKey(
  icon?: string | null,
  slug?: string | null
): DepartmentIconKey {
  const fromIcon = icon ? normalise(icon) : "";
  if (fromIcon && EXACT_KEYS[fromIcon]) {
    return EXACT_KEYS[fromIcon] as DepartmentIconKey;
  }
  const key = fromIcon || (slug ? normalise(slug) : "");
  if (!key) return "Stethoscope";
  if (EXACT_KEYS[key]) return EXACT_KEYS[key] as DepartmentIconKey;

  // Tolerant fallbacks for backend-provided names such as "fa-heart-pulse".
  if (key.includes("heart") && (key.includes("pulse") || key.includes("cardio"))) return "HeartPulse";
  if (key.includes("cardio")) return "HeartPulse";
  if (key.includes("brain") || key.includes("neuro")) return "Brain";
  if (key.includes("baby") || key.includes("pediat") || key.includes("child")) return "Baby";
  if (key.includes("derma") || key.includes("skin") || key.includes("sparkle")) return "Sparkles";
  if (key.includes("bone") || key.includes("ortho")) return "Bone";
  if (key.includes("eye")) return "Eye";
  if (key.includes("ear") || key === "ent") return "Ear";
  if (key.includes("tooth") || key.includes("dental") || key.includes("smile")) return "Smile";
  if (key.includes("diabet") || key.includes("droplet") || key.includes("hormone")) return "Droplets";
  if (key.includes("lung") || key.includes("respir") || key.includes("wind")) return "Wind";
  if (key.includes("pill") || key.includes("pharm")) return "Pill";
  if (key.includes("stethoscope") || key.includes("general") || key.includes("medicine")) {
    return "Stethoscope";
  }
  if (key.includes("shield") || key.includes("prevent")) return "Shield";
  if (key.includes("heart") || key.includes("gyn")) return "Heart";

  // If the icon wasn't recognised, give the slug one more chance.
  if (fromIcon && slug) {
    const fromSlug = EXACT_KEYS[normalise(slug)];
    if (fromSlug) return fromSlug as DepartmentIconKey;
  }
  return "Stethoscope";
}

export function DepartmentIcon({
  icon,
  slug,
  className,
}: {
  icon?: string | null;
  slug?: string | null;
  className?: string;
}) {
  const classes = cn("size-5", className);
  const key = resolveDepartmentIconKey(icon, slug);

  switch (key) {
    case "HeartPulse":
      return <HeartPulse className={classes} aria-hidden="true" />;
    case "Heart":
      return <Heart className={classes} aria-hidden="true" />;
    case "Brain":
      return <Brain className={classes} aria-hidden="true" />;
    case "Baby":
      return <Baby className={classes} aria-hidden="true" />;
    case "Sparkles":
      return <Sparkles className={classes} aria-hidden="true" />;
    case "Bone":
      return <Bone className={classes} aria-hidden="true" />;
    case "Activity":
      return <Activity className={classes} aria-hidden="true" />;
    case "Pill":
      return <Pill className={classes} aria-hidden="true" />;
    case "Syringe":
      return <Syringe className={classes} aria-hidden="true" />;
    case "Eye":
      return <Eye className={classes} aria-hidden="true" />;
    case "Ear":
      return <Ear className={classes} aria-hidden="true" />;
    case "Droplets":
      return <Droplets className={classes} aria-hidden="true" />;
    case "Wind":
      return <Wind className={classes} aria-hidden="true" />;
    case "Microscope":
      return <Microscope className={classes} aria-hidden="true" />;
    case "Smile":
      return <Smile className={classes} aria-hidden="true" />;
    case "Shield":
      return <Shield className={classes} aria-hidden="true" />;
    case "Stethoscope":
    default:
      return <Stethoscope className={classes} aria-hidden="true" />;
  }
}
