import { LoginForm } from "@/components/auth/login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { expirada } = await searchParams;

  return (
    <main className="flex min-h-full flex-1 items-center justify-center bg-background px-4">
      <LoginForm sessaoExpirada={expirada === "1"} />
    </main>
  );
}
