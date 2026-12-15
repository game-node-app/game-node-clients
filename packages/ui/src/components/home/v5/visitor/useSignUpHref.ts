import { useAuthPath } from "#@/context";
import { useRouter } from "#@/util/link";

/**
 * Sign-up link that comes back to the current page afterwards (the visitor
 * hero's "Criar conta grátis" and "Salvar minha sequência").
 */
export function useSignUpHref() {
  const authPath = useAuthPath();
  const { asPath, pathname } = useRouter();
  const current = asPath ?? pathname;

  return `${authPath}?redirectTo=${encodeURIComponent(current)}`;
}
