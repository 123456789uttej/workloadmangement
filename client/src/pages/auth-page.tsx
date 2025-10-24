import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Redirect, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { motion } from "framer-motion";
import { Hospital, LogIn, User } from "lucide-react";

export default function AuthPage() {
  const { user, loginMutation } = useAuth();
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });

  if (user) {
    return <Redirect to="/" />;
  }

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate(loginForm);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-secondary/5 flex">
      {/* Left side - Auth forms */}
      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <Card className="border-border shadow-2xl">
            <CardHeader className="text-center">
              <div className="mx-auto w-16 h-16 bg-primary rounded-full flex items-center justify-center mb-4">
                <Hospital className="text-primary-foreground text-2xl" />
              </div>
              <CardTitle className="text-2xl font-bold text-foreground">Admin Login</CardTitle>
              <p className="text-muted-foreground">Access your admin portal</p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    type="text"
                    placeholder="Enter your username"
                    value={loginForm.username}
                    onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                    required
                    data-testid="input-username"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    required
                    data-testid="input-password"
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={loginMutation.isPending}
                  data-testid="button-login"
                >
                  {loginMutation.isPending ? "Logging in..." : "Login as Admin"}
                </Button>
              </form>
              <div className="mt-4 text-center">
                <Link href="/doctor-login" className="text-primary hover:underline">
                  <User className="w-4 h-4 inline mr-2" />
                  Doctor Login
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Right side - Hero section */}
      <div className="flex-1 bg-primary/10 flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-center max-w-lg"
        >
          <div className="mx-auto w-24 h-24 bg-primary rounded-full flex items-center justify-center mb-6">
            <Hospital className="text-primary-foreground text-4xl" />
          </div>
          <h2 className="text-3xl font-bold text-foreground mb-4">
            Hospital Workload Management
          </h2>
          <p className="text-lg text-muted-foreground mb-6">
            Streamline your hospital operations with our comprehensive management system.
            Track patients, manage doctor workloads, and optimize room utilization.
          </p>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="bg-card/50 rounded-lg p-4">
              <div className="font-semibold text-foreground">Patient Management</div>
              <div className="text-muted-foreground">Track and manage patient records</div>
            </div>
            <div className="bg-card/50 rounded-lg p-4">
              <div className="font-semibold text-foreground">Doctor Workload</div>
              <div className="text-muted-foreground">Monitor staff assignments</div>
            </div>
            <div className="bg-card/50 rounded-lg p-4">
              <div className="font-semibold text-foreground">Room Utilization</div>
              <div className="text-muted-foreground">Optimize bed management</div>
            </div>
            <div className="bg-card/50 rounded-lg p-4">
              <div className="font-semibold text-foreground">Analytics</div>
              <div className="text-muted-foreground">Data-driven insights</div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
