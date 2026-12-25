export type CodigoDeErro =
  | "invalido" | "credenciais" | "sem-sessao" | "proibido" | "nao-encontrado"
  | "sku-repetido" | "usuario-repetido" | "saldo-insuficiente" | "tem-saldo"
  | "ja-estornado" | "estorno-de-estorno" | "versao-antiga" | "chave-repetida" | "ultimo-admin" | "ja-desfeita"
  | "muitas-tentativas";

/** Recusa esperada de uma regra: a mensagem vai para a tela como está. Qualquer outro erro é defeito e vira 500. */
export class ErroDeRegra extends Error {
  readonly codigo: CodigoDeErro;
  readonly campo: string | undefined;
  /** Em `muitas-tentativas`: segundos até poder tentar de novo. */
  readonly esperar: number | undefined;
  constructor(codigo: CodigoDeErro, mensagem: string, campo?: string, esperar?: number) {
    super(mensagem);
    this.codigo = codigo;
    this.campo = campo;
    this.esperar = esperar;
  }
}
