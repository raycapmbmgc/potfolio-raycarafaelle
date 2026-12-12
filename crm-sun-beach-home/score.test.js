const test = require("node:test")
const assert = require("node:assert")
const { lerFaixas, calcularScore, classe } = require("./score")

const faixas = lerFaixas("Até R$ 400 mil\n*R$ 400 a 600 mil\n* Acima de R$ 600 mil\n")

test("lê faixas e marca as compatíveis", () => {
  assert.deepStrictEqual(faixas.map(f => f.compativel), [false, true, true])
  assert.strictEqual(faixas[2].nome, "Acima de R$ 600 mil")
})

test("lead perfeito soma 100 e é quente", () => {
  const s = calcularScore({ faixa: "R$ 400 a 600 mil", entrada: "sim", prazo: "60", objetivo: "investimento", planta: "3s", conhece: "online" }, faixas)
  assert.strictEqual(s, 100)
  assert.strictEqual(classe(s), "quente")
})

test("faixa fora da perspectiva perde 30 pontos; limites das classes", () => {
  const s = calcularScore({ faixa: "Até R$ 400 mil", entrada: "sim", prazo: "30", objetivo: "investimento", planta: "2s", conhece: "sim" }, faixas)
  assert.strictEqual(s, 70) // 20+20+15+10+5, sem os 30 da faixa
  const s2 = calcularScore({ faixa: "Até R$ 400 mil", entrada: "parcial", prazo: "pesquisando", objetivo: "uso", planta: "indeciso", conhece: "quero" }, faixas)
  assert.strictEqual(s2, 0)
  assert.strictEqual(classe(39), "frio")
  assert.strictEqual(classe(40), "morno")
  assert.strictEqual(classe(69), "morno")
})
