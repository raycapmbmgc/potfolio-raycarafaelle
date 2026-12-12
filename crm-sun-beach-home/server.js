const express = require("express")
const crypto = require("node:crypto")
const { db, ETAPAS, ORIGENS, AVISO, cfg, agora, somarHoras, conferirSenha } = require("./db")
const { OPCOES, lerFaixas, calcularScore, classe } = require("./score")

const app = express()
app.set("view engine", "ejs")
app.set("views", __dirname + "/views")
app.set("trust proxy", 1)
app.use(express.static(__dirname + "/public"))
app.use(express.urlencoded({ extended: false }))
app.use(express.json())

const SEGREDO = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex")
if (!process.env.SESSION_SECRET) console.warn("SESSION_SECRET não definido: os logins caem a cada reinício.")
const PRODUCAO = process.env.NODE_ENV === "production"
const FINAIS = ["Venda fechada", "Perdido", "Lista de espera / próximos lançamentos"]
const CONSENTIMENTO = "Autorizo a Hulda Torres (CRECI 7812/AL) a entrar em contato comigo pelo WhatsApp e a usar meus dados para atendimento sobre o Sun Beach Home e para anúncios relacionados, conforme a LGPD."

// ---------- utilidades ----------
const cookies = req => Object.fromEntries((req.headers.cookie || "").split(";").map(c => c.trim().split("=").map(decodeURIComponent)).filter(p => p[0]))
const assinar = v => v + "." + crypto.createHmac("sha256", SEGREDO).update(v).digest("hex")
const sha = v => crypto.createHash("sha256").update(String(v).trim().toLowerCase()).digest("hex")
const texto = (v, max = 200) => String(v ?? "").trim().slice(0, max)
const opcao = (campo, v) => (v in OPCOES[campo] ? v : null)

function normalizarWhats(v) {
  let d = String(v || "").replace(/\D/g, "")
  if (d.length === 10 || d.length === 11) d = "55" + d
  return d.length >= 12 && d.length <= 15 ? d : null
}

function historico(leadId, tipo, txt, usuario) {
  db.prepare("INSERT INTO historico (lead_id, em, usuario, tipo, texto) VALUES (?, ?, ?, ?, ?)").run(leadId, agora(), usuario || null, tipo, txt)
}
function tarefa(leadId, titulo, horas, tipo = null) {
  db.prepare("INSERT INTO tarefas (lead_id, titulo, tipo, prazo, criado_em) VALUES (?, ?, ?, ?, ?)").run(leadId, titulo, tipo, somarHoras(horas), agora())
}

// Troca os marcadores da mensagem. Devolve null se faltar valor da perspectiva: nunca mandar com lacuna.
function mensagem(modelo, lead, c) {
  const vals = { "[nome]": (lead.nome || "").split(" ")[0], "[PRECO_PERSPECTIVA]": c.PRECO_PERSPECTIVA_A_PARTIR_DE, "[ENTRADA]": c.ENTRADA_PERSPECTIVA, "[MENSAL]": c.MENSAL_PERSPECTIVA,
    "[reuniao]": lead.reuniao_em ? new Date(lead.reuniao_em).toLocaleString("pt-BR", { timeZone: "America/Maceio", dateStyle: "short", timeStyle: "short" }) : "" }
  let faltou = false
  const txt = modelo.replace(/\[(nome|PRECO_PERSPECTIVA|ENTRADA|MENSAL|reuniao)\]/g, m => { if (!vals[m]) faltou = true; return vals[m] })
  return faltou ? null : txt
}
const linkWhats = (numero, txt) => `https://wa.me/${String(numero).replace(/\D/g, "")}?text=${encodeURIComponent(txt)}`

