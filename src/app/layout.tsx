import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import BotonReportes from "@/components/BotonReportes";
import Sidebar from "@/components/Sidebar";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Cementerio General de Potosí",
  description: "Sistema de Gestión Administrativa",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-screen bg-base-200">
        <div className="drawer lg:drawer-open">
          <input id="drawer" type="checkbox" className="drawer-toggle" />
          <div className="drawer-content flex flex-col">
            <nav className="navbar bg-base-100 shadow-sm no-print lg:hidden">
              <div className="flex-none">
                <label htmlFor="drawer" className="btn btn-square btn-ghost">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="inline-block w-6 h-6 stroke-current">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </label>
              </div>
              <div className="flex-1 font-bold text-lg">Cementerio Gral. de Potosí</div>
            </nav>
            <main className="flex-1 p-4 lg:p-6">{children}</main>
            <BotonReportes />
          </div>
          <div className="drawer-side">
            <label htmlFor="drawer" className="drawer-overlay" />
            <Sidebar />
          </div>
        </div>
      </body>
    </html>
  );
}
