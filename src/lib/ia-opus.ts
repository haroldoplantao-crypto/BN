import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import type { MessageStream } from "@anthropic-ai/sdk/lib/MessageStream";

/**
 * Modelo das tarefas de raciocínio jurídico e leitura de documento difícil.
 * Extração simples continua em Haiku, direto em cada chamada.
 *
 * Exige retenção de dados de 30 dias na organização da Anthropic: conta com
 * retenção zero recebe erro 400 (nesse caso, usar "claude-opus-5-5").
 */
export const MODELO_OPUS = "claude-opus-5-6";

type ParamsOpus = Omit<Anthropic.MessageStreamParams, "model">;

/**
 * Única porta de entrada pro Opus. Sempre em streaming: o raciocínio não pode
 * ser desligado neste modelo e conta dentro de max_tokens, então a resposta
 * pode demorar a começar.
 *
 * - effort explícito: o padrão deste modelo é "medium" (o do Sonnet 5 era
 *   "high"); fica escrito aqui pra ser ajustado de propósito.
 * - fallbacks "default": se um classificador de segurança recusar o pedido, a
 *   própria API tenta de novo em outro modelo Claude, na mesma chamada. O SDK
 *   instalado ainda não tem esse campo no tipo, daí o cast.
 */
export function streamOpus(
  client: Anthropic,
  params: ParamsOpus
): MessageStream {
  return client.messages.stream(
    {
      output_config: { effort: "medium" },
      ...params,
      model: MODELO_OPUS,
      fallbacks: "default",
    } as Anthropic.MessageStreamParams,
    { headers: { "anthropic-beta": "server-side-fallback-2026-07-01" } }
  );
}

/**
 * Recusa chega como HTTP 200 com stop_reason "refusal" e texto vazio ou
 * parcial. Sem esta checagem ela passaria por resposta normal — em
 * corrigirPeticao, por exemplo, a petição original voltaria como "corrigida".
 */
export function garantirSemRecusa(
  res: Pick<Anthropic.Message, "stop_reason">
): void {
  if (res.stop_reason === "refusal") {
    throw new Error("A IA recusou este pedido (stop_reason=refusal).");
  }
}
