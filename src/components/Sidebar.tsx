'use client';

import { usePathname } from 'next/navigation';
import { Building2, Users, ClipboardList, DollarSign } from 'lucide-react';

const navItems = [
  { href: '/pabellones', label: 'Pabellones', icon: Building2 },
  { href: '/dolientes', label: 'Dolientes', icon: Users },
  { href: '/alquileres', label: 'Alquileres', icon: ClipboardList },
  { href: '/pagos', label: 'Pagos', icon: DollarSign },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="bg-base-100 min-h-full w-64 p-4 flex flex-col gap-4">
      <a href="/" className="text-xl font-bold px-4 pt-4 block hover:opacity-80">
        Cementerio Gral.
      </a>
      <ul className="menu menu-md w-full">
        {navItems.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <a
                href={item.href}
                className={`text-base flex items-center gap-3 ${active ? 'active font-bold' : ''}`}
              >
                <item.icon className={`w-5 h-5 ${active ? 'text-primary' : ''}`} />
                {item.label}
              </a>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
