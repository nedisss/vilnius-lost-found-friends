import {
  Backpack,
  Gem,
  Headphones,
  IdCard,
  KeyRound,
  Package,
  PawPrint,
  Shirt,
  Smartphone,
  ToyBrick,
  Wallet,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  telefonas: Smartphone,
  pinigine: Wallet,
  raktai: KeyRound,
  dokumentai: IdCard,
  krepsys: Backpack,
  drabuziai: Shirt,
  papuosalai: Gem,
  elektronika: Headphones,
  zaislai: ToyBrick,
  gyvunai: PawPrint,
  kita: Package,
};

export function CategoryIcon({ category, className }: { category: string; className?: string }) {
  const Icon = ICONS[category] ?? Package;
  return <Icon className={className} aria-hidden="true" />;
}
