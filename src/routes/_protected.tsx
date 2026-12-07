import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/context/AuthContext";
import { useCustomization } from "@/context/CustomizationContext";
import { AppLayout } from "@/components/AppLayout";
import { PageLoading } from "@/components/PageHeader";

export const Route = createFileRoute("/_protected")({
  ssr: false,
  component: ProtectedLayout,
});

function ProtectedLayout() {
  const { user, loading, recovery } = useAuth();
  const { ready } = useCustomization();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      void navigate({ to: "/login", replace: true });
      return;
    }
    if (recovery) {
      void navigate({ to: "/redefinir", replace: true });
    }
  }, [loading, user, recovery, navigate]);

  if (loading || !user || recovery || !ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <PageLoading text="Preparando seu cantinho…" />
      </div>
    );
  }

  return <AppLayout />;
}
