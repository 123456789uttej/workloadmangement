import { motion } from "framer-motion";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { 
  Hospital, 
  LayoutDashboard, 
  Users, 
  UserCheck, 
  Bed, 
  BarChart3, 
  LogOut 
} from "lucide-react";
import { Button } from "@/components/ui/button";

const navigationItems = [
  {
    name: "Dashboard",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    name: "Patients",
    href: "/patients",
    icon: Users,
  },
  {
    name: "Doctors",
    href: "/doctors",
    icon: UserCheck,
  },
  {
    name: "Rooms",
    href: "/rooms",
    icon: Bed,
  },
  {
    name: "Reports",
    href: "/reports",
    icon: BarChart3,
  },
];

const flexClipAnimation = {
  initial: { opacity: 0, scale: 0.8, y: 10 },
  animate: { opacity: 1, scale: 1, y: 0 },
  transition: { duration: 0.8, ease: "easeOut" },
};

export default function Sidebar() {
  const [location] = useLocation();
  const { logoutMutation } = useAuth();

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  return (
    <motion.div
      initial={{ x: -300 }}
      animate={{ x: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border"
    >
      <div className="flex flex-col h-full">
        {/* Logo */}
        <div className="flex items-center justify-center h-16 border-b border-border">
          <div className="flex items-center space-x-2">
            <motion.div
              className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center"
              initial={flexClipAnimation.initial}
              animate={flexClipAnimation.animate}
              transition={flexClipAnimation.transition}
            >
              <Hospital className="text-primary-foreground text-sm" />
            </motion.div>
            <motion.span
              className="text-lg font-semibold text-foreground"
              initial={flexClipAnimation.initial}
              animate={flexClipAnimation.animate}
              transition={flexClipAnimation.transition}
            >
              Uttej Multispeciality hospital
            </motion.span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-2">
          {navigationItems.map((item) => {
            const isActive = location === item.href;
            const Icon = item.icon;

            return (
              <Link key={item.href} href={item.href}>
                <motion.div
                  whileHover={{ x: 4 }}
                  whileTap={{ scale: 0.98 }}
                  className={cn(
                    "flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors",
                    isActive
                      ? "bg-primary/10 text-primary border-l-4 border-primary"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  )}
                  data-testid={`nav-${item.name.toLowerCase()}`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.name}</span>
                </motion.div>
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-4 border-t border-border">
          <Button
            variant="ghost"
            onClick={handleLogout}
            disabled={logoutMutation.isPending}
            className="w-full justify-start text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            data-testid="button-logout"
          >
            <LogOut className="w-5 h-5 mr-3" />
            <span className="font-medium">
              {logoutMutation.isPending ? "Logging out..." : "Logout"}
            </span>
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
