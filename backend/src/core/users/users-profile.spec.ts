import { describe, expect, it, jest } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import type { User as UserType } from './entities/user.entity';
import type { AuthenticatedRequest } from '@/core/auth/guards/jwt-auth.guard';
import { HashingService } from '@/core/auth/hashing/hashing.service';

jest.unstable_mockModule('./entities/user.entity', () => ({ User: class {} }));
const { UsersService } =
  (await import('./users.service')) as typeof import('./users.service');
const { UsersController } =
  (await import('./users.controller')) as typeof import('./users.controller');

const setup = (user: Partial<UserType> | null) => {
  const findOne = jest
    .fn<() => Promise<Partial<UserType> | null>>()
    .mockResolvedValue(user);
  const service = new UsersService(
    { findOne } as unknown as Repository<UserType>,
    {} as HashingService,
  );
  return { findOne, service, controller: new UsersController(service) };
};

describe('Perfil do usuário autenticado', () => {
  it('consulta o ID do token e retorna somente id, nome e email', async () => {
    const { controller, findOne } = setup({
      id: 7,
      nome: 'André Lima',
      email: 'andre@example.com',
      passwordHash: 'hash-privado',
      isActive: true,
    });
    const request = {
      user: { sub: 7 },
      params: { id: '99' },
    } as unknown as AuthenticatedRequest;
    await expect(controller.me(request)).resolves.toEqual({
      id: 7,
      nome: 'André Lima',
      email: 'andre@example.com',
    });
    expect(findOne).toHaveBeenCalledWith({
      where: { id: 7, isActive: true },
      select: { id: true, nome: true, email: true },
    });
  });

  it('não retorna perfil se não encontrar usuário ativo', async () => {
    const { service } = setup(null);
    await expect(service.findProfile(7)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
