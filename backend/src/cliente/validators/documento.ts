import { registerDecorator, type ValidationOptions } from 'class-validator';

export const limparDocumento = (valor: string) => valor.replace(/\D/g, '');

const digitoVerificador = (base: string, pesos: number[]) => {
  const soma = pesos.reduce((s, peso, i) => s + Number(base[i]) * peso, 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
};

/** CPF com 11 dígitos e dígitos verificadores corretos. */
export function cpfValido(cpf: string) {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const d1 = digitoVerificador(cpf, [10, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = digitoVerificador(cpf, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
  return cpf.endsWith(`${d1}${d2}`);
}

/** CNPJ com 14 dígitos e dígitos verificadores corretos. */
export function cnpjValido(cnpj: string) {
  if (!/^\d{14}$/.test(cnpj) || /^(\d)\1{13}$/.test(cnpj)) return false;
  const d1 = digitoVerificador(cnpj, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = digitoVerificador(cnpj, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return cnpj.endsWith(`${d1}${d2}`);
}

export const documentoValido = (documento: string) =>
  documento.length === 11 ? cpfValido(documento) : cnpjValido(documento);

/** CPF (11 dígitos) ou CNPJ (14 dígitos), só números, com dígitos verificadores válidos. */
export function IsDocumento(opcoes?: ValidationOptions) {
  return (objeto: object, propriedade: string) =>
    registerDecorator({
      name: 'isDocumento',
      target: objeto.constructor,
      propertyName: propriedade,
      options: {
        message: 'Informe um CPF ou CNPJ válido, só com números.',
        ...opcoes,
      },
      validator: {
        validate: (valor: unknown) =>
          typeof valor === 'string' &&
          /^\d+$/.test(valor) &&
          documentoValido(valor),
      },
    });
}
