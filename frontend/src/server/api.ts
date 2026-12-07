import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { Pool, PoolClient } from "pg";

import { getPool } from "./db";

type Queryable = Pool | PoolClient;

type ParticipantRow = {
  id_participante: number;
  id_usuario: number;
  id_viagem: number;
  funcao_participante: string;
};

type PollJoinRow = {
  id_votacao: number;
  id_viagem: number;
  tipo_votacao: string;
  permite_multipla: boolean;
  prazo_votacao: string;
  votacao_encerrada_em: string | null;
  id_opcao: number | null;
  descricao_opcao: string | null;
  opcao_vencedora: boolean | null;
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET || process.env.SUPABASE_JWT_SECRET || "";
  if (!secret) {
    throw new Error("JWT_SECRET não configurado no servidor");
  }
  return secret;
}

async function parseJsonBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const parsed = await request.json();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return {};
  } catch {
    return {};
  }
}

function authenticateRequest(request: Request): { id: number } | Response {
  const authHeader = request.headers.get("authorization");
  if (!authHeader) {
    return jsonResponse({ erro: "Token não fornecido" }, 401);
  }

  const [scheme, token] = authHeader.split(" ");
  if (!/^Bearer$/i.test(scheme || "") || !token) {
    return jsonResponse({ erro: "Token não fornecido" }, 401);
  }

  let secret: string;
  try {
    secret = getJwtSecret();
  } catch (err) {
    const message = err instanceof Error ? err.message : "JWT_SECRET não configurado no servidor";
    return jsonResponse({ erro: message }, 500);
  }

  try {
    const decoded = jwt.verify(token, secret) as { id?: number };
    if (typeof decoded.id !== "number") {
      return jsonResponse({ erro: "Token inválido ou expirado" }, 401);
    }
    return { id: decoded.id };
  } catch {
    return jsonResponse({ erro: "Token inválido ou expirado" }, 401);
  }
}

async function buscarParticipante(
  conexao: Queryable,
  idUsuario: number,
  idViagem: string,
): Promise<ParticipantRow | undefined> {
  const resultado = await conexao.query<ParticipantRow>(
    "SELECT * FROM participantes WHERE id_usuario = $1 AND id_viagem = $2",
    [idUsuario, idViagem],
  );
  return resultado.rows[0];
}

async function handleAuth(pathname: string, method: string, request: Request): Promise<Response> {
  const pool = getPool();

  if (pathname === "/api/auth/registro" && method === "POST") {
    try {
      const body = await parseJsonBody(request);
      const nome = typeof body.nome === "string" ? body.nome.trim() : "";
      const email = typeof body.email === "string" ? body.email.trim() : "";
      const senha = typeof body.senha === "string" ? body.senha : "";

      if (!nome || !email || !senha) {
        return jsonResponse({ mensagem: "Campos obrigatórios não preenchidos" }, 400);
      }

      const existente = await pool.query("SELECT 1 FROM usuarios WHERE email_usuario = $1", [
        email,
      ]);
      if (existente.rows[0]) {
        return jsonResponse({ mensagem: "Email já cadastrado" }, 400);
      }

      const senhaHash = await bcrypt.hash(senha, 10);
      const inserted = await pool.query(
        "INSERT INTO usuarios (nome_usuario, email_usuario, senha_usuario) VALUES ($1, $2, $3) RETURNING *",
        [nome, email, senhaHash],
      );
      const novoUsuario = { ...inserted.rows[0] };
      delete novoUsuario.senha_usuario;

      return jsonResponse({ usuario: novoUsuario }, 201);
    } catch (erro) {
      const mensagem = erro instanceof Error ? erro.message : "Erro ao cadastrar usuário";
      return jsonResponse({ mensagem }, 400);
    }
  }

  if (pathname === "/api/auth/login" && method === "POST") {
    try {
      const body = await parseJsonBody(request);
      const email = typeof body.email === "string" ? body.email.trim() : "";
      const senha = typeof body.senha === "string" ? body.senha : "";

      const resultado = await pool.query("SELECT * FROM usuarios WHERE email_usuario = $1", [
        email,
      ]);
      const usuario = resultado.rows[0];
      if (!usuario) {
        return jsonResponse({ mensagem: "Email não cadastrado" }, 400);
      }

      const senhaCorreta = await bcrypt.compare(senha, usuario.senha_usuario);
      if (!senhaCorreta) {
        return jsonResponse({ mensagem: "Senha incorreta" }, 400);
      }

      const secret = getJwtSecret();
      const token = jwt.sign({ id: usuario.id_usuario }, secret, { expiresIn: "1d" });

      return jsonResponse({ token }, 200);
    } catch (erro) {
      const mensagem = erro instanceof Error ? erro.message : "Erro ao fazer login";
      return jsonResponse({ mensagem }, 400);
    }
  }

  return jsonResponse({ erro: "Rota não encontrada" }, 404);
}

