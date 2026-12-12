const { DatabaseSync } = require("node:sqlite")
const crypto = require("node:crypto")

const db = new DatabaseSync(process.env.DB_PATH || __dirname + "/crm.db")
db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS usuarios (id INTEGER PRIMARY KEY, login TEXT UNIQUE NOT NULL, nome TEXT NOT NULL, papel TEXT NOT NULL, senha_hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS config (chave TEXT PRIMARY KEY, valor TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY, whatsapp TEXT UNIQUE NOT NULL, nome TEXT NOT NULL, email TEXT, cidade TEXT,
  origem TEXT NOT NULL DEFAULT 'perfil', palavra TEXT,
  utm_source TEXT, utm_medium TEXT, utm_campaign TEXT, utm_content TEXT, campaign_id TEXT, adset_id TEXT, ad_id TEXT, fbclid TEXT,
  objetivo TEXT, planta TEXT, faixa TEXT, prazo TEXT, entrada TEXT, conhece TEXT,
  score INTEGER NOT NULL DEFAULT 0, classe TEXT NOT NULL DEFAULT 'frio',
  etapa TEXT NOT NULL DEFAULT 'Novo lead', etapa_desde TEXT NOT NULL, responsavel TEXT, motivo_perda TEXT,
  form_status TEXT NOT NULL DEFAULT 'iniciado', form_etapa INTEGER NOT NULL DEFAULT 1,
  consent_em TEXT, consent_texto TEXT, reuniao_em TEXT, primeiro_contato_em TEXT,
  criado_em TEXT NOT NULL, atualizado_em TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS historico (id INTEGER PRIMARY KEY, lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE, em TEXT NOT NULL, usuario TEXT, tipo TEXT NOT NULL, texto TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS tarefas (id INTEGER PRIMARY KEY, lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE, titulo TEXT NOT NULL, tipo TEXT, prazo TEXT NOT NULL, feita_em TEXT, criado_em TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS reels (id INTEGER PRIMARY KEY, data TEXT NOT NULL, gancho TEXT NOT NULL, palavra TEXT NOT NULL, views INTEGER DEFAULT 0, comentarios INTEGER DEFAULT 0, visitas INTEGER DEFAULT 0);
`)

const ETAPAS = ["Novo lead", "Em qualificação (WhatsApp)", "Qualificado", "Reunião agendada", "Reunião realizada",
  "Proposta apresentada", "Negociação", "Venda fechada", "Perdido", "Lista de espera / próximos lançamentos"]
const ORIGENS = { anuncio: "Anúncio", reel: "Reel de teste", perfil: "Perfil", indicacao: "Indicação", outro: "Outro" }

const AVISO = "valores estimados, sujeitos a confirmação no lançamento"

// Seção 2 + textos da seção 10. Valores vazios ficam vazios: quem preenche é a Rayca, no painel.
const CONFIG_PADRAO = {
  PRECO_PERSPECTIVA_A_PARTIR_DE: "", ENTRADA_PERSPECTIVA: "", MENSAL_PERSPECTIVA: "",
  FAIXAS_DE_INVESTIMENTO_FORM: "", WHATSAPP_HULDA: "", INSTAGRAM_HULDA: "@huldatorres_imoveis",
  PAGINA_FACEBOOK_HULDA: "", CONTA_DE_ANUNCIOS_META: "", BUSINESS_MANAGER_ID: "", PIXEL_DATASET_ID: "",
  DOMINIO_DO_CRM: "", DOMINIO_DA_PAGINA_DO_FORM: "", VERBA_TESTE: "R$ 20/dia por 7 dias (R$ 140 total)",
  MSG_PRIMEIRO_CONTATO: "Oi, [nome]! Aqui é a Hulda Torres. Vi que você entrou na lista prioritária do Sun Beach Home, na Barra de São Miguel. Posso te apresentar as plantas de 2 e 3 suítes e explicar como funciona a compra a preço de custo, em uma conversa rápida de 15 minutos?",
  MSG_PERSPECTIVA: "Antes de te apresentar, só para alinhar: a perspectiva de investimento do Sun Beach Home parte de [PRECO_PERSPECTIVA], com entrada de [ENTRADA] e mensais de [MENSAL], " + AVISO + ". Essa faixa faz sentido para você hoje?",
  MSG_RECUPERACAO_2H: "Oi, [nome], vi que você entrou na lista prioritária do Sun Beach Home. Quer que eu te mande o guia rápido de como funciona a compra a preço de custo?",
  MSG_RECUPERACAO_24H: "Oi, [nome]! Separei a planta do Sun Beach Home para você dar uma olhada. Se quiser, te apresento tudo em 15 minutos, no horário que for melhor para você.",
  MSG_RECUPERACAO_3D: "[nome], vou encerrar sua prioridade por aqui para liberar a lista. Se ainda fizer sentido conhecer o Sun Beach Home, é só me responder por aqui.",
  MSG_LEMBRETE_REUNIAO: "Oi, [nome]! Passando para lembrar da nossa conversa sobre o Sun Beach Home em [reuniao]. Até lá!",
}
for (const [k, v] of Object.entries(CONFIG_PADRAO)) db.prepare("INSERT OR IGNORE INTO config (chave, valor) VALUES (?, ?)").run(k, v)

const cfg = () => Object.fromEntries(db.prepare("SELECT chave, valor FROM config").all().map(r => [r.chave, r.valor]))
const agora = () => new Date().toISOString()
const somarHoras = (h, base = Date.now()) => new Date(base + h * 3600e3).toISOString()

function hashSenha(senha) {
  const sal = crypto.randomBytes(16).toString("hex")
  return sal + ":" + crypto.scryptSync(senha, sal, 64).toString("hex")
}
function conferirSenha(senha, guardado) {
  const [sal, hash] = String(guardado).split(":")
  const teste = crypto.scryptSync(senha, sal, 64)
  return crypto.timingSafeEqual(teste, Buffer.from(hash, "hex"))
}

// Usuários da seção 2, criados na primeira execução a partir das senhas em variáveis de ambiente.
for (const [login, nome, papel, env] of [["rayca", "Rayca", "admin", "SENHA_RAYCA"], ["hulda", "Hulda", "corretora", "SENHA_HULDA"]]) {
  if (process.env[env] && !db.prepare("SELECT 1 FROM usuarios WHERE login = ?").get(login))
    db.prepare("INSERT INTO usuarios (login, nome, papel, senha_hash) VALUES (?, ?, ?, ?)").run(login, nome, papel, hashSenha(process.env[env]))
}

module.exports = { db, ETAPAS, ORIGENS, AVISO, cfg, agora, somarHoras, hashSenha, conferirSenha }
