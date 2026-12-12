const form = document.getElementById("form")
const passos = [...form.querySelectorAll(".passo")]
const erro = document.getElementById("erro")
const params = new URLSearchParams(location.search)
const origem = {}
for (const k of ["o", "k", "utm_source", "utm_medium", "utm_campaign", "utm_content", "campaign_id", "adset_id", "ad_id", "fbclid"]) if (params.get(k)) origem[k] = params.get(k)
let atual = 1, iniciado = false

const linkWhats = txt => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(txt)}`
const direto = document.getElementById("whats-direto")
if (direto) direto.href = linkWhats(`Olá, Hulda! Vim pelo Instagram${origem.k ? " (" + origem.k.toUpperCase() + ")" : ""} e quero saber mais do Sun Beach Home.`)

function mostrar(n) {
  atual = n
  passos.forEach(p => p.classList.toggle("ativo", +p.dataset.passo === n))
  document.getElementById("barra").style.width = Math.round((Math.min(n, 8) / 8) * 100) + "%"
  document.getElementById("voltar").style.visibility = n > 1 && n < 9 ? "visible" : "hidden"
  document.getElementById("avancar").textContent = n === 8 ? "Entrar na lista" : "Continuar"
  if (n === 9) { document.getElementById("acoes").hidden = true; document.getElementById("direto")?.remove() }
  erro.textContent = ""
  window.scrollTo(0, 0)
}

function dados() {
  const d = Object.fromEntries(new FormData(form))
  d.consentimento = form.consentimento.checked
  return { ...origem, ...d }
}

function validar(n) {
  if (n === 1) {
    if (!form.nome.value.trim()) return "Informe seu nome."
    if (form.whatsapp.value.replace(/\D/g, "").length < 10) return "Informe seu WhatsApp com DDD."
    return ""
  }
  if (n === 8) return form.consentimento.checked ? "" : "Para entrar na lista, marque o consentimento."
  const campo = passos[n - 1].querySelector("input[type=radio]")
  return campo && !form.querySelector(`input[name="${campo.name}"]:checked`) ? "Escolha uma opção." : campo ? "" : "Opção indisponível no momento."
}

async function enviar(extra) {
  const r = await fetch("/api/lista", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...dados(), ...extra }) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.erro || "Não foi possível salvar. Tente de novo.")
  return j
}

form.addEventListener("submit", async e => {
  e.preventDefault()
  const problema = validar(atual)
  if (problema) return (erro.textContent = problema)
  const botao = document.getElementById("avancar")
  botao.disabled = true
  try {
    if (atual < 8) {
      // Salva o progresso: quem para no meio fica como "formulário iniciado" no CRM.
      await enviar({ etapa: atual + 1 })
      if (!iniciado && CONFIG.pixel) fbq("trackCustom", "FormularioIniciado")
      iniciado = true
      if (CONFIG.pixel) fbq("trackCustom", "FormularioEtapa", { etapa: atual + 1 })
      mostrar(atual + 1)
    } else {
      const j = await enviar({ etapa: 8, concluir: true })
      if (CONFIG.pixel) {
        fbq("track", "Lead", {}, { eventID: j.eventos.lead })
        if (j.eventos.qualificado) fbq("trackCustom", "QualifiedLead", {}, { eventID: j.eventos.qualificado })
      }
      const obrigado = document.getElementById("whats-obrigado")
      if (obrigado) obrigado.href = linkWhats(`Olá, Hulda! Sou ${form.nome.value.trim()} e acabei de entrar na lista prioritária do Sun Beach Home.`)
      mostrar(9)
    }
  } catch (err) {
    erro.textContent = err.message
  } finally {
    botao.disabled = false
  }
})

document.getElementById("voltar").addEventListener("click", () => mostrar(atual - 1))