async function handleTrips(
  pathname: string,
  method: string,
  request: Request,
  userId: number,
): Promise<Response> {
  const pool = getPool();

  if (pathname === "/api/viagens" && method === "GET") {
    const resultado = await pool.query(
      "SELECT v.id_viagem, v.titulo_viagem, v.status, p.id_participante, p.funcao_participante, p.id_usuario FROM viagens v JOIN participantes p ON p.id_viagem = v.id_viagem WHERE p.id_usuario = $1;",
      [userId],
    );
    return jsonResponse({ viagens: resultado.rows }, 200);
  }

  if (pathname === "/api/viagens" && method === "POST") {
    const body = await parseJsonBody(request);
    const titulo_viagem = typeof body.titulo_viagem === "string" ? body.titulo_viagem.trim() : "";
    if (!titulo_viagem) {
      return jsonResponse({ mensagem: "Informe o título da viagem" }, 400);
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const viagemRes = await client.query(
        "INSERT INTO viagens (titulo_viagem) VALUES ($1) RETURNING *",
        [titulo_viagem],
      );
      const novaViagem = viagemRes.rows[0];
      await client.query(
        "INSERT INTO participantes (id_usuario, id_viagem, funcao_participante) VALUES ($1, $2, $3) RETURNING *",
        [userId, novaViagem.id_viagem, "Organizador"],
      );
      await client.query("COMMIT");
      return jsonResponse({ viagem: novaViagem }, 201);
    } catch (erro) {
      await client.query("ROLLBACK");
      const mensagem = erro instanceof Error ? erro.message : "Erro ao criar viagem";
      return jsonResponse({ mensagem }, 400);
    } finally {
      client.release();
    }
  }

  const tripMatch = pathname.match(/^\/api\/viagens\/([^/]+)$/);
  if (tripMatch) {
    const idViagem = tripMatch[1];

    if (method === "PUT") {
      const participante = await buscarParticipante(pool, userId, idViagem);
      if (!participante) {
        return jsonResponse({ mensagem: "Você não participa dessa viagem" }, 403);
      }
      if (participante.funcao_participante !== "Organizador") {
        return jsonResponse({ mensagem: "Só o organizador pode editar a viagem" }, 403);
      }

      const body = await parseJsonBody(request);
      const titulo = typeof body.titulo_viagem === "string" ? body.titulo_viagem : null;
      const status = typeof body.status === "string" ? body.status : null;

      const updated = await pool.query(
        "UPDATE viagens SET titulo_viagem = COALESCE($1, titulo_viagem), status = COALESCE($2, status) WHERE id_viagem = $3 RETURNING *",
        [titulo || null, status || null, idViagem],
      );
      return jsonResponse({ viagem: updated.rows[0] }, 200);
    }

    if (method === "DELETE") {
      const participante = await buscarParticipante(pool, userId, idViagem);
      if (!participante) {
        return jsonResponse({ mensagem: "Você não participa dessa viagem" }, 403);
      }
      if (participante.funcao_participante !== "Organizador") {
        return jsonResponse({ mensagem: "Só o organizador pode deletar a viagem" }, 403);
      }

      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(
          `DELETE FROM votos
           WHERE id_opcao IN (
             SELECT o.id_opcao
             FROM opcoes o
             INNER JOIN votacoes vt ON vt.id_votacao = o.id_votacao
             WHERE vt.id_viagem = $1
           )`,
          [idViagem],
        );
        await client.query(
          `DELETE FROM opcoes
           WHERE id_votacao IN (
             SELECT id_votacao
             FROM votacoes
             WHERE id_viagem = $1
           )`,
          [idViagem],
        );
        await client.query("DELETE FROM votacoes WHERE id_viagem = $1", [idViagem]);
        await client.query("DELETE FROM despesas WHERE id_viagem = $1", [idViagem]);
        await client.query("DELETE FROM participantes WHERE id_viagem = $1", [idViagem]);
        const deleted = await client.query("DELETE FROM viagens WHERE id_viagem = $1 RETURNING *", [
          idViagem,
        ]);
        await client.query("COMMIT");
        return jsonResponse({ viagem: deleted.rows[0] }, 200);
      } catch (erro) {
        await client.query("ROLLBACK");
        const mensagem = erro instanceof Error ? erro.message : "Erro ao deletar viagem";
        return jsonResponse({ mensagem }, 500);
      } finally {
        client.release();
      }
    }
  }

  return jsonResponse({ erro: "Rota não encontrada" }, 404);
}

