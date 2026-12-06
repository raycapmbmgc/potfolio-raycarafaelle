# Portfólio — Rayca Rafaelle

https://potfolio-raycarafaelle.vercel.app/

Site em Node.js + Express + EJS.

```bash
npm install
npm start   # http://localhost:3000
```

## Como atualizar o conteúdo

Todo o texto (projetos, serviços, skills, jornada, links) fica no objeto `site` em `app.js`.

- **Instagram:** preencha `instagram` e `instagramUser` em `app.js`.
- **Portfólio de vídeo:** em `nichos`, adicione itens no nicho certo. A capa vai em `public/img/trabalhos/`:
  `{ capa: "/img/trabalhos/x.jpg", titulo: "Cliente", link: "link do post no Instagram" }` ou, para tocar no site,
  `video: "/videos/x.mp4"` no lugar de `link` (mp4 em `public/videos/`, de preferência até ~10 MB).
  Para prints de resultado (tráfego, Instagram, dados), use só `capa` e `titulo`.
