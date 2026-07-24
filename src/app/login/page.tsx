import { AuthLayout } from "@/components/auth/auth-layout";
import { LoginForm } from "@/components/auth/login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { expirada, linkInvalido } = await searchParams;

  return (
    <AuthLayout>
      <LoginForm
        sessaoExpirada={expirada === "1"}
        linkInvalido={linkInvalido === "1"}
      />
    </AuthLayout>
  );
}
