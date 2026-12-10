import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '@/core/auth/auth.module';
import { ClienteModule } from './cliente/cliente.module';
import { EmpresaController } from './empresa/empresa.controller';
import { Empresa } from './empresa/empresa.entity';

@Module({
  imports: [ClienteModule, AuthModule, TypeOrmModule.forFeature([Empresa])],
  controllers: [EmpresaController],
  exports: [ClienteModule],
})
export class CadastrosModule {}
