const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches

// Menu mobile
const menuBtn = document.getElementById("menuBtn")
const nav = document.getElementById("nav")
menuBtn.onclick = () => {
  const open = nav.classList.toggle("open")
  menuBtn.setAttribute("aria-expanded", open)
}
nav.querySelectorAll("a").forEach(a => (a.onclick = () => nav.classList.remove("open")))

// Barra de progresso, header encolhido e botão de topo
const progress = document.getElementById("progress")
const header = document.getElementById("topo")
const toTop = document.getElementById("toTop")
addEventListener("scroll", () => {
  const max = document.documentElement.scrollHeight - innerHeight
  progress.style.width = (scrollY / max) * 100 + "%"
  header.classList.toggle("scrolled", scrollY > 40)
  toTop.classList.toggle("show", scrollY > 600)
}, { passive: true })

// Efeito de digitação
const words = ["Desenvolvedora Fullstack", "Video Maker Mobile", "Gestora de Instagram", "Analista de dados"]
const typed = document.getElementById("typed")
if (!reduce) {
  let w = 0, c = words[0].length, del = true
  const tick = () => {
    const word = words[w]
    c += del ? -1 : 1
    typed.textContent = word.slice(0, c)
    if (!del && c === word.length) { del = true; return setTimeout(tick, 1800) }
    if (del && c === 0) { del = false; w = (w + 1) % words.length }
    setTimeout(tick, del ? 50 : 100)
  }
  setTimeout(tick, 1800)
}

// Contadores animados
const count = el => {
  const to = +el.dataset.to
  if (reduce) return (el.textContent = to)
  const start = performance.now()
  const step = now => {
    const p = Math.min((now - start) / 1500, 1)
    el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)))
    if (p < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

// Revelar elementos ao rolar
const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return
    e.target.classList.add("visible")
    e.target.querySelectorAll(".count").forEach(count)
    setTimeout(() => (e.target.style.transitionDelay = ""), 1200) // senão o tilt fica atrasado
    io.unobserve(e.target)
  })
}, { threshold: 0.15 })
document.querySelectorAll(".reveal").forEach((el, i) => {
  el.style.transitionDelay = (i % 4) * 80 + "ms"
  io.observe(el)
})

// Filtro de projetos
document.querySelectorAll(".filter").forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll(".filter").forEach(b => b.classList.toggle("active", b === btn))
    const f = btn.dataset.filter
    document.querySelectorAll(".card").forEach(card => {
      card.hidden = f !== "todos" && card.dataset.tipo !== f
    })
  }
})

// Abas de nichos do portfólio de vídeo
const nichoTabs = document.querySelectorAll("#nichoTabs .filter")
nichoTabs.forEach(btn => {
  btn.onclick = () => {
    nichoTabs.forEach(b => b.classList.toggle("active", b === btn))
    document.querySelectorAll(".nicho").forEach(n => (n.hidden = n.dataset.nicho !== btn.dataset.nicho))
    document.getElementById("q-nicho").value = btn.textContent.replace(/\s*\d+$/, "").trim()
  }
})

// Orçamento: monta a mensagem e abre o WhatsApp
document.getElementById("quote").onsubmit = e => {
  e.preventDefault()
  const v = id => document.getElementById(id).value.trim()
  const linhas = [
    `Olá, Rayca! Sou ${v("q-nome")}${v("q-empresa") ? ` (${v("q-empresa")})` : ""}.`,
    `Serviço: ${v("q-servico")}`,
    v("q-nicho") && `Tipo de conteúdo: ${v("q-nicho")}`,
    v("q-ideia") && `Ideia: ${v("q-ideia")}`,
  ].filter(Boolean)
  open("https://wa.me/5582996304284?text=" + encodeURIComponent(linhas.join("\n")), "_blank", "noopener")
}

// Timecode do "REC" na foto
const tc = document.getElementById("tc")
if (!reduce) {
  const t0 = performance.now(), pad = n => String(n).padStart(2, "0")
  setInterval(() => {
    const s = (performance.now() - t0) / 1000
    tc.textContent = `00:${pad(Math.floor(s / 60) % 60)}:${pad(Math.floor(s) % 60)}:${pad(Math.floor((s % 1) * 30))}`
  }, 33)
}

// Brilho seguindo o mouse e cards com inclinação 3D (só em desktop)
if (!reduce && matchMedia("(pointer: fine)").matches) {
  const glow = document.getElementById("cursorGlow")
  addEventListener("pointermove", e => {
    glow.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`
  }, { passive: true })

  document.querySelectorAll(".tilt").forEach(el => {
    el.addEventListener("pointermove", e => {
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5
      const y = (e.clientY - r.top) / r.height - 0.5
      el.style.transform = `perspective(800px) rotateX(${-y * 8}deg) rotateY(${x * 8}deg) translateY(-6px)`
    })
    el.addEventListener("pointerleave", () => (el.style.transform = ""))
  })
}

// Título do topo aparece palavra por palavra
document.querySelectorAll(".split").forEach(el => {
  let i = 0
  const wrap = node => {
    if (node.nodeType === 3) {
      const frag = document.createDocumentFragment()
      node.textContent.split(/(\s+)/).forEach(w => {
        if (!w.trim()) return frag.append(w)
        const s = document.createElement("span")
        s.className = "word"; s.textContent = w; s.style.animationDelay = i++ * 90 + "ms"
        frag.append(s)
      })
      node.replaceWith(frag)
    } else [...node.childNodes].forEach(wrap)
  }
  wrap(el)
})

// Botões de serviço já escolhem o serviço no formulário
document.querySelectorAll("[data-servico]").forEach(a =>
  a.addEventListener("click", () => (document.getElementById("q-servico").value = a.dataset.servico)))

// Convite de orçamento ao passar da metade da página (uma vez por visita)
const toast = document.getElementById("toast")
const fecharToast = () => { toast.classList.remove("show"); sessionStorage.toast = 1 }
document.getElementById("toastX").onclick = fecharToast
document.getElementById("toastGo").onclick = fecharToast
addEventListener("scroll", () => {
  if (sessionStorage.toast || toast.classList.contains("show")) return
  const contato = document.getElementById("contato").getBoundingClientRect().top
  if (scrollY > document.documentElement.scrollHeight * 0.45 && contato > innerHeight) {
    toast.hidden = false; requestAnimationFrame(() => toast.classList.add("show"))
  }
}, { passive: true })

if (!reduce && matchMedia("(pointer: fine)").matches) {
  // Botões magnéticos
  document.querySelectorAll(".magnetic").forEach(b => {
    b.addEventListener("pointermove", e => {
      const r = b.getBoundingClientRect()
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`
    })
    b.addEventListener("pointerleave", () => (b.style.transform = ""))
  })

  // Luz que acompanha o mouse dentro dos cards
  document.querySelectorAll(".card, .service, .skill-group, .video-steps div, .faq details").forEach(el => {
    el.classList.add("spot")
    el.addEventListener("pointermove", e => {
      const r = el.getBoundingClientRect()
      el.style.setProperty("--x", e.clientX - r.left + "px")
      el.style.setProperty("--y", e.clientY - r.top + "px")
    })
  })

  // Foto do topo com leve profundidade
  const foto = document.querySelector(".hero-img")
  addEventListener("pointermove", e => {
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5
    foto.style.transform = `translate(${x * -18}px, ${y * -18}px)`
  }, { passive: true })
}
