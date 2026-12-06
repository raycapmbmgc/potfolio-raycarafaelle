const express = require("express")
const app = express()

app.set("view engine", "ejs")
app.use(express.static("public"))

// Conteúdo do portfólio: edite aqui para atualizar o site.
const site = {
  github: "https://github.com/raycapmbmgc",
  linkedin: "https://www.linkedin.com/in/rayca-r-0a5808285/",
  whatsapp: "https://wa.me/5582996304284",
  // Coloque o link do seu Instagram, ex: "https://www.instagram.com/seu_usuario/"
  instagram: "",
  instagramUser: "",

  // Fotos para a galeria (salve em public/img/galeria/ e liste o nome do arquivo aqui)
  galeria: [
    // { src: "/img/galeria/evento.jpg", legenda: "Palestra no evento X" },
  ],

  // Vídeos do portfólio: salve o .mp4 em public/videos/ (ou use um link de embed do YouTube)
  videos: [
    // { src: "/videos/reel-cliente.mp4", titulo: "Reels para loja de roupas" },
    // { src: "https://www.youtube.com/embed/ID_DO_VIDEO", titulo: "Vídeo institucional" },
  ],

  stats: [
    { valor: 50, sufixo: "+", label: "Repositórios no GitHub" },
    { valor: 15, sufixo: "+", label: "Tecnologias" },
    { valor: 100, sufixo: "%", label: "Responsivo e focado no usuário" },
  ],

  servicos: [
    { icone: "🌐", titulo: "Sites institucionais", texto: "Sites rápidos, bonitos e responsivos que passam credibilidade para o seu negócio." },
    { icone: "🛍️", titulo: "Lojas online", texto: "Vitrines e lojas virtuais com catálogo de produtos e pedidos direto pelo WhatsApp." },
    { icone: "📊", titulo: "Sistemas administrativos", texto: "Painéis com login, cadastro de usuários, relatórios e gestão de dados." },
    { icone: "🔌", titulo: "Integrações e APIs", texto: "APIs REST em Node.js e Python, integração com WhatsApp e serviços externos." },
    { icone: "🎬", titulo: "Vídeos e Reels", texto: "Captação e edição de vídeos para redes sociais, Reels e TikTok que prendem a atenção nos primeiros segundos." },
  ],

  skills: [
    { grupo: "Front-end", itens: ["HTML5", "CSS3", "JavaScript", "TypeScript", "React.js", "Vue.js", "Bootstrap"] },
    { grupo: "Back-end", itens: ["Node.js", "Express", "EJS", "Python", "Java"] },
    { grupo: "Audiovisual", itens: ["Edição de vídeo", "Reels & TikTok", "Captação", "Roteiro", "CapCut", "Premiere Pro"] },
    { grupo: "Dados & Ferramentas", itens: ["SQL", "MySQL", "PostgreSQL", "Git", "GitHub", "Docker", "Linux", "VS Code"] },
  ],

  projetos: [
    { nome: "Dashboard Admin", repo: "Dashboard-Admin", tipo: "web", destaque: true, techs: ["JavaScript", "HTML", "CSS"], texto: "Painel administrativo com visualização de dados, cards de indicadores e navegação lateral." },
    { nome: "DevManager", repo: "DevManager", tipo: "web", destaque: true, techs: ["JavaScript", "Node.js"], texto: "Aplicação para organizar desenvolvedores, tarefas e projetos em um só lugar." },
    { nome: "Gerenciador de Usuários", repo: "gerenciadordeusuarios", tipo: "backend", destaque: true, techs: ["Python"], texto: "Sistema de cadastro, edição e controle de usuários com regras de negócio em Python." },
    { nome: "Finanças Coletivas para Repúblicas", repo: "Finan-as-Coletivas-para-Rep-blicas", tipo: "web", techs: ["Node.js", "Express", "EJS"], texto: "Controle de despesas compartilhadas para quem divide casa: quem pagou, quanto e quem deve." },
    { nome: "Maceió Inteligente", repo: "Projeto-prot-tipo-Macei-inteligente-", tipo: "web", techs: ["TypeScript"], texto: "Protótipo colaborativo de soluções digitais para uma Maceió mais conectada." },
    { nome: "TradeFlow", repo: "TradeFlow", tipo: "web", techs: ["JavaScript"], texto: "Projeto em equipe com foco em fluxo de negociações e organização comercial." },
    { nome: "Loja iPhone", repo: "lojaiphone", tipo: "web", techs: ["JavaScript", "HTML", "CSS"], texto: "Loja online de produtos Apple com vitrine responsiva." },
    { nome: "Spotify UI", repo: "spotify-ui", tipo: "web", techs: ["HTML", "CSS"], texto: "Recriação de interface de streaming de música para praticar layout e CSS." },
    { nome: "Projeto Mee", repo: "projeto-Mee", tipo: "backend", techs: ["Java"], texto: "Projeto acadêmico em Java aplicando orientação a objetos." },
  ],

  jornada: [
    { titulo: "Desenvolvedora Freelancer", texto: "Criação de sites institucionais, lojas online e sistemas administrativos para clientes reais, com integração ao WhatsApp e design responsivo." },
    { titulo: "Video Maker", texto: "Produção de vídeos para redes sociais: roteiro, gravação e edição pensados para engajar e vender." },
    { titulo: "Projetos em equipe", texto: "Participação em projetos colaborativos como Maceió Inteligente e TradeFlow, usando Git, GitHub e boas práticas de versionamento." },
    { titulo: "Eventos e comunidade tech", texto: "Presença em eventos de tecnologia, como o ROGA DX, trocando experiências e acompanhando o mercado." },
    { titulo: "Estudo contínuo", texto: "Mais de 50 repositórios praticando Python, Java, JavaScript, back-end com Node.js e bancos de dados SQL." },
  ],
}

app.get("/", (req, res) => {
  res.render("index", { site, ano: new Date().getFullYear() })
})

app.listen(3000, () => {
  console.log("Servidor rodando em http://localhost:3000")
})
