"use client";

import { useActionState, useEffect } from "react";
import { Check, Loader2, LogOut, Pencil, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  signOutAction,
  updateNicknameAction,
  type ProfileActionState,
} from "./actions";

const initialState: ProfileActionState = {};

export function ProfileForm({
  currentNickname,
  currentPixKey,
}: {
  currentNickname: string;
  currentPixKey: string | null;
}) {
  const [state, formAction, isPending] = useActionState(
    updateNicknameAction,
    initialState
  );

  useEffect(() => {
    if (state.error) {
      toast.error(state.error);
    }
    if (state.success) {
      toast.success(state.success);
    }
  }, [state]);

  return (
    <div className="space-y-4">
      <form action={formAction} className="space-y-3.5">
        <div className="space-y-1.5">
          <label
            htmlFor="profile-nickname"
            className="flex items-center gap-1.5 text-xs font-medium text-zinc-300"
          >
            <Pencil className="size-3.5 text-zinc-400" strokeWidth={1.75} />
            Apelido
          </label>
          <Input
            id="profile-nickname"
            name="nickname"
            type="text"
            defaultValue={currentNickname}
            required
            minLength={2}
            className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="profile-pix-key"
            className="flex items-center gap-1.5 text-xs font-medium text-zinc-300"
          >
            <Wallet className="size-3.5 text-pink-400" strokeWidth={1.75} />
            Chave Pix (opcional)
          </label>
          <Input
            id="profile-pix-key"
            name="pix_key"
            type="text"
            defaultValue={currentPixKey ?? ""}
            placeholder="CPF, e-mail, celular ou chave aleatória"
            className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
          />
          <p className="text-[11px] text-zinc-500">
            Usada no Racha-Conta para facilitar acertos entre o grupo.
          </p>
        </div>

        <Button
          type="submit"
          disabled={isPending}
          className="w-full rounded-xl bg-pink-500 text-zinc-50 hover:bg-pink-600"
        >
          {isPending ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" />
              Salvando...
            </>
          ) : (
            <>
              <Check className="mr-2 size-4" strokeWidth={2} />
              Salvar perfil
            </>
          )}
        </Button>
      </form>

      <div className="border-t border-zinc-800 pt-4">
        <form action={signOutAction}>
          <Button
            type="submit"
            variant="outline"
            className="w-full rounded-xl border-zinc-800 bg-zinc-950 text-red-400 hover:bg-red-500/10 hover:text-red-300"
          >
            <LogOut className="mr-2 size-4" strokeWidth={1.75} />
            Sair da conta
          </Button>
        </form>
      </div>
    </div>
  );
}
