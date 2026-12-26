import "server-only";
import type Anthropic from "@anthropic-ai/sdk";

/**
 * Extrai o texto de uma resposta da Claude API juntando os blocos de
 * tipo "text" em `res.content` — nunca assume que é `content[0]`. Modelos
 * mais novos podem anteceder o texto com outros tipos de bloco (ex:
 * thinking/reasoning), e o padrão antigo `content[0]?.type === "text" ?
 * content[0].text : fallback` caía silenciosamente no fallback nesse caso,
 * fazendo a análise inteira vir vazia/"{}" mesmo com a IA tendo gerado a
 * resposta certa (bug real: Diagnóstico Estratégico voltando "{}" em toda
 * probabilidade/pontos fortes/estratégia).
 *
 * Junta todos, não só o primeiro: quando a API troca de modelo no meio da
 * resposta (fallback de recusa, ver ia-opus.ts), o texto continua num
 * segundo bloco.
 */
export function extractText(res: Anthropic.Message): string {
  return res.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
}