// Conversions API: só roda com PIXEL_DATASET_ID nas configurações e META_CAPI_TOKEN no ambiente.
// O mesmo event_id é disparado pelo Pixel no navegador, para a Meta deduplicar.
async function enviarMeta(evento, eventId, lead, req) {
  const pixel = cfg().PIXEL_DATASET_ID
  if (!pixel || !process.env.META_CAPI_TOKEN || !lead.consent_em) return
  const ck = cookies(req)
  const user_data = { ph: [sha(lead.whatsapp)], fn: [sha(lead.nome.split(" ")[0])], client_ip_address: req.ip, client_user_agent: req.get("user-agent") }
  if (lead.email) user_data.em = [sha(lead.email)]
  if (ck._fbc) user_data.fbc = ck._fbc
  if (ck._fbp) user_data.fbp = ck._fbp
  const corpo = { data: [{ event_name: evento, event_time: Math.floor(Date.now() / 1000), event_id: eventId, action_source: "website", event_source_url: req.get("referer"), user_data }] }
  if (process.env.META_TEST_EVENT_CODE) corpo.test_event_code = process.env.META_TEST_EVENT_CODE
  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(pixel)}/events?access_token=${encodeURIComponent(process.env.META_CAPI_TOKEN)}`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) })
    if (!r.ok) console.error("Meta CAPI", evento, r.status, await r.text())
  } catch (e) { console.error("Meta CAPI", evento, e.message) }
}

// ---------- páginas públicas ----------
app.get("/", (req, res) => res.redirect("/lista"))

app.get("/lista", (req, res) => {
  const c = cfg()
  res.render("form", { c, faixas: lerFaixas(c.FAIXAS_DE_INVESTIMENTO_FORM), OPCOES, AVISO, CONSENTIMENTO, pixel: /^\d+$/.test(c.PIXEL_DATASET_ID) ? c.PIXEL_DATASET_ID : null })
})

app.get("/privacidade", (req, res) => res.render("privacidade", { c: cfg() }))

app.post("/api/lista", (req, res) => {
  const b = req.body || {}
  const c = cfg()
  const faixas = lerFaixas(c.FAIXAS_DE_INVESTIMENTO_FORM)
  const whatsapp = normalizarWhats(b.whatsapp)
  const nome = texto(b.nome, 120)
  if (!whatsapp || !nome) return res.status(400).json({ erro: "Informe nome e WhatsApp com DDD." })

  const palavra = texto(b.k, 30).toUpperCase().replace(/[^A-Z0-9_]/g, "") || null
  const origem = b.o in ORIGENS ? b.o : palavra ? "reel" : b.fbclid || b.utm_campaign || b.ad_id ? "anuncio" : "perfil"
  const r = {
    email: texto(b.email, 160) || null, cidade: texto(b.cidade, 120) || null,
    objetivo: opcao("objetivo", b.objetivo), planta: opcao("planta", b.planta), prazo: opcao("prazo", b.prazo),
    entrada: opcao("entrada", b.entrada), conhece: opcao("conhece", b.conhece),
    faixa: faixas.some(f => f.nome === b.faixa) ? b.faixa : null,
  }
  const etapaForm = Math.max(1, Math.min(8, parseInt(b.etapa) || 1))
  const concluir = b.concluir === true
  if (concluir && (b.consentimento !== true || ["objetivo", "planta", "faixa", "prazo", "entrada", "conhece"].some(k => !r[k])))
    return res.status(400).json({ erro: "Responda todas as etapas e aceite o consentimento." })

  let lead = db.prepare("SELECT * FROM leads WHERE whatsapp = ?").get(whatsapp)
  const t = agora()
  if (!lead) {
    const id = db.prepare(`INSERT INTO leads (whatsapp, nome, origem, palavra, utm_source, utm_medium, utm_campaign, utm_content, campaign_id, adset_id, ad_id, fbclid, etapa_desde, criado_em, atualizado_em)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(whatsapp, nome, origem, palavra,
      ...["utm_source", "utm_medium", "utm_campaign", "utm_content", "campaign_id", "adset_id", "ad_id", "fbclid"].map(k => texto(b[k]) || null), t, t, t).lastInsertRowid
    historico(id, "sistema", `Formulário iniciado (origem: ${ORIGENS[origem]}${palavra ? " · " + palavra : ""})`)
    lead = db.prepare("SELECT * FROM leads WHERE id = ?").get(id)
  }

  const score = calcularScore(r, faixas)
  db.prepare(`UPDATE leads SET nome = ?, email = COALESCE(?, email), cidade = COALESCE(?, cidade), objetivo = COALESCE(?, objetivo), planta = COALESCE(?, planta),
    faixa = COALESCE(?, faixa), prazo = COALESCE(?, prazo), entrada = COALESCE(?, entrada), conhece = COALESCE(?, conhece), form_etapa = MAX(form_etapa, ?), atualizado_em = ? WHERE id = ?`)
    .run(nome, r.email, r.cidade, r.objetivo, r.planta, r.faixa, r.prazo, r.entrada, r.conhece, etapaForm, t, lead.id)
  if (!concluir) return res.json({ ok: true })

  const cl = classe(score)
  const jaConcluido = lead.form_status !== "iniciado"
  db.prepare("UPDATE leads SET score = ?, classe = ?, form_status = 'concluido', consent_em = ?, consent_texto = ? WHERE id = ?").run(score, cl, t, CONSENTIMENTO, lead.id)
  historico(lead.id, "sistema", `${jaConcluido ? "Formulário reenviado" : "Formulário concluído"} · score ${score} (${cl})`)
  if (cl === "frio" && lead.etapa === "Novo lead") {
    db.prepare("UPDATE leads SET etapa = ?, etapa_desde = ? WHERE id = ?").run(ETAPAS[9], t, lead.id)
    historico(lead.id, "etapa", ETAPAS[9])
  }
  if (cl === "quente" && !db.prepare("SELECT 1 FROM tarefas WHERE lead_id = ? AND tipo = 'primeiro_contato' AND feita_em IS NULL").get(lead.id))
    tarefa(lead.id, "Primeiro contato no WhatsApp (lead quente)", 1, "primeiro_contato")

  lead = db.prepare("SELECT * FROM leads WHERE id = ?").get(lead.id)
  const qualificado = score >= 70 && lerFaixas(c.FAIXAS_DE_INVESTIMENTO_FORM).find(f => f.nome === lead.faixa)?.compativel === true
  enviarMeta("Lead", "lead-" + lead.id, lead, req)
  if (qualificado) enviarMeta("QualifiedLead", "ql-" + lead.id, lead, req)
  res.json({ ok: true, eventos: { lead: "lead-" + lead.id, qualificado: qualificado ? "ql-" + lead.id : null } })
})

