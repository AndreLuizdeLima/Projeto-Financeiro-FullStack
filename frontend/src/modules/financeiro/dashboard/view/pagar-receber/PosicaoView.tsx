import type { ReactNode } from "react";
import { Link } from "react-router";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Clock,
} from "lucide-react";
import CardInfoIcon from "@/components/CardInfoIcon";
import { moeda } from "../../model/visao-geral";
import {
  quantidadeContas,
  type PagarReceber,
  type PosicaoTipo,
} from "../../model/pagar-receber";
import { percentual } from "../../model/resultado";

const CardLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link
    to={to}
    className="block rounded-xl outline-none transition-shadow hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50"
  >
    {children}
  </Link>
);

const parteVencida = (p: PosicaoTipo) =>
  Number(p.emAberto) === 0
    ? null
    : (Number(p.vencido) / Number(p.emAberto)) * 100;

export const PosicaoView = ({
  dados,
  carregando,
}: {
  dados?: PagarReceber;
  carregando: boolean;
}) => {
  const receber = dados?.posicao.receber;
  const pagar = dados?.posicao.pagar;
  const valor = (v?: string) => (v === undefined ? "—" : moeda(v));

  return (
    <section
      aria-label="Posição em aberto"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <CardLink to="/contas-a-receber">
        <CardInfoIcon
          title="A receber em aberto"
          value={valor(receber?.emAberto)}
          color="green"
          icon={<ArrowDownToLine />}
          loading={carregando}
          detail={
            receber &&
            `${quantidadeContas(receber.quantidade)} · ${moeda(receber.aVencer30)} vence em 30 dias`
          }
        />
      </CardLink>
      <CardLink to="/contas-a-receber">
        <CardInfoIcon
          title="Recebimentos vencidos"
          value={valor(receber?.vencido)}
          color="amber"
          icon={<Clock />}
          loading={carregando}
          detail={
            receber &&
            `${quantidadeContas(receber.quantidadeVencida)} · ${percentual(parteVencida(receber))} do total a receber`
          }
        />
      </CardLink>
      <CardLink to="/contas-a-pagar">
        <CardInfoIcon
          title="A pagar em aberto"
          value={valor(pagar?.emAberto)}
          color="red"
          icon={<ArrowUpFromLine />}
          loading={carregando}
          detail={
            pagar &&
            `${quantidadeContas(pagar.quantidade)} · ${moeda(pagar.aVencer30)} vence em 30 dias`
          }
        />
      </CardLink>
      <CardLink to="/contas-a-pagar">
        <CardInfoIcon
          title="Pagamentos vencidos"
          value={valor(pagar?.vencido)}
          color="amber"
          icon={<AlertTriangle />}
          loading={carregando}
          detail={
            pagar &&
            `${quantidadeContas(pagar.quantidadeVencida)} · ${percentual(parteVencida(pagar))} do total a pagar`
          }
        />
      </CardLink>
    </section>
  );
};
