import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <div className="flex flex-col gap-6 py-6">
      <div className="flex flex-col items-center gap-3 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/icons/role_horizontal.png"
          alt="Role"
          className="h-12 w-auto rounded-xl object-contain mix-blend-lighten"
        />
        <p className="text-sm text-zinc-400">
          Memórias, pérolas e retrospectivas do grupo.
        </p>
      </div>

      <LoginForm />
    </div>
  );
}