// ---------- login ----------
const falhas = new Map() // ip → { n, ate }: bloqueia 15 min após 5 senhas erradas
app.get("/login", (req, res) => res.render("login", { erro: null }))
app.post("/login", (req, res) => {
  const f = falhas.get(req.ip)
  if (f && f.n >= 5 && f.ate > Date.now()) return res.status(429).render("login", { erro: "Muitas tentativas. Aguarde 15 minutos." })
  const u = db.prepare("SELECT * FROM usuarios WHERE login = ?").get(texto(req.body.login, 40).toLowerCase())
  if (!u || !conferirSenha(String(req.body.senha || ""), u.senha_hash)) {
    falhas.set(req.ip, { n: (f && f.ate > Date.now() ? f.n : 0) + 1, ate: Date.now() + 15 * 60e3 })
    return res.status(401).render("login", { erro: "Login ou senha incorretos." })
  }
  falhas.delete(req.ip)
  const valor = assinar(`${u.id}:${Date.now() + 7 * 86400e3}`)
  res.setHeader("Set-Cookie", `sessao=${encodeURIComponent(valor)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 86400}${PRODUCAO ? "; Secure" : ""}`)
  res.redirect("/crm")
})
app.post("/sair", (req, res) => {
  res.setHeader("Set-Cookie", "sessao=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0")
  res.redirect("/login")
})

