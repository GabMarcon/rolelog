"use client";

import { useActionState, useEffect } from "react";
import {
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Mail,
  User,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  signInAction,
  signUpAction,
  type AuthActionState,
} from "./actions";

const initialState: AuthActionState = {};

export function LoginForm() {
  const [signInState, signInFormAction, signInPending] = useActionState(
    signInAction,
    initialState
  );
  const [signUpState, signUpFormAction, signUpPending] = useActionState(
    signUpAction,
    initialState
  );

  useEffect(() => {
    if (signInState.error) {
      toast.error(signInState.error);
    }
  }, [signInState]);

  useEffect(() => {
    if (signUpState.error) {
      toast.error(signUpState.error);
    }
    if (signUpState.message) {
      toast.success(signUpState.message);
    }
  }, [signUpState]);

  return (
    <Card className="rounded-2xl border-zinc-800 bg-zinc-900/80">
      <CardHeader className="space-y-1">
        <CardTitle className="text-xl text-zinc-50">
          Acesso privado do grupo
        </CardTitle>
        <CardDescription className="text-zinc-400">
          Entre com sua conta ou crie um cadastro usando o código do grupo.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <Tabs defaultValue="signin" className="w-full">
          <TabsList className="grid w-full grid-cols-2 rounded-xl bg-zinc-950 p-1">
            <TabsTrigger
              value="signin"
              className="gap-1.5 rounded-lg data-[state=active]:bg-zinc-800 data-[state=active]:text-zinc-50"
            >
              <LogIn className="size-4" strokeWidth={1.75} />
              Entrar
            </TabsTrigger>
            <TabsTrigger
              value="signup"
              className="gap-1.5 rounded-lg data-[state=active]:bg-zinc-800 data-[state=active]:text-zinc-50"
            >
              <UserPlus className="size-4" strokeWidth={1.75} />
              Criar Conta
            </TabsTrigger>
          </TabsList>

          <TabsContent value="signin" className="mt-4">
            <form action={signInFormAction} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="signin-email"
                  className="flex items-center gap-1.5 text-xs font-medium text-zinc-300"
                >
                  <Mail className="size-3.5 text-zinc-400" strokeWidth={1.75} />
                  Email
                </label>
                <Input
                  id="signin-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="voce@exemplo.com"
                  className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="signin-password"
                  className="flex items-center gap-1.5 text-xs font-medium text-zinc-300"
                >
                  <Lock className="size-3.5 text-zinc-400" strokeWidth={1.75} />
                  Senha
                </label>
                <Input
                  id="signin-password"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Sua senha"
                  className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
                />
              </div>

              {signInState.error && (
                <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {signInState.error}
                </p>
              )}

              <Button
                type="submit"
                disabled={signInPending}
                className="w-full rounded-xl bg-violet-500 text-zinc-50 hover:bg-violet-600"
              >
                {signInPending ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Entrando...
                  </>
                ) : (
                  <>
                    <LogIn className="mr-2 size-4" strokeWidth={1.75} />
                    Entrar
                  </>
                )}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="signup" className="mt-4">
            <form action={signUpFormAction} className="space-y-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="signup-name"
                  className="flex items-center gap-1.5 text-xs font-medium text-zinc-300"
                >
                  <User className="size-3.5 text-zinc-400" strokeWidth={1.75} />
                  Nome
                </label>
                <Input
                  id="signup-name"
                  name="name"
                  type="text"
                  required
                  autoComplete="name"
                  placeholder="Seu nome completo"
                  className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="signup-nickname"
                  className="flex items-center gap-1.5 text-xs font-medium text-zinc-300"
                >
                  <User className="size-3.5 text-zinc-400" strokeWidth={1.75} />
                  Apelido
                </label>
                <Input
                  id="signup-nickname"
                  name="nickname"
                  type="text"
                  required
                  placeholder="Como a galera te chama"
                  className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="signup-email"
                  className="flex items-center gap-1.5 text-xs font-medium text-zinc-300"
                >
                  <Mail className="size-3.5 text-zinc-400" strokeWidth={1.75} />
                  Email
                </label>
                <Input
                  id="signup-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="voce@exemplo.com"
                  className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="signup-password"
                  className="flex items-center gap-1.5 text-xs font-medium text-zinc-300"
                >
                  <Lock className="size-3.5 text-zinc-400" strokeWidth={1.75} />
                  Senha
                </label>
                <Input
                  id="signup-password"
                  name="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  placeholder="Mínimo de 6 caracteres"
                  className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="signup-invite"
                  className="flex items-center gap-1.5 text-xs font-medium text-zinc-300"
                >
                  <KeyRound
                    className="size-3.5 text-violet-400"
                    strokeWidth={1.75}
                  />
                  Código do Grupo
                </label>
                <Input
                  id="signup-invite"
                  name="inviteCode"
                  type="text"
                  required
                  autoComplete="off"
                  placeholder="Digite o código de convite"
                  className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
                />
              </div>

              {signUpState.error && (
                <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {signUpState.error}
                </p>
              )}

              {signUpState.message && (
                <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                  {signUpState.message}
                </p>
              )}

              <Button
                type="submit"
                disabled={signUpPending}
                className="w-full rounded-xl bg-violet-500 text-zinc-50 hover:bg-violet-600"
              >
                {signUpPending ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Criando conta...
                  </>
                ) : (
                  <>
                    <UserPlus className="mr-2 size-4" strokeWidth={1.75} />
                    Criar Conta
                  </>
                )}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
