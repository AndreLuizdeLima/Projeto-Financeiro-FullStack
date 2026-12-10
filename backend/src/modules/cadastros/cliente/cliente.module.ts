import { PessoasController } from './pessoas.controller';
import { Module } from '@nestjs/common';
import { ClienteService } from './cliente.service';
import { ClienteController } from './cliente.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '@/core/auth/auth.module';
import { User } from '@/core/users/entities/user.entity';
import { Cliente } from './entities/cliente.entity';

@Module({
  controllers: [ClienteController, PessoasController],
  imports: [TypeOrmModule.forFeature([Cliente, User]), AuthModule],
  providers: [ClienteService],
  exports: [ClienteService],
})
export class ClienteModule {}