// ---------- CRM (exige login) ----------
const crm = express.Router()
crm.use((req, res, next) => {
  const s = cookies(req).sessao || ""
  const valor = s.slice(0, s.lastIndexOf("."))
  const ok = s && assinar(valor).length === s.length && crypto.timingSafeEqual(Buffer.from(assinar(valor)), Buffer.from(s))
  const [id, exp] = valor.split(":").map(Number)
  const u = ok && exp > Date.now() && db.prepare("SELECT id, login, nome, papel FROM usuarios WHERE id = ?").get(id)
  if (!u) return res.redirect("/login")
  req.usuario = res.locals.usuario = u
  res.locals.alertas = alertas()
  Object.assign(res.locals, { ETAPAS, ORIGENS, OPCOES, caminho: req.baseUrl + req.path })
  next()
})
const soAdmin = (req, res, next) => (req.usuario.papel === "admin" ? next() : res.status(403).send("Só a administradora pode fazer isso."))

function alertas() {
  const atrasadas = db.prepare(`SELECT t.*, l.nome FROM tarefas t JOIN leads l ON l.id = t.lead_id WHERE t.feita_em IS NULL AND t.prazo < ? ORDER BY t.prazo`).all(agora())
  const parados = db.prepare(`SELECT id, nome, etapa, etapa_desde FROM leads WHERE form_status != 'iniciado' AND etapa NOT IN (${FINAIS.map(() => "?").join(",")}) AND etapa_desde < ?`)
    .all(...FINAIS, somarHoras(-24 * 7))
  const quentes = db.prepare("SELECT id, nome, score, criado_em FROM leads WHERE classe = 'quente' AND form_status != 'iniciado' AND primeiro_contato_em IS NULL ORDER BY criado_em").all()
  return { atrasadas, parados, quentes, total: atrasadas.length + parados.length + quentes.length }
}
crm.get("/api/alertas", (req, res) => res.json({ quentes: res.locals.alertas.quentes.map(l => l.id), total: res.locals.alertas.total }))

function mudarEtapa(lead, etapa, usuario, extra = {}) {
  const t = agora()
  db.prepare("UPDATE leads SET etapa = ?, etapa_desde = ?, motivo_perda = ?, reuniao_em = COALESCE(?, reuniao_em), atualizado_em = ? WHERE id = ?")
    .run(etapa, t, etapa === "Perdido" ? extra.motivo : null, extra.reuniao_em || null, t, lead.id)
  historico(lead.id, "etapa", etapa + (extra.motivo ? ` · motivo: ${extra.motivo}` : ""), usuario)
  if (etapa === "Reunião agendada" && extra.reuniao_em) {
    const ms = new Date(extra.reuniao_em).getTime()
    for (const [titulo, horasAntes] of [["Lembrete da reunião (véspera)", 24], ["Lembrete da reunião (1 hora antes)", 1]]) {
      const prazo = new Date(ms - horasAntes * 3600e3).toISOString()
      if (prazo > t) db.prepare("INSERT INTO tarefas (lead_id, titulo, tipo, prazo, criado_em) VALUES (?, ?, 'lembrete', ?, ?)").run(lead.id, titulo, prazo, t)
    }
  }
}

