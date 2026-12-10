import { describe, expect, it } from '@jest/globals';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CreateClienteDto } from '../dto/create-cliente.dto';
import { cnpjValido, cpfValido, documentoValido } from './documento';

describe('Validação de CPF e CNPJ', () => {
  it.each(['52998224725', '11144477735'])('aceita CPF válido %s', (cpf) => {
    expect(cpfValido(cpf)).toBe(true);
  });
  it.each(['52998224724', '11111111111', '5299822472', 'abcdefghijk'])(
    'rejeita CPF inválido %s',
    (cpf) => expect(cpfValido(cpf)).toBe(false),
  );
  it.each(['11222333000181', '45997418000153'])(
    'aceita CNPJ válido %s',
    (cnpj) => expect(cnpjValido(cnpj)).toBe(true),
  );
  it.each(['11222333000182', '00000000000000', '1122233300018'])(
    'rejeita CNPJ inválido %s',
    (cnpj) => expect(cnpjValido(cnpj)).toBe(false),
  );
  it('escolhe a regra pelo tamanho do documento', () => {
    expect(documentoValido('52998224725')).toBe(true);
    expect(documentoValido('11222333000181')).toBe(true);
    expect(documentoValido('123')).toBe(false);
  });
});

describe('CreateClienteDto', () => {
  const base = {
    tipo: 'FORNECEDOR',
    razaoSocial: 'Fornecedor Ltda',
    nomeFantasia: 'Fornecedor',
  };
  const erros = async (dados: object) =>
    (await validate(plainToInstance(CreateClienteDto, { ...base, ...dados })))
      .map((e) => e.property)
      .sort();

  it('limpa a máscara do documento e do telefone e transforma vazio em nulo', async () => {
    const dto = plainToInstance(CreateClienteDto, {
      ...base,
      documento: '529.982.247-25',
      telefone: '(11) 98765-4321',
      email: '  ',
      chavePix: ' chave@pix.com ',
    });
    expect(await validate(dto)).toEqual([]);
    expect(dto).toMatchObject({
      documento: '52998224725',
      telefone: '11987654321',
      email: null,
      chavePix: 'chave@pix.com',
    });
  });

  it('rejeita documento, tipo, e-mail, telefone e prazo inválidos', async () => {
    expect(
      await erros({
        documento: '11.222.333/0001-82',
        tipo: 'OUTRO',
        email: 'sem-arroba',
        telefone: '1234',
        prazoPadraoDias: 400,
      }),
    ).toEqual(['documento', 'email', 'prazoPadraoDias', 'telefone', 'tipo']);
  });
});
