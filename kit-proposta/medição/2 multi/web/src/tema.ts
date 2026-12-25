// Roda no <head>, fora de módulo, para a página não piscar no tema errado.
try {
  const guardado = localStorage.getItem("tema");
  if (guardado === "claro" || guardado === "escuro") document.documentElement.dataset.tema = guardado;
} catch (erro) {
  console.warn("O navegador não deixou ler o tema guardado.", erro);
}