crm.get("/", (req, res) => {
  const de = texto(req.query.de, 10), ate = texto(req.query.ate, 10), origem = req.query.origem in ORIGENS ? req.query.origem : ""
  let leads = db.prepare("SELECT * FROM leads").all()
  const abandonados = leads.filter(l => l.form_status === "iniciado")
  leads = leads.filter(l => l.form_status !== "iniciado")
  const filtro = l => (!de || l.criado_em >= de) && (!ate || l.criado_em.slice(0, 10) <= ate) && (!origem || l.origem === origem)
  leads = leads.filter(filtro)

  // Etapa mais avançada que cada lead já alcançou (o histórico guarda todas as passagens).
  const maxEtapa = {}
  for (const h of db.prepare("SELECT lead_id, texto FROM historico WHERE tipo = 'etapa'").all()) {
    const i = ETAPAS.findIndex(e => h.texto.startsWith(e))
    if (i >= 0 && i <= 7) maxEtapa[h.lead_id] = Math.max(maxEtapa[h.lead_id] ?? 0, i)
  }
  const alcancou = (lista, i) => lista.filter(l => (maxEtapa[l.id] ?? 0) >= i).length
  const resumo = lista => {
    const q = lista.filter(l => l.score >= 70).length, ag = alcancou(lista, 3), re = alcancou(lista, 4)
    return { leads: lista.length, qualificados: q, taxa: lista.length ? Math.round((100 * q) / lista.length) : 0,
      agendadas: ag, realizadas: re, comparecimento: ag ? Math.round((100 * re) / ag) : 0, propostas: alcancou(lista, 5), vendas: alcancou(lista, 7) }
  }
  const contatados = leads.filter(l => l.primeiro_contato_em)
  const tempoMedio = contatados.length ? Math.round(contatados.reduce((s, l) => s + (new Date(l.primeiro_contato_em) - new Date(l.criado_em)), 0) / contatados.length / 60e3) : null

  const porOrigem = Object.entries(ORIGENS).map(([k, nome]) => ({ nome, ...resumo(leads.filter(l => l.origem === k)) })).filter(r => r.leads)
  const reels = db.prepare("SELECT * FROM reels ORDER BY data DESC").all().map(r => {
    const ls = leads.filter(l => l.palavra === r.palavra.toUpperCase())
    return { ...r, leads: ls.length, qualificados: ls.filter(l => l.score >= 70).length }
  })
  res.render("dashboard", { r: resumo(leads), porOrigem, reels, tempoMedio, abandonados: abandonados.filter(filtro).length, de, ate, origem })
})

crm.get("/pipeline", (req, res) => {
  const leads = db.prepare("SELECT id, nome, score, classe, etapa, origem, palavra FROM leads WHERE form_status != 'iniciado' ORDER BY score DESC").all()
  res.render("pipeline", { leads })
})

function buscarLeads(q) {
  const where = [], args = []
  if (q.status === "abandonado") where.push("form_status = 'iniciado'")
  else where.push("form_status != 'iniciado'")
  for (const [campo, valor] of [["classe", q.classe], ["origem", q.origem], ["etapa", q.etapa]]) if (valor) { where.push(`${campo} = ?`); args.push(String(valor)) }
  if (q.palavra) { where.push("palavra = ?"); args.push(String(q.palavra).toUpperCase()) }
  if (q.de) { where.push("criado_em >= ?"); args.push(String(q.de)) }
  if (q.ate) { where.push("substr(criado_em, 1, 10) <= ?"); args.push(String(q.ate)) }
  return db.prepare(`SELECT * FROM leads WHERE ${where.join(" AND ")} ORDER BY criado_em DESC`).all(...args)
}

crm.get("/leads", (req, res) => res.render("leads", { leads: buscarLeads(req.query), q: req.query }))

crm.get("/leads.csv", (req, res) => {
  const leads = buscarLeads(req.query)
  const cols = ["id", "nome", "whatsapp", "email", "cidade", "origem", "palavra", "utm_source", "utm_campaign", "campaign_id", "adset_id", "ad_id", "objetivo", "planta", "faixa", "prazo", "entrada", "conhece", "score", "classe", "etapa", "responsavel", "motivo_perda", "consent_em", "criado_em"]
  const esc = v => `"${String(v ?? "").replace(/"/g, '""').replace(/^[=+\-@]/, "'$&")}"` // evita fórmula no Excel
  res.type("text/csv").attachment("leads-sun-beach-home.csv")
  res.send("﻿" + [cols.join(";"), ...leads.map(l => cols.map(c => esc(l[c])).join(";"))].join("\n"))
})