async function handleParticipants(
  idViagem: string,
  method: string,
  request: Request,
  userId: number,
): Promise<Response> {
  const pool = getPool();

  if (method === "GET") {
    const participante = await buscarParticipante(pool, userId, idViagem);
    if (!participante) {
      return jsonResponse({ erro: "Usuário não é participante desta viagem" }, 403);
    }

    const resultado = await pool.query(
      `SELECT p.id_participante, p.id_usuario, p.id_viagem, p.funcao_participante,
              u.nome_usuario, u.email_usuario
         FROM participantes p
         INNER JOIN usuarios u ON u.id_usuario = p.id_usuario
        WHERE p.id_viagem = $1
        ORDER BY u.nome_usuario ASC`,
      [idViagem],
    );
    return jsonResponse(resultado.rows, 200);
  }

  if (method === "POST") {
    const solicitante = await buscarParticipante(pool, userId, idViagem);
    if (!solicitante) {
      return jsonResponse({ erro: "Usuário não é participante desta viagem" }, 403);
    }
    if (solicitante.funcao_participante !== "Organizador") {
      return jsonResponse({ erro: "Só o organizador pode adicionar participantes" }, 403);
    }

    const body = await parseJsonBody(request);
    const emailUsuario = typeof body.email_usuario === "string" ? body.email_usuario.trim() : "";
    const funcao =
      typeof body.funcao_participante === "string" && body.funcao_participante.trim()
        ? body.funcao_participante.trim()
        : "Participante";

    if (!emailUsuario) {
      return jsonResponse({ erro: "Informe o email do participante" }, 400);
    }

    const usuarioRes = await pool.query("SELECT * FROM usuarios WHERE email_usuario = $1", [
      emailUsuario,
    ]);
    const usuario = usuarioRes.rows[0];
    if (!usuario) {
      return jsonResponse({ erro: "Usuário com esse email não foi encontrado" }, 400);
    }

    const existente = await buscarParticipante(pool, usuario.id_usuario, idViagem);
    if (existente) {
      return jsonResponse({ erro: "Esse usuário já participa da viagem" }, 400);
    }

    const inserted = await pool.query(
      "INSERT INTO participantes (id_usuario, id_viagem, funcao_participante) VALUES ($1, $2, $3) RETURNING *",
      [usuario.id_usuario, idViagem, funcao],
    );
    return jsonResponse(inserted.rows[0], 201);
  }

  return jsonResponse({ erro: "Rota não encontrada" }, 404);
}

