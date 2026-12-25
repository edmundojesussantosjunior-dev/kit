// CSV de planilha, sem depender do navegador. Na leitura o separador sai da primeira linha; na escrita é ";" e todo texto com cara de fórmula recebe ' antes (SG13 de protocolos/seguranca.md).

/** O separador mais frequente fora das aspas no primeiro registro; no empate, vale a ordem ";", depois tabulação, depois vírgula; sem nenhum, fica ";". */
function detectarSeparador(texto: string): string {
  const contagem: Record<string, number> = { ";": 0, ",": 0, "\t": 0 };
  let emAspas = false;
  let inicioDeCampo = true;
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charAt(i);
    if (emAspas) {
      if (c !== '"') continue;
      if (texto.charAt(i + 1) === '"') i++;
      else emAspas = false;
    } else if (c === '"' && inicioDeCampo) {
      emAspas = true;
      inicioDeCampo = false;
    } else if (c === ";" || c === "," || c === "\t") {
      contagem[c] = (contagem[c] ?? 0) + 1;
      inicioDeCampo = true;
    } else if (c === "\n" || c === "\r") {
      break;
    } else {
      inicioDeCampo = false;
    }
  }
  let melhor = ";";
  for (const separador of ["\t", ","]) {
    if ((contagem[separador] ?? 0) > (contagem[melhor] ?? 0)) melhor = separador;
  }
  return melhor;
}

/**
 * Lê o CSV inteiro: descarta o BOM, aceita "\n", "\r\n" e "\r", e campo entre aspas com separador, quebra de linha e "" (que vira ").
 * Linha vazia no meio vira [""]; a quebra no fim do arquivo não cria linha; texto vazio devolve [].
 */
export function lerCsv(texto: string): string[][] {
  const t = texto.startsWith("\uFEFF") ? texto.slice(1) : texto;
  if (t === "") return [];
  const separador = detectarSeparador(t);
  const linhas: string[][] = [];
  const n = t.length;
  let i = 0;
  let linhaAtual = 1;
  let campos: string[] = [];
  for (;;) {
    let campo: string;
    if (t[i] === '"') {
      const abertura = linhaAtual;
      i++;
      let inicio = i;
      const pedacos: string[] = [];
      for (;;) {
        const fecha = t.indexOf('"', i);
        if (fecha === -1) throw new Error(`Há aspas abertas e não fechadas a partir da linha ${abertura} do arquivo.`);
        if (t[fecha + 1] === '"') {
          pedacos.push(t.slice(inicio, fecha), '"');
          i = fecha + 2;
          inicio = i;
          continue;
        }
        pedacos.push(t.slice(inicio, fecha));
        i = fecha + 1;
        break;
      }
      // O que vier depois das aspas que fecham, até o separador ou a quebra, fica no campo como está.
      const resto = i;
      while (i < n && t[i] !== separador && t[i] !== "\n" && t[i] !== "\r") i++;
      if (i > resto) pedacos.push(t.slice(resto, i));
      campo = pedacos.join("");
    } else {
      const inicio = i;
      while (i < n && t[i] !== separador && t[i] !== "\n" && t[i] !== "\r") i++;
      campo = t.slice(inicio, i);
    }
    campos.push(campo);
    if (i >= n) {
      linhas.push(campos);
      break;
    }
    if (t[i] === separador) {
      i++;
      continue;
    }
    i += t[i] === "\r" && t[i + 1] === "\n" ? 2 : 1;
    linhas.push(campos);
    if (i >= n) break;
    campos = [];
    linhaAtual++;
  }
  return linhas;
}

const PERIGO_DE_FORMULA = /^[=+\-@\t\r]/;
const PRECISA_DE_ASPAS = /[;"\n\r]/;

function campoDoCsv(valor: string | number): string {
  if (typeof valor === "number") return String(valor);
  const texto = PERIGO_DE_FORMULA.test(valor) ? `'${valor}` : valor;
  return PRECISA_DE_ASPAS.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}

/** Planilha em português: BOM, ";" entre campos e "\r\n" no fim de cada linha. Texto que a planilha executaria como fórmula recebe ' na frente; número nunca. */
export function escreverCsv(linhas: (string | number)[][]): string {
  const partes = ["\uFEFF"];
  for (const linha of linhas) partes.push(linha.map(campoDoCsv).join(";"), "\r\n");
  return partes.join("");
}
