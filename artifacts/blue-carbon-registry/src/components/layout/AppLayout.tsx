import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Leaf, 
  Users, 
  Database, 
  Menu,
  X 
} from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: Leaf },
  { href: "/stakeholders", label: "Stakeholders", icon: Users },
];

export function AppLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/" && location !== "/") return false;
    return location.startsWith(href);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row relative overflow-hidden">
      {/* Background Decorative Mesh */}
      <div className="absolute top-0 left-0 w-full h-96 opacity-30 pointer-events-none -z-10 mix-blend-multiply">
        <img 
          src={`${import.meta.env.BASE_URL}images/ocean-hero-bg.png`} 
          alt="Ocean abstract" 
          className="w-full h-full object-cover mask-image-gradient-b"
        />
      </div>

      {/* Mobile Header */}
      <div className="md:hidden glass-panel sticky top-0 z-40 flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-2">
          <img src={`${import.meta.env.BASE_URL}images/registry-logo.png`} alt="Logo" className="w-8 h-8 object-contain" />
          <span className="font-display font-bold text-lg text-primary tracking-tight">Blue Carbon</span>
        </div>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2 text-slate-600 hover:text-primary">
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="md:hidden fixed inset-0 z-30 pt-20 bg-background/95 backdrop-blur-xl"
          >
            <nav className="flex flex-col p-4 gap-2">
              {NAV_ITEMS.map((item) => (
                <Link 
                  key={item.href} 
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-4 py-4 rounded-xl text-base font-medium transition-all duration-200",
                    isActive(item.href) 
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" 
                      : "text-slate-600 hover:bg-slate-100 hover:text-primary"
                  )}
                >
                  <item.icon size={20} />
                  {item.label}
                </Link>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-72 glass-panel border-r shrink-0 min-h-screen sticky top-0">
        <div className="p-8 flex flex-col items-center justify-center border-b border-border/50">
          <img src={`${import.meta.env.BASE_URL}images/registry-logo.png`} alt="Logo" className="w-16 h-16 object-contain mb-3 drop-shadow-md" />
          <h1 className="font-display font-bold text-xl text-primary text-center leading-tight">Blue Carbon<br/>Registry</h1>
          <p className="text-xs text-muted-foreground mt-2 font-medium tracking-wider uppercase">Blockchain POPI</p>
        </div>
        <nav className="flex-1 p-4 flex flex-col gap-2">
          {NAV_ITEMS.map((item) => (
            <Link 
              key={item.href} 
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300",
                isActive(item.href) 
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25 translate-x-1" 
                  : "text-slate-600 hover:bg-white hover:text-primary hover:shadow-md hover:-translate-y-0.5 border border-transparent hover:border-border/50"
              )}
            >
              <item.icon size={18} />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="p-6 border-t border-border/50">
          <div className="bg-gradient-to-br from-secondary/10 to-primary/10 rounded-xl p-4 border border-primary/10">
            <div className="flex items-center gap-2 text-primary font-semibold mb-1">
              <Database size={16} />
              <span>System Status</span>
            </div>
            <p className="text-xs text-muted-foreground">Blockchain Node: <span className="text-emerald-600 font-bold">Online</span></p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 w-full relative z-10 p-4 md:p-8 lg:p-10 max-w-[1600px] mx-auto overflow-y-auto">
        <motion.div
          key={location}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          {children}
        </motion.div>
      </main>
    </div>
  );
}
