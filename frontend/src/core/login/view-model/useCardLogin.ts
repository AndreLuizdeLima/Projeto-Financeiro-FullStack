import { useCallback, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { useAuth } from "@/auth/useAuth";
import { ApiError } from "@/lib/http";
import { mensagemDeErro } from "@/lib/erros";
import { toast } from "@/components/ui/toast";
import { login } from "../model/login";

type FormValueInputType = { email: string; password: string };

export const useCardLogin = () => {
  const [formValue, setFormValue] = useState<FormValueInputType>({
    email: "",
    password: "",
  });
  const pending = useRef(false);
  const auth = useAuth();
  const navigate = useNavigate();
  const mutation = useMutation({
    meta: { erroInline: true },
    mutationFn: login,
  });
  const handleSetFormValue = useCallback(
    (key: keyof FormValueInputType, value: string) => {
      setFormValue((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  async function submitForm() {
    if (pending.current) return;
    pending.current = true;
    const generation = auth.getGeneration();
    try {
      const tokens = await mutation.mutateAsync(formValue);
      if (auth.login(tokens, generation)) navigate("/", { replace: true });
    } catch (cause) {
      if (auth.getGeneration() === generation)
        toast.add({
          type: "error",
          title: "Erro ao fazer login",
          description: mensagemDeErro(
            cause instanceof ApiError ? cause : null,
            "Não foi possível entrar. Tente novamente.",
          ),
        });
    } finally {
      pending.current = false;
    }
  }

  return {
    formValue,
    handleSetFormValue,
    submitForm,
    isSubmitting: mutation.isPending,
  };
};