crm.post("/leads", (req, res) => {
  const whatsapp = normalizarWhats(req.body.whatsapp), nome = texto(req.body.nome, 120)
  if (!whatsapp || !nome) return res.status(400).send("Informe nome e WhatsApp com DDD. <a href='/crm/leads'>Voltar</a>")
  const existente = db.prepare("SELECT id FROM leads WHERE whatsapp = ?").get(whatsapp)
  if (existente) return res.redirect("/crm/leads/" + existente.id)
  const t = agora(), origem = req.body.origem in ORIGENS ? req.body.origem : "outro"
  const palavra = texto(req.body.palavra, 30).toUpperCase().replace(/[^A-Z0-9_]/g, "") || null
  const id = db.prepare("INSERT INTO leads (whatsapp, nome, origem, palavra, form_status, responsavel, etapa_desde, criado_em, atualizado_em) VALUES (?, ?, ?, ?, 'manual', ?, ?, ?, ?)")
    .run(whatsapp, nome, origem, palavra, req.usuario.nome, t, t, t).lastInsertRowid
  historico(id, "sistema", "Lead cadastrado manualmente", req.usuario.nome)
  res.redirect("/crm/leads/" + id)
})

const acharLead = (req, res, next) => {
  req.lead = db.prepare("SELECT * FROM leads WHERE id = ?").get(Number(req.params.id))
  return req.lead ? next() : res.status(404).send("Lead não encontrado.")
}

crm.get("/leads/:id", acharLead, (req, res) => {
  const c = cfg(), l = req.lead
  const msgs = [["Primeiro contato", c.MSG_PRIMEIRO_CONTATO], ["Alinhamento da perspectiva de preço", c.MSG_PERSPECTIVA], ["Recuperação · 2 horas", c.MSG_RECUPERACAO_2H],
    ["Recuperação · 24 horas", c.MSG_RECUPERACAO_24H], ["Recuperação · 3 dias", c.MSG_RECUPERACAO_3D], ["Lembrete de reunião", c.MSG_LEMBRETE_REUNIAO]]
    .map(([titulo, modelo]) => { const txt = mensagem(modelo, l, c); return { titulo, txt, link: txt && linkWhats(l.whatsapp, txt) } })
  res.render("lead", {
    l, msgs, faixas: lerFaixas(c.FAIXAS_DE_INVESTIMENTO_FORM),
    historico: db.prepare("SELECT * FROM historico WHERE lead_id = ? ORDER BY em DESC").all(l.id),
    tarefas: db.prepare("SELECT * FROM tarefas WHERE lead_id = ? ORDER BY feita_em IS NOT NULL, prazo").all(l.id),
    usuarios: db.prepare("SELECT nome FROM usuarios").all(), agoraIso: agora(),
  })
})

// Edição da ficha: novas respostas (ex.: vindas da conversa no WhatsApp) recalculam o score.
crm.post("/leads/:id", acharLead, (req, res) => {
  const b = req.body, l = req.lead
  const faixas = lerFaixas(cfg().FAIXAS_DE_INVESTIMENTO_FORM)
  const r = { objetivo: opcao("objetivo", b.objetivo), planta: opcao("planta", b.planta), prazo: opcao("prazo", b.prazo), entrada: opcao("entrada", b.entrada), conhece: opcao("conhece", b.conhece),
    faixa: faixas.some(f => f.nome === b.faixa) ? b.faixa : null }
  const score = calcularScore(r, faixas)
  const whatsapp = normalizarWhats(b.whatsapp) || l.whatsapp
  if (whatsapp !== l.whatsapp && db.prepare("SELECT 1 FROM leads WHERE whatsapp = ?").get(whatsapp)) return res.status(400).send("Já existe um lead com esse WhatsApp.")
  db.prepare(`UPDATE leads SET nome = ?, whatsapp = ?, email = ?, cidade = ?, origem = ?, palavra = ?, responsavel = ?, objetivo = ?, planta = ?, faixa = ?, prazo = ?, entrada = ?, conhece = ?, score = ?, classe = ?, atualizado_em = ? WHERE id = ?`)
    .run(texto(b.nome, 120) || l.nome, whatsapp, texto(b.email, 160) || null, texto(b.cidade, 120) || null, b.origem in ORIGENS ? b.origem : l.origem,
      texto(b.palavra, 30).toUpperCase().replace(/[^A-Z0-9_]/g, "") || null, texto(b.responsavel, 60) || null,
      r.objetivo, r.planta, r.faixa, r.prazo, r.entrada, r.conhece, score, classe(score), agora(), l.id)
  if (score !== l.score) historico(l.id, "sistema", `Score recalculado: ${l.score} → ${score} (${classe(score)})`, req.usuario.nome)
  res.redirect("/crm/leads/" + l.id)
})

