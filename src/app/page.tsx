"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// ---------------------------------------------------------------------------
// Finanças do Casal — Gabriel & Bia
// Modo demo (sem variáveis do Supabase): dados salvos no navegador.
// Modo nuvem (NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY):
// login por e-mail/senha, dados sincronizados entre os dois celulares.
// A segurança de verdade é o RLS no banco (ver schema.sql) — a chave pública
// sozinha não abre nada.
// ---------------------------------------------------------------------------

type Quem = "Gabriel" | "Bia";
type Tipo = "entrada" | "saida";

interface Lancamento {
  id: string;
  tipo: Tipo;
  valor: number;
  categoria: string;
  descricao: string;
  quem: Quem;
  data: string; // YYYY-MM-DD
}

const CATEGORIAS_SAIDA = [
  { nome: "Mercado", icone: "🛒", cor: "#f59e0b" },
  { nome: "Parcelas", icone: "🧾", cor: "#16a34a" },
  { nome: "Contas", icone: "💡", cor: "#3b82f6" },
  { nome: "Conveniência", icone: "🍬", cor: "#a855f7" },
  { nome: "Combustível", icone: "⛽", cor: "#ef4444" },
  { nome: "Farmácia", icone: "💊", cor: "#06b6d4" },
  { nome: "Delivery", icone: "🍔", cor: "#f97316" },
  { nome: "Compras", icone: "🛍️", cor: "#ec4899" },
  { nome: "Casa", icone: "🏠", cor: "#84cc16" },
  { nome: "Outros", icone: "📌", cor: "#6b7280" },
];
const CATEGORIAS_ENTRADA = [
  { nome: "Formato", icone: "💰", cor: "#16a34a" },
  { nome: "Uber", icone: "🚗", cor: "#111827" },
  { nome: "Outros", icone: "📌", cor: "#6b7280" },
];
const TODAS = [...CATEGORIAS_SAIDA, ...CATEGORIAS_ENTRADA];

// Temas por usuário: cada um escolhe a cor da própria interface.
const TEMAS = [
  { nome: "Verde", cor: "#14532d", fundo: "#f4f7f5" },
  { nome: "Rosa", cor: "#db2777", fundo: "#fdf2f8" },
  { nome: "Azul", cor: "#1d4ed8", fundo: "#eff6ff" },
  { nome: "Roxo", cor: "#7c3aed", fundo: "#f5f3ff" },
  { nome: "Escuro", cor: "#111827", fundo: "#e5e7eb" },
];
const catInfo = (nome: string) => TODAS.find((c) => c.nome === nome) ?? TODAS[TODAS.length - 1];

// Parcelas/compromissos fixos conhecidos (mapa de vencimentos do casal).
// Alimentam a projeção do mês seguinte. Editar aqui quando mudarem.
const FIXOS_MES = [
  { nome: "Carro (terças)", valor: 2400 },
  { nome: "Aluguel", valor: 1500 },
  { nome: "Parcela de quarta", valor: 654 },
  { nome: "Cartão mãe de santo", valor: 1250 },
  { nome: "Terreiro + velas", valor: 262 },
  { nome: "Internet + máquina", valor: 270 },
];

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase: SupabaseClient | null =
  SUPABASE_URL && SUPABASE_ANON ? createClient(SUPABASE_URL, SUPABASE_ANON) : null;

