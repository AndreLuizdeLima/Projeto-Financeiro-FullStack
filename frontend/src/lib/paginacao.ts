import { readJson } from "@/lib/http";

export type Request = (path: string, init?: RequestInit) => Promise<Response>;
export type Pagina<T> = {
  data: T[];
  meta: { page: number; total: number; hasNextPage: boolean };
};

export const todasPaginas = async <T>(
  request: Request,
  path: string,
  signal?: AbortSignal,
) => {
  const itens: T[] = [];
  for (let page = 1; ; page++) {
    const pagina = await readJson<Pagina<T>>(
      await request(`${path}?page=${page}&limit=100`, { signal }),
    );
    itens.push(...pagina.data);
    if (!pagina.meta.hasNextPage) return itens;
  }
};
