const express = require("express")
const app = express()

app.set("view engine", "ejs")
app.use(express.static("public"))

// Conteúdo do portfólio: edite aqui para atualizar o site.
const site = {
  github: "https://github.com/raycapmbmgc",
  linkedin: "https://www.linkedin.com/in/rayca-r-0a5808285/",
  whatsapp: "https://wa.me/5582996304284",
  instagram: "https://instagram.com/rayca_maker",
  instagramUser: "rayca_maker",
  telefone: "(82) 99630-4284",

  // Portfólio de vídeo por nicho. Em "itens", adicione:
  //   { capa: "/img/trabalhos/foto.jpg", titulo: "Cliente", link: "link do post" }            (abre o post)
  //   { capa: "/img/trabalhos/foto.jpg", titulo: "Cliente", video: "/videos/arquivo.mp4" }    (toca no site)
  nichos: [
    { id: "gastronomia", nome: "Gastronomia", meta: "Restaurantes · hamburguerias · delivery",
      desc: "Pratos que dão fome pela tela: textura, fumaça, queijo puxando e o ritmo da cozinha.",
      itens: [
        { capa: "/img/trabalhos/carne-de-sol.jpg", titulo: "Carne de sol com queijo coalho", link: "https://instagram.com/rayca_maker" },
        { capa: "/img/trabalhos/dublin.jpg", titulo: "Dublin", link: "https://instagram.com/rayca_maker" },
        { capa: "/img/trabalhos/lasanha.jpg", titulo: "Lasanha bolonhesa", link: "https://instagram.com/rayca_maker" },
        { capa: "/img/trabalhos/pastel-chines.jpg", titulo: "Pastel Chinês da Maria", link: "https://instagram.com/rayca_maker" },
        { capa: "/img/trabalhos/the-classic.jpg", titulo: "The Classic", link: "https://instagram.com/rayca_maker" },
      ] },
    { id: "aniversario", nome: "Aniversários", meta: "Festas infantis · 15 anos · adultos",
      desc: "Os detalhes da decoração, os abraços e o parabéns, num vídeo curto para guardar e postar no mesmo dia.", itens: [] },
    { id: "institucional", nome: "Institucional", meta: "Empresas · bastidores · equipe",
      desc: "Apresente sua empresa, sua equipe e seu processo com vídeos que passam confiança.", itens: [] },
    { id: "maeefilho", nome: "Mãe e filho", meta: "Ensaios em família",
      desc: "Momentos leves e espontâneos entre mãe e filho, com luz natural e muito carinho.", itens: [] },
    { id: "prewedding", nome: "Pré-wedding", meta: "Casais · save the date",
      desc: "A história do casal antes do grande dia, em vídeos para o save the date e as redes.", itens: [] },
    { id: "eventos", nome: "Eventos", meta: "Corporativos · shows · inaugurações",
      desc: "Cobertura ágil com celular: melhores momentos editados rápido para postar enquanto o evento acontece.", itens: [] },
    // Para resultados (prints), use só capa + titulo, sem link nem video: { capa: "/img/trabalhos/print.jpg", titulo: "+300% de alcance" }
    { id: "trafego", nome: "Tráfego pago", meta: "Meta Ads · Instagram · Facebook",
      desc: "Campanhas com público certo e orçamento controlado: mais mensagens, mais clientes e relatório do retorno.", itens: [] },
    { id: "gestao", nome: "Gestão de Instagram", meta: "Planejamento · calendário · legendas",
      desc: "Perfis que crescem com constância: estratégia de conteúdo, identidade e postagens no dia certo.", itens: [] },
    { id: "dados", nome: "Análise de dados", meta: "Métricas · relatórios · insights",
      desc: "Leitura dos números do Instagram e das campanhas para saber o que funcionou e o que postar a seguir.", itens: [] },
    { id: "sites", nome: "Sites e sistemas", meta: "Sites institucionais · cardápio digital · páginas de venda",
      desc: "Desenvolvimento full stack para a sua marca ter um lugar próprio na internet. Veja também a seção Projetos.", itens: [] },
  ],

  stats: [
    { valor: 50, sufixo: "+", label: "Repositórios no GitHub" },
    { valor: 15, sufixo: "+", label: "Tecnologias" },
    { valor: 13, sufixo: ",2 mil", label: "Seguidores no Instagram" },
  ],

  servicos: [
    { icone: "🌐", titulo: "Sites institucionais", texto: "Sites rápidos, bonitos e responsivos que passam credibilidade para o seu negócio." },
    { icone: "🛍️", titulo: "Lojas online", texto: "Vitrines e lojas virtuais com catálogo de produtos e pedidos direto pelo WhatsApp." },
    { icone: "📊", titulo: "Sistemas administrativos", texto: "Painéis com login, cadastro de usuários, relatórios e gestão de dados." },
    { icone: "🔌", titulo: "Integrações e APIs", texto: "APIs REST em Node.js e Python, integração com WhatsApp e serviços externos." },
    { icone: "🎬", titulo: "Video maker mobile", texto: "Captação com celular, luz e estabilizador, mais edição de Reels e TikTok prontos para postar." },
    { icone: "📱", titulo: "Gestão de Instagram", texto: "Planejamento de conteúdo, calendário, legendas e postagem para o perfil crescer com constância." },
    { icone: "🚀", titulo: "Tráfego pago", texto: "Anúncios no Instagram e Facebook com público certo, orçamento controlado e relatório do retorno." },
    { icone: "📈", titulo: "Análise de dados", texto: "Leitura das métricas do Instagram: o que funcionou, o que não, e o que postar a seguir." },
  ],

  skills: [
    { grupo: "Front-end", itens: ["HTML5", "CSS3", "JavaScript", "TypeScript", "React.js", "Vue.js", "Bootstrap"] },
    { grupo: "Back-end", itens: ["Node.js", "Express", "EJS", "Python", "Java"] },
    { grupo: "Vídeo & Marketing", itens: ["Video maker mobile", "Captação + edição", "Reels & TikTok", "Gestão de Instagram", "Meta Ads", "Análise de dados"] },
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
    { titulo: "Video Maker — @rayca_maker", texto: "Video maker mobile em Maceió, com 13,2 mil seguidores. Vídeos para restaurantes, eventos, momentos especiais e empresas, com gestão de perfil, tráfego pago e análise de métricas." },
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
