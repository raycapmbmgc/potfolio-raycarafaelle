// Opções do formulário (valor salvo → texto exibido). Faixas de investimento vêm das configurações.
const OPCOES = {
  objetivo: { investimento: "Investimento", uso: "Uso próprio" },
  planta: { "2s": "2 suítes", "3s": "3 suítes", indeciso: "Ainda não sei" },
  prazo: { "30": "Até 30 dias", "60": "31 a 60 dias", "90": "61 a 90 dias", pesquisando: "Só pesquisando" },
  entrada: { sim: "Sim", parcial: "Parcial", nao: "Ainda não" },
  conhece: { sim: "Sim", quero: "Não, mas quero conhecer", online: "Prefiro reunião online" },
}

// Faixas configuradas, uma por linha; "*" no início marca as compatíveis com a perspectiva de preço.
function lerFaixas(texto) {
  return String(texto || "").split("\n").map(l => l.trim()).filter(Boolean)
    .map(l => ({ nome: l.replace(/^\*\s*/, ""), compativel: l.startsWith("*") }))
}

// Seção 7 da especificação. "Entrada parcial" não pontua: o critério é "tem entrada disponível".
function calcularScore(r, faixas) {
  const faixa = faixas.find(f => f.nome === r.faixa)
  let s = 0
  if (faixa && faixa.compativel) s += 30
  if (r.entrada === "sim") s += 20
  if (r.prazo === "30" || r.prazo === "60") s += 20
  if (r.objetivo === "investimento") s += 15
  if (r.planta === "2s" || r.planta === "3s") s += 10
  if (r.conhece === "sim" || r.conhece === "online") s += 5
  return s
}

const classe = s => (s >= 70 ? "quente" : s >= 40 ? "morno" : "frio")

module.exports = { OPCOES, lerFaixas, calcularScore, classe }
