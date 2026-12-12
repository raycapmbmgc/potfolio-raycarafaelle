# CRM Sun Beach Home · Hulda Torres

Fase 1 da especificação "Fluxo completo do funil": formulário da lista prioritária, CRM com score, pipeline, tarefas e alertas de 1 hora, mensagens prontas de WhatsApp, registro de Reels de teste e eventos da Meta (Pixel + Conversions API).

Node.js 22.13+, Express, EJS e o SQLite que já vem no Node (sem banco externo).

```bash
cd crm-sun-beach-home
npm install
SENHA_RAYCA=... SENHA_HULDA=... SESSION_SECRET=... npm start   # http://localhost:3001
npm test                                                       # testa a pontuação
```

## Variáveis de ambiente

| Variável | Para quê |
|---|---|
| `SENHA_RAYCA`, `SENHA_HULDA` | Criam os logins `rayca` (admin) e `hulda` (corretora) na primeira execução. Depois disso podem sair. |
| `SESSION_SECRET` | Texto longo e aleatório que assina o login. Sem ele, todos saem a cada reinício. |
| `DB_PATH` | Onde fica o banco. Padrão: `crm.db` nesta pasta. Precisa ficar num disco persistente. |
| `META_CAPI_TOKEN` | Token da Conversions API (opcional). Nunca no código nem nas Configurações. |
| `META_TEST_EVENT_CODE` | Código de teste do Gerenciador de Eventos, só para validar a CAPI. |
| `NODE_ENV=production` | Cookie de login só por HTTPS. |
| `PORT` | Porta do servidor (padrão 3001). |

Hospedagem: precisa de disco persistente para o banco (por exemplo, um web service no Render com disco montado em `DB_PATH`, ou uma VPS). Não funciona na Vercel, que apaga arquivos a cada deploy. Faça backup do arquivo do banco (snapshot do disco ou cópia diária).

## Primeiro uso

1. Entre como `rayca` → **Configurações**: preencha faixas de investimento (uma por linha, `*` nas compatíveis com a perspectiva), WhatsApp da Hulda, ID do Pixel e a perspectiva de preço. Campo vazio continua vazio: o sistema não inventa valor, e a mensagem de alinhamento de preço só aparece quando os três valores estiverem preenchidos.
2. **Reels de teste**: registre cada Reel com sua palavra-chave.

## Links

- Formulário: `/lista`
- Reel de teste: `/lista?k=SUN` (a palavra vira a origem do lead)
- Anúncio: `/lista?utm_source=meta&utm_campaign={{campaign.name}}&campaign_id={{campaign.id}}&adset_id={{adset.id}}&ad_id={{ad.id}}`
- Indicação ou outra origem: `/lista?o=indicacao`
- Privacidade e pedido de exclusão: `/privacidade`
- CRM: `/crm`

## Eventos da Meta

| Evento | Quando | Onde |
|---|---|---|
| `PageView`, `ViewContent` | Abriu o formulário | Pixel |
| `FormularioIniciado`, `FormularioEtapa` | Passou da etapa 1 / de cada etapa (público de remarketing quente: iniciou e não virou `Lead`) | Pixel |
| `Lead` | Concluiu o formulário | Pixel + CAPI, `event_id` igual para deduplicar |
| `QualifiedLead` | Score 70+ e faixa compatível | Pixel + CAPI |

## Como funciona

- Score (seção 7) em `score.js`. Quente 70+, morno 40–69, frio abaixo de 40. Editar as respostas na ficha recalcula.
- Lead quente → tarefa "primeiro contato" com prazo de 1 hora, alerta no topo do CRM e aviso no navegador (com o CRM aberto).
- Lead frio → vai direto para "Lista de espera / próximos lançamentos".
- "Registrar primeiro contato" na ficha → agenda as tarefas de recuperação de 2h, 24h e 3 dias. "Lead respondeu" encerra a sequência.
- Reunião agendada → tarefas de lembrete na véspera e 1 hora antes.
- Perdido exige motivo. Lead parado mais de 7 dias na mesma etapa gera alerta.
- WhatsApp duplicado nunca cria outro lead: atualiza o existente.
- Exportar CSV na tela de Leads; excluir dados (LGPD) na ficha, só a admin.

## Fora desta fase

Fase 2 e 3 da especificação: investimento e custo por lead no dashboard (precisa da API de anúncios), públicos personalizados e campanhas na Meta, webhook de Lead Ads, eventos `Schedule`/`Purchase` pela CAPI, WhatsApp Cloud API com envio automático, e alertas por celular/e-mail.
