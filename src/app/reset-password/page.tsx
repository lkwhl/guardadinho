import { redirect } from "next/navigation";

import { AuthLayout } from "@/components/auth/auth-layout";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { createClient } from "@/lib/supabase/server";

export default async function ResetPasswordPage() {
  // RF15 — exige a sessão de recuperação estabelecida por
  // /auth/callback; sem ela, não há como saber qual senha está sendo
  // redefinida. Fora de PUBLIC_PAGE_ROUTES (src/proxy.ts) de propósito:
  // essa checagem precisa mirar em /forgot-password, não em /login.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/forgot-password");
  }

  return (
    <AuthLayout>
      <ResetPasswordForm />
    </AuthLayout>
  );
}