const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const hojeISO = () => new Date().toISOString().slice(0, 10);
const mesDe = (iso: string) => iso.slice(0, 7);
const nomeMes = (ym: string) => {
  const [a, m] = ym.split("-").map(Number);
  return new Date(a, m - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
};

// Dados de exemplo (modo demo) — baseados nas médias reais da análise de
// dez/2026, só para ver o visual funcionando. Não são lançamentos reais.
function seedDemo(): Lancamento[] {
  const agora = new Date();
  const ym = (offset: number) => {
    const d = new Date(agora.getFullYear(), agora.getMonth() + offset, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  };
  const L = (tipo: Tipo, valor: number, categoria: string, descricao: string, quem: Quem, data: string): Lancamento =>
    ({ id: Math.random().toString(36).slice(2), tipo, valor, categoria, descricao, quem, data });
  const atual = ym(0), anterior = ym(-1);
  return [
    L("entrada", 1850, "Formato", "Recebimento Formato", "Gabriel", `${atual}-05`),
    L("entrada", 1620, "Formato", "Recebimento Formato", "Bia", `${atual}-05`),
    L("entrada", 430, "Uber", "Corridas da semana", "Gabriel", `${atual}-07`),
    L("saida", 212.4, "Mercado", "Compra da semana", "Bia", `${atual}-06`),
    L("saida", 15, "Conveniência", "Cigarro e doce", "Gabriel", `${atual}-07`),
    L("saida", 600, "Parcelas", "Parcela do carro", "Gabriel", `${atual}-08`),
    L("saida", 1500, "Casa", "Aluguel", "Bia", `${atual}-10`),
    L("saida", 120, "Contas", "Internet", "Bia", `${atual}-10`),
    L("saida", 180, "Combustível", "Gasolina", "Gabriel", `${atual}-09`),
    L("saida", 64.9, "Delivery", "Pizza de sexta", "Bia", `${atual}-11`),
    L("entrada", 9981, "Formato", "Renda do mês (exemplo)", "Bia", `${anterior}-05`),
    L("saida", 2498, "Mercado", "Mercado do mês (exemplo)", "Bia", `${anterior}-15`),
    L("saida", 6336, "Parcelas", "Parcelas do mês (exemplo)", "Gabriel", `${anterior}-20`),
    L("saida", 687, "Contas", "Contas do mês (exemplo)", "Bia", `${anterior}-12`),
    L("saida", 966, "Combustível", "Combustível do mês (exemplo)", "Gabriel", `${anterior}-18`),
  ];
}


async function buscarTodos() {
  if (!supabase) return [];
  const todos: Lancamento[] = [];
  for (let ini = 0; ; ini += 1000) {
    const { data: rows } = await supabase
      .from("lancamentos")
      .select("*")
      .order("data", { ascending: false })
      .range(ini, ini + 999);
    if (!rows || rows.length === 0) break;
    todos.push(...(rows as Lancamento[]));
    if (rows.length < 1000) break;
  }
  return todos;
}

export default function Home() {
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [quem, setQuem] = useState<Quem>("Gabriel");
  const [mes, setMes] = useState("2026-12");
  const [aberto, setAberto] = useState(false);
  const [tipo, setTipo] = useState<Tipo>("saida");
  const [valorTxt, setValorTxt] = useState("");
  const [categoria, setCategoria] = useState("Mercado");
  const [descricao, setDescricao] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [logado, setLogado] = useState(!supabase);
  const [erro, setErro] = useState("");
  const [temaNome, setTemaNome] = useState("Verde");
  const [configAberta, setConfigAberta] = useState(false);
  const [busca, setBusca] = useState("");
  const [catFiltro, setCatFiltro] = useState("");
  const tema = TEMAS.find((t) => t.nome === temaNome) ?? TEMAS[0];

  // Carrega dados: nuvem (Supabase) ou navegador (demo)
  useEffect(() => {
    setTemaNome(localStorage.getItem(`financas-tema-${quem}`) ?? (quem === "Bia" ? "Rosa" : "Verde"));
  }, [quem]);

  function trocarTema(nome: string) {
    setTemaNome(nome);
    localStorage.setItem(`financas-tema-${quem}`, nome);
    // Quando o banco ligar: salvar também na coluna tema do perfil do usuário.
  }

  useEffect(() => {
    setMes(mesDe(hojeISO()));
    if (!supabase) {
      const salvo = localStorage.getItem("financas-casal");
      setLancamentos(salvo ? JSON.parse(salvo) : seedDemo());
      return;
    }
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) return;
      setLogado(true);
      setLancamentos(await buscarTodos());
    });
  }, []);

  useEffect(() => {
    if (!supabase && lancamentos.length)
      localStorage.setItem("financas-casal", JSON.stringify(lancamentos));
  }, [lancamentos]);

  async function entrar() {
    if (!supabase) return;
    setErro("");
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    if (error) { setErro("E-mail ou senha incorretos."); return; }
    setLogado(true);
    setLancamentos(await buscarTodos());
  }

  async function salvar() {
    const valor = parseFloat(valorTxt.replace(/\./g, "").replace(",", "."));
    if (!valor || valor <= 0) return;
    const novo: Lancamento = {
      id: crypto.randomUUID(), tipo, valor, categoria,
      descricao: descricao.trim(), quem, data: hojeISO(),
    };
    if (supabase) {
      const { error } = await supabase.from("lancamentos").insert(novo);
      if (error) { setErro("Não consegui salvar. Tenta de novo."); return; }
    }
    setLancamentos((l) => [novo, ...l]);
    setAberto(false); setValorTxt(""); setDescricao("");
  }

  async function excluir(id: string) {
    if (supabase) await supabase.from("lancamentos").delete().eq("id", id);
    setLancamentos((l) => l.filter((x) => x.id !== id));
  }

  const doMes = useMemo(
    () => lancamentos.filter((l) => mesDe(l.data) === mes).sort((a, b) => b.data.localeCompare(a.data)),
    [lancamentos, mes]
  );
  const entrou = doMes.filter((l) => l.tipo === "entrada").reduce((s, l) => s + l.valor, 0);
  const saiu = doMes.filter((l) => l.tipo === "saida").reduce((s, l) => s + l.valor, 0);
  const filtrados = doMes.filter((l) =>
    (!catFiltro || l.categoria === catFiltro) &&
    (!busca || (l.descricao + " " + l.categoria + " " + l.quem).toLowerCase().includes(busca.toLowerCase()))
  );
  const totalFiltrado = filtrados.reduce((s, l) => s + (l.tipo === "entrada" ? l.valor : -l.valor), 0);
  const saldoTotal = lancamentos.reduce((s, l) => s + (l.tipo === "entrada" ? l.valor : -l.valor), 0);

  const porCategoria = useMemo(() => {
    const mapa = new Map<string, number>();
    doMes.filter((l) => l.tipo === "saida").forEach((l) => mapa.set(l.categoria, (mapa.get(l.categoria) ?? 0) + l.valor));
    return [...mapa.entries()].sort((a, b) => b[1] - a[1]);
  }, [doMes]);

  // Projeção do mês seguinte: renda média dos últimos 3 meses com dados
  // menos (fixos conhecidos + média das categorias variáveis).
  const projecao = useMemo(() => {
    const meses = [...new Set(lancamentos.map((l) => mesDe(l.data)))].sort().slice(-3);
    if (!meses.length) return null;
    const rendaMedia = meses.reduce(
      (s, m) => s + lancamentos.filter((l) => mesDe(l.data) === m && l.tipo === "entrada").reduce((a, l) => a + l.valor, 0), 0
    ) / meses.length;
    const variavelMedia = meses.reduce(
      (s, m) => s + lancamentos.filter((l) => mesDe(l.data) === m && l.tipo === "saida" && !["Parcelas", "Casa", "Contas"].includes(l.categoria)).reduce((a, l) => a + l.valor, 0), 0
    ) / meses.length;
    const fixos = FIXOS_MES.reduce((s, f) => s + f.valor, 0);
    return { rendaMedia, variavelMedia, fixos, fecha: rendaMedia - fixos - variavelMedia };
  }, [lancamentos]);

  // Rosca (donut) em SVG
  const rosca = useMemo(() => {
    const total = porCategoria.reduce((s, [, v]) => s + v, 0) || 1;
    let acumulado = 25;
    return porCategoria.slice(0, 6).map(([nome, v]) => {
      const pct = (v / total) * 100;
      const seg = { nome, v, cor: catInfo(nome).cor, dash: `${pct} ${100 - pct}`, offset: acumulado };
      acumulado -= pct;
      return seg;
    });
  }, [porCategoria]);

  function mudarMes(delta: number) {
    const [a, m] = mes.split("-").map(Number);
    const d = new Date(a, m - 1 + delta, 1);
    setMes(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }

  if (!logado) {
    return (
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm bg-white rounded-3xl shadow p-6">
          <div className="text-4xl mb-2">💚</div>
          <h1 className="text-2xl font-bold mb-1">Finanças do Casal</h1>
          <p className="text-sm text-gray-500 mb-5">Gabriel &amp; Bia — só vocês dois entram aqui.</p>
          <input className="w-full border rounded-xl px-4 py-3 mb-3" type="email" placeholder="E-mail"
            value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="w-full border rounded-xl px-4 py-3 mb-3" type="password" placeholder="Senha"
            value={senha} onChange={(e) => setSenha(e.target.value)} />
          {erro && <p className="text-sm text-red-600 mb-3">{erro}</p>}
          <button onClick={entrar} className="w-full bg-green-900 text-white font-bold rounded-xl py-3">Entrar</button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 w-full max-w-md mx-auto p-4 pb-28 min-h-screen transition-colors" style={{ background: tema.fundo }}>
      <header className="flex items-center justify-between mb-4">
        <div>
          <p className="text-sm text-gray-500 capitalize">{nomeMes(mes)} · Gabriel &amp; Bia</p>
          <p className="text-3xl font-bold">{brl(saldoTotal)}</p>
          <p className="text-xs text-gray-500">saldo do casal</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setConfigAberta(true)} aria-label="Personalizar" className="w-9 h-9 rounded-full bg-white shadow">🎨</button>
          <button onClick={() => mudarMes(-1)} className="w-9 h-9 rounded-full bg-white shadow">‹</button>
          <button onClick={() => mudarMes(1)} className="w-9 h-9 rounded-full bg-white shadow">›</button>
        </div>
      </header>

      {!supabase && (
        <p className="text-xs bg-amber-100 text-amber-800 rounded-xl px-3 py-2 mb-4">
          Modo demonstração: dados de exemplo salvos neste aparelho. Ao ligar o banco na nuvem, vocês dois veem o mesmo.
        </p>
      )}

      <section className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-white rounded-2xl shadow-sm p-4">
          <p className="text-xs text-gray-500">Entrou no mês</p>
          <p className="text-lg font-bold text-green-700">↑ {brl(entrou)}</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm p-4">
          <p className="text-xs text-gray-500">Saiu no mês</p>
          <p className="text-lg font-bold text-red-600">↓ {brl(saiu)}</p>
        </div>
      </section>

      <section className="bg-white rounded-2xl shadow-sm p-4 mb-4">
        <h2 className="font-semibold mb-3">Para onde foi</h2>
        {porCategoria.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhum gasto lançado neste mês ainda.</p>
        ) : (
          <div className="flex items-center gap-4">
            <svg width="110" height="110" viewBox="0 0 42 42" className="shrink-0">
              <circle cx="21" cy="21" r="15.9" fill="none" stroke="#e5e7eb" strokeWidth="6" />
              {rosca.map((s) => (
                <circle key={s.nome} cx="21" cy="21" r="15.9" fill="none" stroke={s.cor}
                  strokeWidth="6" strokeDasharray={s.dash} strokeDashoffset={s.offset} />
              ))}
            </svg>
            <ul className="text-sm space-y-1.5">
              {porCategoria.map(([nome, v]) => (
                <li key={nome}>
                  <button onClick={() => setCatFiltro(catFiltro === nome ? "" : nome)}
                    className={catFiltro === nome ? "underline font-semibold" : ""}>
                    <span style={{ color: catInfo(nome).cor }}>●</span>{" "}
                    {catInfo(nome).icone} {nome} <b>{brl(v)}</b>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {projecao && (
        <section className="text-white rounded-2xl shadow-sm p-4 mb-4" style={{ background: tema.cor }}>
          <h2 className="font-semibold mb-1">Projeção do mês que vem</h2>
          <p className="text-sm text-green-100">
            Renda média {brl(projecao.rendaMedia)} − fixos {brl(projecao.fixos)} − variável{" "}
            {brl(projecao.variavelMedia)} ={" "}
            <b className={projecao.fecha >= 0 ? "text-green-300" : "text-red-300"}>
              {brl(projecao.fecha)}
            </b>
          </p>
          <p className="text-xs text-green-200/70 mt-1">
            Baseada nos últimos meses e nas parcelas conhecidas. Quanto mais vocês lançarem, mais precisa fica.
          </p>
        </section>
      )}

      <section className="bg-white rounded-2xl shadow-sm p-4">
        <h2 className="font-semibold mb-2">Lançamentos do mês</h2>
        <input className="w-full border rounded-xl px-4 py-2.5 mb-3" placeholder="Buscar lançamento..."
          value={busca} onChange={(e) => setBusca(e.target.value)} />
        {(busca || catFiltro) && (
          <p className="text-sm text-gray-600 mb-2">
            {filtrados.length} lançamento(s){catFiltro ? ` em ${catFiltro}` : ""} · total <b>{brl(totalFiltrado)}</b>{" "}
            <button className="underline" onClick={() => { setBusca(""); setCatFiltro(""); }}>limpar</button>
          </p>
        )}
        {filtrados.length === 0 && <p className="text-sm text-gray-500">Nada por aqui ainda. Toca no + e lança o primeiro.</p>}
        <ul className="divide-y">
          {filtrados.map((l) => (
            <li key={l.id} className="py-2.5 flex items-center gap-3">
              <span className="text-xl">{catInfo(l.categoria).icone}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{l.descricao || l.categoria}</p>
                <p className="text-xs text-gray-500">
                  {l.categoria} · {l.quem} · {l.data.slice(8, 10)}/{l.data.slice(5, 7)}
                </p>
              </div>
              <b className={l.tipo === "entrada" ? "text-green-700" : "text-gray-800"}>
                {l.tipo === "entrada" ? "+" : "−"}{brl(l.valor)}
              </b>
              <button onClick={() => excluir(l.id)} aria-label="Excluir" className="text-gray-300 hover:text-red-500 px-1">✕</button>
            </li>
          ))}
        </ul>
      </section>

      <button onClick={() => setAberto(true)}
        className="fixed bottom-6 left-1/2 -translate-x-1/2 text-white text-lg font-bold rounded-full px-8 py-4 shadow-xl active:scale-95 transition" style={{ background: tema.cor }}>
        + Lançar
      </button>

      {configAberta && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-10"
          onClick={() => setConfigAberta(false)}>
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5"
            onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold mb-1">🎨 Personalizar</h2>
            <p className="text-sm text-gray-500 mb-4">A cor fica salva para {quem} neste aparelho — cada um com a sua cara.</p>
            <div className="grid grid-cols-2 gap-2 mb-4">
              {(["Gabriel", "Bia"] as Quem[]).map((q) => (
                <button key={q} onClick={() => setQuem(q)}
                  className={`py-2.5 rounded-xl font-semibold ${quem === q ? "border-2" : "bg-gray-100"}`}
                  style={quem === q ? { borderColor: tema.cor, color: tema.cor, background: tema.fundo } : {}}>
                  {q}
                </button>
              ))}
            </div>
            <div className="flex gap-3 justify-center py-2">
              {TEMAS.map((t) => (
                <button key={t.nome} onClick={() => trocarTema(t.nome)} aria-label={t.nome}
                  className="flex flex-col items-center gap-1">
                  <span className="w-12 h-12 rounded-full shadow-inner"
                    style={{ background: t.cor, outline: temaNome === t.nome ? `3px solid ${t.cor}` : "none", outlineOffset: 3 }} />
                  <span className="text-xs font-medium">{t.nome}</span>
                </button>
              ))}
            </div>
            <button onClick={() => setConfigAberta(false)}
              className="w-full text-white font-bold rounded-xl py-3.5 mt-4" style={{ background: tema.cor }}>
              Pronto
            </button>
          </div>
        </div>
      )}

      {aberto && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-10"
          onClick={() => setAberto(false)}>
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}>
            <div className="grid grid-cols-2 gap-2 mb-4">
              {(["saida", "entrada"] as Tipo[]).map((t) => (
                <button key={t}
                  onClick={() => { setTipo(t); setCategoria(t === "saida" ? "Mercado" : "Formato"); }}
                  className={`py-2.5 rounded-xl font-semibold ${tipo === t ? "text-white" : "bg-gray-100"}`} style={tipo === t ? { background: tema.cor } : {}}>
                  {t === "saida" ? "💸 Gasto" : "💰 Entrada"}
                </button>
              ))}
            </div>
            <label className="text-xs text-gray-500">Valor (R$)</label>
            <input autoFocus inputMode="decimal" placeholder="15,00" value={valorTxt}
              onChange={(e) => setValorTxt(e.target.value)}
              className="w-full text-3xl font-bold border-b-2 outline-none py-2 mb-4" style={{ borderColor: tema.cor }} />
            <label className="text-xs text-gray-500">Categoria</label>
            <div className="flex flex-wrap gap-2 my-2 mb-4">
              {(tipo === "saida" ? CATEGORIAS_SAIDA : CATEGORIAS_ENTRADA).map((c) => (
                <button key={c.nome} onClick={() => setCategoria(c.nome)}
                  className={`px-3 py-2 rounded-full text-sm font-medium border-2 ${categoria === c.nome ? "text-white" : "bg-white"}`}
                  style={categoria === c.nome
                    ? { background: c.cor, borderColor: c.cor }
                    : { borderColor: c.cor, color: "#374151" }}>
                  {c.icone} {c.nome}
                </button>
              ))}
            </div>
            <label className="text-xs text-gray-500">Descrição (opcional)</label>
            <input placeholder="Ex.: cigarro e doce" value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              className="w-full border rounded-xl px-4 py-3 my-2 mb-4" />
            <label className="text-xs text-gray-500">Quem lançou</label>
            <div className="grid grid-cols-2 gap-2 my-2 mb-5">
              {(["Gabriel", "Bia"] as Quem[]).map((q) => (
                <button key={q} onClick={() => setQuem(q)}
                  className={`py-2.5 rounded-xl font-semibold ${quem === q ? "border-2" : "bg-gray-100"}`} style={quem === q ? { borderColor: tema.cor, color: tema.cor, background: tema.fundo } : {}}>
                  {q}
                </button>
              ))}
            </div>
            {erro && <p className="text-sm text-red-600 mb-3">{erro}</p>}
            <button onClick={salvar} className="w-full text-white font-bold rounded-xl py-4 text-lg" style={{ background: tema.cor }}>
              Salvar
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
