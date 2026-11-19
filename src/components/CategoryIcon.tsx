import { Router, Cable, Plug, Tv, Wifi, Box, type LucideIcon } from "lucide-react";
const map: Record<string, LucideIcon> = { router: Router, modem: Wifi, tv: Tv, cable: Cable, plug: Plug };
export const ICON_OPTIONS = Object.keys(map);
export function CategoryIcon({ name, className }: { name: string | null; className?: string }) {
  const I = (name && map[name]) || Box;
  return <I className={className} />;
}
