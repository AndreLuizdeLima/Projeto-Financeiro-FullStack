/** CPF/CNPJ e telefone: limpeza, máscara e validação dos dígitos. */
export const somenteDigitos = (valor: string) => valor.replace(/\D/g, "");

const digitoVerificador = (base: string, pesos: number[]) => {
  const soma = pesos.reduce((s, peso, i) => s + Number(base[i]) * peso, 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
};

export const cpfValido = (cpf: string) => {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const d1 = digitoVerificador(cpf, [10, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = digitoVerificador(cpf, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
  return cpf.endsWith(`${d1}${d2}`);
};

export const cnpjValido = (cnpj: string) => {
  if (!/^\d{14}$/.test(cnpj) || /^(\d)\1{13}$/.test(cnpj)) return false;
  const d1 = digitoVerificador(cnpj, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = digitoVerificador(cnpj, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return cnpj.endsWith(`${d1}${d2}`);
};

export const documentoValido = (documento: string) =>
  documento.length === 11 ? cpfValido(documento) : cnpjValido(documento);

export const formatarCnpj = (valor: string) =>
  somenteDigitos(valor)
    .slice(0, 14)
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");

/** Máscara de CPF até 11 dígitos; a partir do 12º, de CNPJ. */
export const formatarDocumento = (valor: string) => {
  const d = somenteDigitos(valor);
  if (d.length > 11) return formatarCnpj(d);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
};

export const tipoPessoa = (documento: string) =>
  somenteDigitos(documento).length === 11 ? "CPF" : "CNPJ";

export const formatarTelefone = (valor: string) => {
  const d = somenteDigitos(valor).slice(0, 11);
  if (d.length <= 2) return d.replace(/^(\d{1,2})/, "($1");
  const meio = d.length === 11 ? 5 : 4;
  return `(${d.slice(0, 2)}) ${d.slice(2, 2 + meio)}${d.length > 2 + meio ? `-${d.slice(2 + meio)}` : ""}`;
};