crm.post("/leads/:id/etapa", acharLead, (req, res) => {
  const etapa = req.body.etapa, motivo = texto(req.body.motivo, 300), reuniao = texto(req.body.reuniao_em, 30)
  const volta = m => (req.is("json") ? res.status(400).json({ erro: m }) : res.status(400).send(m + " <a href='/crm/leads/" + req.lead.id + "'>Voltar</a>"))
  if (!ETAPAS.includes(etapa)) return volta("Etapa inválida.")
  if (etapa === "Perdido" && !motivo) return volta("Informe o motivo da perda.")
  // Data/hora digitada no fuso de Alagoas (UTC-3, sem horário de verão).
  const reuniao_em = reuniao && !isNaN(new Date(reuniao + "-03:00")) ? new Date(reuniao + "-03:00").toISOString() : null
  if (etapa === "Reunião agendada" && !reuniao_em) return volta("Informe a data e hora da reunião.")
  if (etapa !== req.lead.etapa) mudarEtapa(req.lead, etapa, req.usuario.nome, { motivo, reuniao_em })
  req.is("json") ? res.json({ ok: true }) : res.redirect("/crm/leads/" + req.lead.id)
})

crm.post("/leads/:id/nota", acharLead, (req, res) => {
  const t = texto(req.body.texto, 4000)
  if (t) historico(req.lead.id, req.body.tipo === "conversa" ? "conversa" : "nota", t, req.usuario.nome)
  res.redirect("/crm/leads/" + req.lead.id)
})

// Primeiro contato enviado: fecha a tarefa de 1h e agenda a sequência de recuperação (2h, 24h, 3 dias).
crm.post("/leads/:id/contato", acharLead, (req, res) => {
  const l = req.lead, t = agora()
  if (!l.primeiro_contato_em) db.prepare("UPDATE leads SET primeiro_contato_em = ? WHERE id = ?").run(t, l.id)
  db.prepare("UPDATE tarefas SET feita_em = ? WHERE lead_id = ? AND tipo = 'primeiro_contato' AND feita_em IS NULL").run(t, l.id)
  if (!db.prepare("SELECT 1 FROM tarefas WHERE lead_id = ? AND tipo = 'recuperacao' AND feita_em IS NULL").get(l.id)) {
    tarefa(l.id, "Recuperação 2h: enviar mensagem se não respondeu", 2, "recuperacao")
    tarefa(l.id, "Recuperação 24h: enviar conteúdo (planta ou sistema de condomínio)", 24, "recuperacao")
    tarefa(l.id, "Recuperação 3 dias: última chamada; sem resposta → nutrição/remarketing", 72, "recuperacao")
  }
  historico(l.id, "sistema", "Primeiro contato enviado no WhatsApp", req.usuario.nome)
  if (l.etapa === "Novo lead") mudarEtapa(l, "Em qualificação (WhatsApp)", req.usuario.nome)
  res.redirect("/crm/leads/" + l.id)
})

crm.post("/leads/:id/respondeu", acharLead, (req, res) => {
  db.prepare("UPDATE tarefas SET feita_em = ? WHERE lead_id = ? AND tipo = 'recuperacao' AND feita_em IS NULL").run(agora(), req.lead.id)
  historico(req.lead.id, "sistema", "Lead respondeu: sequência de recuperação encerrada", req.usuario.nome)
  res.redirect("/crm/leads/" + req.lead.id)
})