async function handlePolls(
  idViagem: string,
  method: string,
  request: Request,
  userId: number,
): Promise<Response> {
  const pool = getPool();

  if (method === "GET") {
    const participante = await buscarParticipante(pool, userId, idViagem);
    if (!participante) {
      return jsonResponse({ erro: "Usuário não é participante desta viagem" }, 403);
    }

    const resultado = await pool.query<PollJoinRow>(
      `SELECT v.id_votacao, v.id_viagem, v.tipo_votacao, v.permite_multipla, v.prazo_votacao,
              v.votacao_encerrada_em, o.id_opcao, o.descricao_opcao, o.opcao_vencedora
         FROM votacoes v
         LEFT JOIN opcoes o ON o.id_votacao = v.id_votacao
        WHERE v.id_viagem = $1
        ORDER BY v.prazo_votacao ASC, o.id_opcao ASC`,
      [idViagem],
    );

    const mapa = new Map<
      number,
      {
        id_votacao: number;
        id_viagem: number;
        tipo_votacao: string;
        permite_multipla: boolean;
        prazo_votacao: string;
        votacao_encerrada_em: string | null;
        opcoes: Array<{
          id_opcao: number;
          descricao_opcao: string | null;
          opcao_vencedora: boolean | null;
        }>;
      }
    >();

    for (const linha of resultado.rows) {
      if (!mapa.has(linha.id_votacao)) {
        mapa.set(linha.id_votacao, {
          id_votacao: linha.id_votacao,
          id_viagem: linha.id_viagem,
          tipo_votacao: linha.tipo_votacao,
          permite_multipla: linha.permite_multipla,
          prazo_votacao: linha.prazo_votacao,
          votacao_encerrada_em: linha.votacao_encerrada_em,
          opcoes: [],
        });
      }

      if (linha.id_opcao) {
        mapa.get(linha.id_votacao)!.opcoes.push({
          id_opcao: linha.id_opcao,
          descricao_opcao: linha.descricao_opcao,
          opcao_vencedora: linha.opcao_vencedora,
        });
      }
    }

    return jsonResponse(Array.from(mapa.values()), 200);
  }

  if (method === "POST") {
    const participante = await buscarParticipante(pool, userId, idViagem);
    if (!participante) {
      return jsonResponse({ erro: "Usuário não é participante desta viagem" }, 403);
    }

    const body = await parseJsonBody(request);
    const opcoes = Array.isArray(body.opcoes)
      ? body.opcoes.map((item) => String(item).trim()).filter(Boolean)
      : [];

    if (!body.tipo_votacao || !body.prazo_votacao || opcoes.length < 2) {
      return jsonResponse({ erro: "Informe tipo, prazo e pelo menos duas opções" }, 400);
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const votacaoRes = await client.query(
        `INSERT INTO votacoes (id_viagem, tipo_votacao, permite_multipla, prazo_votacao)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [idViagem, body.tipo_votacao, Boolean(body.permite_multipla), body.prazo_votacao],
      );
      const votacao = votacaoRes.rows[0];

      const opcoesCriadas = [];
      for (const descricaoOpcao of opcoes) {
        const opcaoRes = await client.query(
          `INSERT INTO opcoes (id_votacao, descricao_opcao)
           VALUES ($1, $2)
           RETURNING *`,
          [votacao.id_votacao, descricaoOpcao],
        );
        opcoesCriadas.push(opcaoRes.rows[0]);
      }

      await client.query("COMMIT");
      return jsonResponse({ ...votacao, opcoes: opcoesCriadas }, 201);
    } catch (erro) {
      await client.query("ROLLBACK");
      const mensagem = erro instanceof Error ? erro.message : "Erro ao criar votação";
      return jsonResponse({ erro: mensagem }, 400);
    } finally {
      client.release();
    }
  }

  return jsonResponse({ erro: "Rota não encontrada" }, 404);
}

async function handleExpenses(
  idViagem: string,
  subpath: string,
  method: string,
  request: Request,
  userId: number,
): Promise<Response> {
  const pool = getPool();
  const participante = await buscarParticipante(pool, userId, idViagem);
  if (!participante) {
    return jsonResponse({ erro: "Usuário não é participante desta viagem" }, 403);
  }

  if (subpath === "" && method === "GET") {
    const resultado = await pool.query(
      `SELECT id_despesa, descricao_despesa, categoria_despesa, valor_despesa,
              data_despesa, id_registrado_por, id_pagador
       FROM despesas
       WHERE id_viagem = $1
       ORDER BY data_despesa DESC, id_despesa DESC`,
      [idViagem],
    );
    return jsonResponse(resultado.rows, 200);
  }

  if (subpath === "" && method === "POST") {
    const body = await parseJsonBody(request);
    const resultado = await pool.query(
      `INSERT INTO despesas
        (id_viagem, descricao_despesa, categoria_despesa, valor_despesa, data_despesa, id_registrado_por, id_pagador)
       VALUES ($1, $2, $3, $4, COALESCE($5, NOW()), $6, $7)
       RETURNING *`,
      [
        idViagem,
        body.descricao_despesa,
        body.categoria_despesa,
        body.valor_despesa,
        body.data_despesa || null,
        participante.id_participante,
        body.id_pagador || participante.id_participante,
      ],
    );
    return jsonResponse(resultado.rows[0], 201);
  }

  if (subpath === "/resumo" && method === "GET") {
    const resultado = await pool.query<{
      id_participante: number;
      nome_usuario: string;
      total_pago: string;
    }>(
      `SELECT p.id_participante, u.nome_usuario,
         COALESCE(SUM(d.valor_despesa), 0) AS total_pago
       FROM participantes p
       JOIN usuarios u ON u.id_usuario = p.id_usuario
       LEFT JOIN despesas d ON d.id_pagador = p.id_participante AND d.id_viagem = p.id_viagem
       WHERE p.id_viagem = $1
       GROUP BY p.id_participante, u.nome_usuario`,
      [idViagem],
    );

    const participantes = resultado.rows;
    const totalEmCentavos = participantes.reduce((soma, atual) => {
      return soma + Math.round(Number(atual.total_pago) * 100);
    }, 0);
    const mediaEmCentavos = participantes.length > 0 ? totalEmCentavos / participantes.length : 0;

    const resumo = participantes.map((atual) => ({
      nome_usuario: atual.nome_usuario,
      total_pago: Number(atual.total_pago),
      diferenca: Number(
        ((Math.round(Number(atual.total_pago) * 100) - mediaEmCentavos) / 100).toFixed(2),
      ),
    }));

    return jsonResponse(resumo, 200);
  }

  const expenseMatch = subpath.match(/^\/([^/]+)$/);
  if (expenseMatch && method === "PUT") {
    const idDespesa = expenseMatch[1];
    const body = await parseJsonBody(request);
    const resultado = await pool.query(
      `UPDATE despesas
          SET descricao_despesa = COALESCE($1, descricao_despesa),
              categoria_despesa = COALESCE($2, categoria_despesa),
              valor_despesa = COALESCE($3, valor_despesa),
              data_despesa = COALESCE($4, data_despesa),
              id_pagador = COALESCE($5, id_pagador)
        WHERE id_viagem = $6 AND id_despesa = $7
        RETURNING *`,
      [
        body.descricao_despesa || null,
        body.categoria_despesa || null,
        body.valor_despesa ?? null,
        body.data_despesa || null,
        body.id_pagador || participante.id_participante,
        idViagem,
        idDespesa,
      ],
    );
    return jsonResponse(resultado.rows[0], 200);
  }

  return jsonResponse({ erro: "Rota não encontrada" }, 404);
}

export async function handleApiRequest(request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  const method = request.method.toUpperCase();

  if (pathname !== "/health" && !pathname.startsWith("/api/")) {
    return null;
  }

  if (method === "OPTIONS") {
    return new Response(null, { status: 204 });
  }

  try {
    if (pathname === "/health" && method === "GET") {
      return jsonResponse({ status: "ok", mensagem: "Servidor rodando!" }, 200);
    }

    if (pathname.startsWith("/api/auth/")) {
      return await handleAuth(pathname, method, request);
    }

    if (pathname === "/api/contato" && method === "POST") {
      const body = await parseJsonBody(request);
      const nome_contato = typeof body.nome_contato === "string" ? body.nome_contato.trim() : "";
      const email_contato = typeof body.email_contato === "string" ? body.email_contato.trim() : "";
      const mensagem_contato =
        typeof body.mensagem_contato === "string" ? body.mensagem_contato.trim() : "";

      if (!nome_contato || !email_contato || !mensagem_contato) {
        return jsonResponse({ erro: "Campos obrigatórios não preenchidos" }, 400);
      }

      const pool = getPool();
      const resultado = await pool.query(
        `INSERT INTO contato
          (nome_contato, email_contato, mensagem_contato)
          VALUES ($1, $2, $3)
          RETURNING *`,
        [nome_contato, email_contato, mensagem_contato],
      );
      return jsonResponse(resultado.rows[0], 201);
    }

    const auth = authenticateRequest(request);
    if (auth instanceof Response) {
      return auth;
    }

    if (pathname === "/api/teste-auth" && method === "GET") {
      return jsonResponse({ mensagem: "Autenticado com sucesso!", usuario: { id: auth.id } }, 200);
    }

    const participantsMatch = pathname.match(/^\/api\/viagens\/([^/]+)\/participantes$/);
    if (participantsMatch) {
      return await handleParticipants(participantsMatch[1], method, request, auth.id);
    }

    const pollsMatch = pathname.match(/^\/api\/viagens\/([^/]+)\/votacoes$/);
    if (pollsMatch) {
      return await handlePolls(pollsMatch[1], method, request, auth.id);
    }

    const expensesMatch = pathname.match(/^\/api\/viagens\/([^/]+)\/despesas(\/.*)?$/);
    if (expensesMatch) {
      return await handleExpenses(
        expensesMatch[1],
        expensesMatch[2] || "",
        method,
        request,
        auth.id,
      );
    }

    if (pathname === "/api/viagens" || pathname.startsWith("/api/viagens/")) {
      return await handleTrips(pathname, method, request, auth.id);
    }

    return jsonResponse({ erro: "Rota não encontrada" }, 404);
  } catch (erro) {
    console.error("Erro na API:", erro);
    const mensagem = erro instanceof Error ? erro.message : "Erro interno no servidor";
    return jsonResponse({ erro: mensagem, mensagem }, 500);
  }
}
