'use client';

import {
  Dices, Mountain, Waves, Palmtree, Tent, Plane, Ship, Car,
  Bike, Wine, Beer, Cake, Pizza, Gift, PartyPopper, Music,
  Gamepad2, Film, Dumbbell, Trophy, Heart, Sparkles, Snowflake, Flame,
  type LucideIcon,
} from 'lucide-react';

// Map stored icon_name -> component. Keep in sync with ICON_OPTIONS in types/index.ts.
const ICON_MAP: Record<string, LucideIcon> = {
  'dices': Dices,
  'mountain': Mountain,
  'waves': Waves,
  'palmtree': Palmtree,
  'tent': Tent,
  'plane': Plane,
  'ship': Ship,
  'car': Car,
  'bike': Bike,
  'wine': Wine,
  'beer': Beer,
  'cake': Cake,
  'pizza': Pizza,
  'gift': Gift,
  'party-popper': PartyPopper,
  'music': Music,
  'gamepad-2': Gamepad2,
  'film': Film,
  'dumbbell': Dumbbell,
  'trophy': Trophy,
  'heart': Heart,
  'sparkles': Sparkles,
  'snowflake': Snowflake,
  'flame': Flame,
};

type Props = {
  name?: string | null;
  color?: string | null;
  size?: number;
  className?: string;
};

export default function EventIcon({ name, color, size = 20, className }: Props) {
  if (!name) return null;
  const Icon = ICON_MAP[name];
  if (!Icon) return null;
  return <Icon size={size} color={color ?? 'currentColor'} className={className} strokeWidth={1.75} />;
}