crm.post("/leads/:id/tarefa", acharLead, (req, res) => {
  const titulo = texto(req.body.titulo, 200), prazo = new Date(texto(req.body.prazo, 30) + "-03:00")
  if (titulo && !isNaN(prazo)) db.prepare("INSERT INTO tarefas (lead_id, titulo, prazo, criado_em) VALUES (?, ?, ?, ?)").run(req.lead.id, titulo, prazo.toISOString(), agora())
  res.redirect("/crm/leads/" + req.lead.id)
})

crm.post("/tarefas/:id/feita", (req, res) => {
  const t = db.prepare("SELECT lead_id FROM tarefas WHERE id = ?").get(Number(req.params.id))
  if (!t) return res.status(404).send("Tarefa não encontrada.")
  db.prepare("UPDATE tarefas SET feita_em = ? WHERE id = ?").run(agora(), Number(req.params.id))
  res.redirect(req.get("referer") || "/crm/leads/" + t.lead_id)
})

// LGPD: exclusão definitiva a pedido do lead (histórico e tarefas saem junto, por cascata).
crm.post("/leads/:id/excluir", soAdmin, acharLead, (req, res) => {
  db.prepare("DELETE FROM leads WHERE id = ?").run(req.lead.id)
  console.log(`LGPD: lead ${req.lead.id} excluído por ${req.usuario.nome} em ${agora()}`)
  res.redirect("/crm/leads")
})

crm.get("/reels", (req, res) => {
  const leads = db.prepare("SELECT palavra, score FROM leads WHERE form_status != 'iniciado' AND palavra IS NOT NULL").all()
  const reels = db.prepare("SELECT * FROM reels ORDER BY data DESC").all().map(r => {
    const ls = leads.filter(l => l.palavra === r.palavra.toUpperCase())
    return { ...r, leads: ls.length, qualificados: ls.filter(l => l.score >= 70).length }
  })
  res.render("reels", { reels, base: cfg().DOMINIO_DA_PAGINA_DO_FORM })
})
crm.post("/reels", (req, res) => {
  const b = req.body, palavra = texto(b.palavra, 30).toUpperCase().replace(/[^A-Z0-9_]/g, "")
  const n = v => Math.max(0, parseInt(v) || 0)
  if (!palavra || !texto(b.gancho)) return res.status(400).send("Informe gancho e palavra-chave. <a href='/crm/reels'>Voltar</a>")
  if (b.id) db.prepare("UPDATE reels SET data = ?, gancho = ?, palavra = ?, views = ?, comentarios = ?, visitas = ? WHERE id = ?").run(texto(b.data, 10), texto(b.gancho, 300), palavra, n(b.views), n(b.comentarios), n(b.visitas), Number(b.id))
  else db.prepare("INSERT INTO reels (data, gancho, palavra, views, comentarios, visitas) VALUES (?, ?, ?, ?, ?, ?)").run(texto(b.data, 10) || agora().slice(0, 10), texto(b.gancho, 300), palavra, n(b.views), n(b.comentarios), n(b.visitas))
  res.redirect("/crm/reels")
})

crm.get("/config", soAdmin, (req, res) => res.render("config", { c: cfg(), capi: !!process.env.META_CAPI_TOKEN, salvo: req.query.salvo }))
crm.post("/config", soAdmin, (req, res) => {
  const existentes = Object.keys(cfg())
  for (const k of existentes) if (k in req.body) db.prepare("UPDATE config SET valor = ? WHERE chave = ?").run(texto(req.body[k], 4000).replace(/\r/g, ""), k)
  res.redirect("/crm/config?salvo=1")
})

app.use("/crm", crm)

if (require.main === module) {
  const porta = process.env.PORT || 3001
  app.listen(porta, () => console.log(`CRM Sun Beach Home em http://localhost:${porta}`))
}
module.exports = app
