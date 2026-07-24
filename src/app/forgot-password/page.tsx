import { AuthLayout } from "@/components/auth/auth-layout";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { linkInvalido } = await searchParams;

  return (
    <AuthLayout>
      <ForgotPasswordForm linkInvalido={linkInvalido === "1"} />
    </AuthLayout>
  );
}
