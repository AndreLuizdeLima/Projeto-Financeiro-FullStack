import { OperacoesFinanceirasModule } from '@/modules/financeiro/operacoes/financeiro.module';
import { Module } from '@nestjs/common';
import { ContaBancariaService } from './conta-bancaria.service';
import { ContaBancariaController } from './conta-bancaria.controller';
import { AuthModule } from '@/core/auth/auth.module';
import { User } from '@/core/users/entities/user.entity';
import { ContaBancaria } from './entities/conta-bancaria.entity';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  controllers: [ContaBancariaController],
  providers: [ContaBancariaService],
  imports: [
    OperacoesFinanceirasModule,
    TypeOrmModule.forFeature([ContaBancaria, User]),
    AuthModule,
  ],
})
export class ContaBancariaModule {}
