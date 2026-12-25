import { ErroDeRegra } from "../erros.ts";

type Campos = Record<string, unknown>;

/** Número dentro de mensagem, como a pessoa o lê: "1.000" (FR11). */
export const comMilhar = (numero: number) => numero.toLocaleString("pt-BR");

/** O corpo do pedido precisa ser um objeto JSON; campo desconhecido é recusado, para não ser ignorado em silêncio. */
export function objeto(dados: unknown, conhecidos: string[]): Campos {
  if (typeof dados !== "object" || dados === null || Array.isArray(dados)) throw new ErroDeRegra("invalido", "Os dados enviados não são um objeto.");
  const estranho = Object.keys(dados).find((c) => !conhecidos.includes(c));
  if (estranho !== undefined) throw new ErroDeRegra("invalido", "Há um campo que este pedido não aceita.", estranho.slice(0, 40));
  return dados as Campos;
}

/** O que não aparece na tela: U+200B, U+00AD, U+FEFF… */
const INVISIVEL = /[\p{Cf}\p{Default_Ignorable_Code_Point}]/gu;
export const semInvisivel = (valor: string) => valor.replace(INVISIVEL, "");

/** Texto numa linha só, sem caractere de controle nem invisível, com acento numa forma única. Emoji composto e escrita precisam de U+200D e U+200C, que ficam. */
export function texto(campos: Campos, campo: string, rotulo: string, min: number, max: number): string {
  const valor = campos[campo];
  if (typeof valor !== "string") throw new ErroDeRegra("invalido", `${rotulo}: informe um texto.`, campo);
  let limpo = valor.toWellFormed().replace(/(?![\u200C\u200D])\p{Cf}/gu, "").normalize("NFC").replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, " ").trim();
  // Só com invisíveis, é vazio.
  if (semInvisivel(limpo).trim() === "") limpo = "";
  if (limpo.length < min) throw new ErroDeRegra("invalido", min === 1 ? `${rotulo}: preencha este campo.` : `${rotulo}: use pelo menos ${min} caracteres.`, campo);
  if (limpo.length > max) throw new ErroDeRegra("invalido", `${rotulo}: use no máximo ${max} caracteres.`, campo);
  return limpo;
}

/** Texto que se compara: sem nenhum invisível, para dois iguais na tela não virarem dois. */
export function codigo(campos: Campos, campo: string, rotulo: string, min: number, max: number): string {
  const valor = campos[campo];
  return texto({ [campo]: typeof valor === "string" ? semInvisivel(valor) : valor }, campo, rotulo, min, max);
}

export function inteiro(campos: Campos, campo: string, rotulo: string, min: number, max: number): number {
  const valor = campos[campo];
  if (typeof valor !== "number" || !Number.isSafeInteger(valor)) throw new ErroDeRegra("invalido", `${rotulo}: informe um número inteiro.`, campo);
  if (valor < min || valor > max) throw new ErroDeRegra("invalido", `${rotulo}: use um número de ${comMilhar(min)} a ${comMilhar(max)}.`, campo);
  return valor;
}

export function opcao<T extends string>(campos: Campos, campo: string, rotulo: string, opcoes: readonly T[]): T {
  const valor = opcoes.find((o) => o === campos[campo]);
  if (valor === undefined) throw new ErroDeRegra("invalido", `${rotulo}: escolha ${opcoes.join(" ou ")}.`, campo);
  return valor;
}

export function booleano(campos: Campos, campo: string, rotulo: string): boolean {
  const valor = campos[campo];
  if (typeof valor !== "boolean") throw new ErroDeRegra("invalido", `${rotulo}: informe sim ou não.`, campo);
  return valor;
}
