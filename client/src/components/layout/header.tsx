import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Bell, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const pagetitles = {
  "/": "Dashboard",
  "/patients": "Patients Management",
  "/doctors": "Doctors Management", 
  "/rooms": "Rooms Management",
  "/reports": "Reports & Analytics",
};

export default function Header() {
  const { user } = useAuth();
  const [location] = useLocation();
  
  const currentPageTitle = pagetitles[location as keyof typeof pagetitles] || "Dashboard";
  const currentDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-card border-b border-border px-6 py-4"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground" data-testid="header-title">
            {currentPageTitle}
          </h1>
          <p className="text-muted-foreground" data-testid="header-date">
            Today is {currentDate}
          </p>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* Notifications */}
          <div className="relative">
            <Button variant="ghost" size="sm" className="relative" data-testid="button-notifications">
              <Bell className="w-5 h-5" />
              <Badge 
                variant="destructive" 
                className="absolute -top-1 -right-1 w-5 h-5 p-0 flex items-center justify-center text-xs"
              >
                3
              </Badge>
            </Button>
          </div>

          {/* User Info */}
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
              <User className="text-primary-foreground text-sm" />
            </div>
            <span className="text-sm font-medium text-foreground" data-testid="header-username">
              {user?.username || "Admin User"}
            </span>
          </div>
        </div>
      </div>
    </motion.header>
  );
}
