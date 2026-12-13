import { LogOut, ShieldCheck, UserCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { logoutUser } from "@/store/slices/authSlice";

export function DashboardPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user, status } = useAppSelector((state) => state.auth);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    toast.success("Logged out successfully");
    navigate("/login", { replace: true });
  };

  return (
    <main className="min-h-screen bg-[#f4f8f6] p-4 sm:p-8 flex items-center justify-center">
      <Card className="w-full max-w-lg border-[#dde8e3] shadow-md">
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="text-xl text-[#244b3e] flex items-center gap-2">
              <UserCheck className="size-5 text-primary" />
              Clinic Queue Dashboard
            </CardTitle>
            <CardDescription>
              Signed in and connected to the Clinic Queue API.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            disabled={status === "loading"}
          >
            <LogOut className="size-4" />
            Logout
          </Button>
        </CardHeader>

        {user && (
          <CardContent className="space-y-3 text-sm">
            <div className="rounded-xl bg-[#f3f7f5] p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Name</span>
                <span className="font-medium text-[#244b3e]">{user.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Email</span>
                <span className="font-medium text-[#244b3e]">{user.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Role</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold uppercase text-primary">
                  <ShieldCheck className="size-3.5" />
                  {user.role}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Clinic ID</span>
                <span className="font-medium text-[#244b3e]">
                  #{user.clinicId}
                </span>
              </div>
            </div>
          </CardContent>
        )}
      </Card>
    </main>
  );
}
