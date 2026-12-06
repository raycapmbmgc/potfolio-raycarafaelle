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
- **Galeria de fotos:** salve as imagens em `public/img/galeria/` e adicione em `galeria`, ex.:
  `{ src: "/img/galeria/evento.jpg", legenda: "Palestra no evento X" }`.
  A seção só aparece quando houver fotos ou link do Instagram.
