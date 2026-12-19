import { Outlet, createRootRoute } from "@tanstack/react-router";
import { Toaster } from "sonner";
import { AuthProvider } from "@/contexts/auth-context";
import { BrandingProvider } from "@/contexts/branding-context";
import { TenantProvider } from "@/contexts/tenant-context";
import { QueryProvider } from "@/lib/query";

export const Route = createRootRoute({
  component: RootComponent,
});

function RootComponent() {
  return (
    <QueryProvider>
      <AuthProvider>
        <TenantProvider>
          <BrandingProvider>
            <Outlet />
            <Toaster />
          </BrandingProvider>
        </TenantProvider>
      </AuthProvider>
    </QueryProvider>
  );
}
