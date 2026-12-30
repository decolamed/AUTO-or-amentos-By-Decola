/** P0001 são mensagens escritas por nós no banco; o resto não é mostrado ao usuário. */
export function mensagemErro(erro: { code?: string; message: string }) {
  if (erro.code === "P0001") return erro.message;
  if (erro.code === "23505") return "Já existe um item com esse nome.";
  if (erro.code === "23514") return "Algum campo está inválido ou longo demais.";
  console.error(erro.code, erro.message);
  return "Algo deu errado. Tente de novo.";
}
