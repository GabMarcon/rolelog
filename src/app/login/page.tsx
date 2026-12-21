import { ShieldCheck } from "lucide-react";
import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <div className="flex flex-col gap-6 py-4">
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-400 ring-1 ring-violet-500/30">
          <ShieldCheck className="size-6" strokeWidth={1.75} />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-50">
          RoleLog
        </h1>
        <p className="text-sm text-zinc-400">
          Memórias, pérolas e retrospectivas do grupo.
        </p>
      </div>

      <LoginForm />
    </div>
  );
}
