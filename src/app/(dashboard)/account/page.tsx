import { ChangePasswordForm } from "@/components/auth/change-password-form";

export default function AccountPage() {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <h1 className="font-serif text-[26px] font-semibold text-ink">Conta</h1>

      <div className="max-w-[380px] space-y-1.5">
        <p className="text-sm text-ink-secondary">
          Troque a senha usada para entrar no Guardadinho.
        </p>
      </div>

      <ChangePasswordForm />
    </div>
  );
}
