<p align="center">
  <img src="docs/media/portfolio-banner.png" width="100%" alt="Kaíque Passaros — Portfólio. Transformo dados em decisões claras. Dados, BI, engenharia e automação." />
</p>

<p align="center">
  <img src="docs/media/portfolio-typing.gif" width="100%" alt="Do contexto à decisão. Do projeto à evidência." />
</p>

<p align="center">
  <a href="https://github.com/kpassaros/portfolio/actions/workflows/validate.yml"><img src="https://github.com/kpassaros/portfolio/actions/workflows/validate.yml/badge.svg" alt="Status remoto do workflow de validação" /></a>
  <a href="https://github.com/kpassaros/portfolio/actions/workflows/deploy.yml"><img src="https://github.com/kpassaros/portfolio/actions/workflows/deploy.yml/badge.svg" alt="Status remoto do workflow de deploy" /></a>
  <img src="https://img.shields.io/badge/Node.js-24.x-2474D2?style=flat&amp;logo=nodedotjs&amp;logoColor=white" alt="Node.js 24.x" />
  <img src="https://img.shields.io/badge/entrega-site_est%C3%A1tico-287A53?style=flat" alt="Entrega em site estático" />
</p>

<p align="center">
  <a href="https://kpassaros.github.io/portfolio/">Explorar portfólio</a> ·
  <a href="https://kpassaros.github.io/portfolio/projects/">Ver projetos</a> ·
  <a href="https://kpassaros.github.io/portfolio/labs/">Conhecer os Labs</a> ·
  <a href="https://www.linkedin.com/in/kaiquepassaros/">LinkedIn</a>
</p>

## Um portfólio que explica o trabalho

Uma tela bonita mostra o resultado. Um case bem construído mostra **o problema, as escolhas e os limites da solução**.

Criei este portfólio para conectar essas duas leituras. Ele reúne minha trajetória em Dados, BI e Transformação Digital com projetos que permitem explorar o processo técnico — da fonte de dados à experiência de uso.

O site é estático; o conteúdo tem contrato e a publicação passa por um pipeline de validação. Cada aplicação demonstrada mantém seu próprio ciclo de desenvolvimento. O portfólio é a ponte, não uma cópia de todos os repositórios.

> **Este repositório é o código do portfólio.** Os cases documentam aplicações e estudos diferentes. Dados sintéticos, protótipos e resultados de execução são identificados em seu contexto; não são métricas de impacto do site.

<p align="center">
  <img src="docs/media/portfolio-diferenciais.png" width="100%" alt="Cases com contexto; demonstrações independentes; evolução rastreável por conteúdo, checks e histórico no GitHub." />
</p>

## Por que construí assim

Eu precisava de um lugar em que adicionar um projeto não significasse copiar uma página inteira — nem manter versões diferentes da mesma navegação, tema e experiência.

A arquitetura atual usa **Astro em modo estático**, Content Collections e layouts compartilhados. O case vive em Markdown com frontmatter validado; as imagens ficam em `public/`; as rotas são geradas no build. O visitante recebe HTML, CSS e JavaScript, sem precisar de um servidor Astro.

A versão anterior do site foi removida. O que só existia nela, como estudos, bases e originais da marca, está em [`archive/`](archive/README.md), fora do build.

## O que você encontra no site

- **Sobre e carreira:** contexto profissional, trajetória e forma de pensar.
- **Competências:** tecnologias relacionadas às aplicações em que fazem sentido.
- **Projetos:** catálogo pesquisável, filtros, narrativa técnica e acessos às demonstrações.
- **Labs:** espaço separado para hipóteses e protótipos, com limitações explícitas.
- **Experiência compartilhada:** temas claro/escuro, menu responsivo e background neural.
- **Contato:** links profissionais e formulário com integração Formspree.

A existência do código do formulário não comprova entrega de mensagens. O fluxo precisa de homologação com o serviço configurado; este repositório não armazena segredos de administração desse serviço.

## Cases e demonstrações

| Case | O que apresenta | Onde explorar |
| --- | --- | --- |
| **CashFlow Intelligence** | Consolidação financeira, tratamento, conciliação e dashboard DataStudio com demonstração sintética | [Case](https://kpassaros.github.io/portfolio/projects/cashflow-intelligence/) |
| **FutureViz Components** | Biblioteca de componentes e contratos para experiências de BI e web | [Case](https://kpassaros.github.io/portfolio/projects/futureviz-components/) · [Aplicação](https://kpassaros.github.io/futureviz-bi-components/index.html) |
| **Prisma Central** | Engenharia de dados, qualidade cadastral e conciliação explicável entre ERP Core, CRM e Omnichannel sintéticos | [Demo](https://kpassaros.github.io/prisma-central/) · [Código](https://github.com/kpassaros/prisma-central) |
| **Atrasos Aéreos** | Pipeline em SQL e PySpark executado no Databricks, com 336 mil voos reais de base pública | [Case](https://kpassaros.github.io/portfolio/projects/atrasos-aereos/) · [Código](kits/atrasos-aereos/) |
| **Trama** | Portal de estudo e consulta com trilhas, exemplos explicados e referências oficiais | [Case](https://kpassaros.github.io/portfolio/projects/trama/) · [Aplicação](https://kpassaros.github.io/trama/) |
| **Bancada Criativa** | App privado de aulas, valores, fechamentos e loja para uma rotina artística, em capturas com dados fictícios | [Case](https://kpassaros.github.io/portfolio/projects/bancada-criativa/) |
| **Baldrame** | App privado de acompanhamento de projetos de dados, em capturas com dados fictícios | [Case](https://kpassaros.github.io/portfolio/projects/baldrame/) |
| **Estruturação do HubSpot CRM** | Requisitos, funis de marketing e vendas e validação de propriedades com Python na Flukka Pharma, em imagens ilustrativas | [Case](https://kpassaros.github.io/portfolio/projects/hubspot-crm/) |
| **Central de Chamados & SLA** | Volume, prazo e recorrência de solicitações, com painel interativo | [Case](https://kpassaros.github.io/portfolio/projects/central-chamados-sla/) · [Base](kits/central-chamados-sla/) |
| **Operations Command Center** | Capacidade de Tecnologia entre Run, Improve e Change | [Case](https://kpassaros.github.io/portfolio/projects/operations-command-center/) · [Kit Power BI](kits/operations-command-center/) |
| **Production Performance Intelligence** | Volume, rendimento, perdas e lead time por linha e produto | [Case](https://kpassaros.github.io/portfolio/projects/production-performance/) · [Kit Power BI](kits/production-performance/) |
| **Crédito e Risco** | Nota de risco por cliente, safras, previsão de recebimento e simulador de política de crédito | [Case](https://kpassaros.github.io/portfolio/projects/credito-e-risco/) · [Kit](kits/credito-e-risco/) |

Os **Labs** reúnem protótipos com limites explícitos: AI Enablement Hub, FutureViz Lab, HubSpot (dois), Medicator, OmniChat e Quick Access Hub. [Ver Labs](https://kpassaros.github.io/portfolio/labs/).

### Prisma Central — uma amostra do processo

O pipeline gera fontes fictícias, oferece uma API local somente leitura, extrai snapshots paginados e valida sua integridade antes da conciliação. O site público consulta os resultados já preparados: não executa uma API operacional ao vivo.

**Aurora — captura da demonstração sintética executada localmente:**

![Prisma Central em Aurora, com fontes fictícias e cenários sintéticos](public/projects/prisma-central/aurora.webp)

**Nocturne — a mesma demonstração, sem mudar regras ou dados:**

![Prisma Central em Nocturne, com referências e evidências de conciliação](public/projects/prisma-central/nocturne.webp)

As imagens mostram a aplicação Prisma, não o layout do portfólio nem uma verificação do deploy remoto. Valores exibidos são exemplos sintéticos. Contato coincidente é candidato de correspondência, não identidade confirmada.

## Por dentro do portfólio

```text
Markdown + frontmatter             Assets e scripts públicos
src/content/projects/             public/projects/
src/content/labs/                 public/assets/ e public/scripts/
          │                                  │
          └───────────────┬──────────────────┘
                          ↓
             Content Collections + schema
                  src/content.config.ts
                          ↓
                Layouts e componentes
                     src/layouts/
                          ↓
                   Build estático
                         dist/
                          ↓
               GitHub Actions → Pages
```

### Fonte vigente

```text
portfolio/
├── .github/workflows/           # Validação em PR e deploy na main
├── public/                      # Tudo aqui é copiado para o site público
├── src/
│   ├── components/              # Navegação, rodapé e cards
│   ├── content/
│   │   ├── projects/            # Cases vigentes em Markdown
│   │   └── labs/                # Conteúdo experimental
│   ├── data/                   # Carreira e competências
│   ├── layouts/                # Estrutura compartilhada dos cases
│   ├── pages/                  # Rotas Astro
│   └── styles/                 # Identidade visual compartilhada
├── scripts/audit.mjs            # Auditoria mínima de conteúdo
├── kits/                        # Bases, pipelines e medidas para reproduzir os cases
├── archive/                     # Material histórico, fora do build
├── .claude/agents/              # Agentes de apoio: ux, designer, fullstack e coordenador
├── docs/                        # Decisões, revisão e assets do README
├── astro.config.mjs
├── package.json
└── package-lock.json
```

## Tecnologias usadas no site

<p align="center">
  <img src="docs/media/portfolio-stack.svg" width="100%" alt="Astro, TypeScript, JavaScript, CSS, Node.js, GitHub Actions e GitHub Pages" />
</p>

| Camada | Uso neste repositório |
| --- | --- |
| **Astro** | Geração estática, rotas, layouts e Content Collections |
| **TypeScript + schema** | Contrato de conteúdo e verificação da aplicação |
| **Markdown, HTML e CSS** | Narrativa dos cases, estrutura e identidade visual |
| **JavaScript** | Temas, navegação, busca, filtros e interações no navegador |
| **Node.js 24 + npm** | Ambiente de desenvolvimento, auditoria e build |
| **GitHub Actions + Pages** | Validação de contribuições e publicação do artefato estático |

As tecnologias dos cases são independentes da stack do portfólio. Python e SQLite, por exemplo, pertencem ao Prisma Central; não são um backend deste site Astro.

## Executar localmente

**Pré-requisito:** Node.js 24.x e npm. As versões diretas e transitivas estão registradas no `package.json` e no `package-lock.json`.

```bash
git clone https://github.com/kpassaros/portfolio.git
cd portfolio
npm ci
npm run audit
npm run check
npm run build
npm run dev
```

Abra o endereço informado pelo Astro no terminal. Para inspecionar o build estático:

```bash
npm run preview
```

| Comando | Responsabilidade |
| --- | --- |
| `npm ci` | Instala as dependências do lockfile; exige acesso ao registro ou cache completo |
| `npm run audit` | Confere conteúdo e assets mínimos e bloqueia alguns textos provisórios |
| `npm run check` | Executa `astro check` |
| `npm run build` | Executa check e build estático, gerando `dist/` |
| `npm run dev` | Inicia o ambiente de desenvolvimento |
| `npm run preview` | Serve o artefato gerado para revisão local |

A auditoria mínima **não é** uma certificação de segurança, acessibilidade ou ausência de regressões. Testar links, navegação, formulários e recursos externos continua necessário.

## Adicionar um novo case

1. Criar `src/content/projects/seu-slug.md`, seguindo o schema vigente.
2. Colocar os assets em `public/projects/seu-slug/`.
3. Definir `publishedAt`, `publish` e `featured` conscientemente.
4. Descrever problema, papel, solução, entregas, limites e aprendizados.
5. Executar audit, check e build; revisar desktop, notebook e celular.
6. Publicar pelo fluxo de branch e PR, com rollback preservado.

Não copiar páginas HTML completas nem editar `dist/` manualmente.

[Guia atualizado de inclusão de projetos →](docs/guides/adicionar-projetos-e-labs.md)

## Publicar com controle

```text
Versão estável / tag de rollback
             ↓
        Branch de trabalho
             ↓
        Pull Request
             ↓
     Audit + check + build
             ↓
    Revisão visual e aprovação
             ↓
       Merge na main
             ↓
     Artifact → GitHub Pages
             ↓
    Homologação e registro
```

- `validate.yml` valida PRs para `main` e pushes em `release/**`.
- `deploy.yml` constrói e publica pushes na `main`; também permite acionamento manual.
- Os workflows usam `npm ci` e Node 24.
- O prefixo do Pages é passado no build; links e assets precisam funcionar em `/portfolio/`.
- Mantenha a branch até a homologação final e reverta o PR se houver regressão.

## Agentes de apoio

Quatro agentes do Claude Code ficam em `.claude/agents/`: **ux** avalia jornada e acessibilidade, **designer** cuida da identidade visual, **fullstack** implementa e verifica, e **coordenador** prioriza e dá o aceite. Dentro do repositório, peça pelo nome, por exemplo: “use o agente ux para revisar a página de contato”.

## Documentação e limites

- [Guia de inclusão de projetos](docs/guides/adicionar-projetos-e-labs.md) — fonte atual para adicionar cases Astro.
- [Auditoria do repositório e plano de limpeza](docs/audits/2026-10-06-prisma-readme-audit.md) — registro histórico, anterior à limpeza de dezembro de 2026.
- [Checklist de homologação](docs/guides/homologacao.md) — roteiro a executar, não um atestado de aprovação.
- [Política de dados](docs/guides/politica-de-dados.md) — princípios vigentes.
- [Histórico de evolução](docs/EVOLUCAO-DO-PORTFOLIO.md) — decisões e entregas históricas, não inventário de funcionalidades atuais.

**Segurança:** tudo em `public/` pode ser servido ao visitante. Não colocar ali segredos, bases reais, endpoints internos ou arquivos operacionais. `.gitignore` não remove dados que já tenham sido versionados.

**Serviços externos:** dashboards, formulário, badges e estatísticas têm disponibilidade e regras próprias. Um link configurado não comprova acesso atual. Os dados de demonstração de cada projeto devem ser identificados no respectivo case.

## Atividade deste repositório

<p align="center">
  <a href="https://github.com/kpassaros/portfolio/stargazers"><img src="https://img.shields.io/github/stars/kpassaros/portfolio?style=flat&amp;color=2474D2&amp;label=stars" alt="Estrelas do repositório portfolio" /></a>
  <a href="https://github.com/kpassaros/portfolio/forks"><img src="https://img.shields.io/github/forks/kpassaros/portfolio?style=flat&amp;color=666B67&amp;label=forks" alt="Forks do repositório portfolio" /></a>
  <img src="https://img.shields.io/github/repo-size/kpassaros/portfolio?style=flat&amp;color=666B67&amp;label=tamanho" alt="Tamanho do repositório portfolio" />
  <a href="https://github.com/kpassaros/portfolio/commits/main/"><img src="https://img.shields.io/github/last-commit/kpassaros/portfolio?style=flat&amp;color=287A53&amp;label=%C3%BAltimo%20commit" alt="Último commit do repositório portfolio" /></a>
</p>

São métricas dinâmicas do **repositório `portfolio`**, não resultados de negócio. [Consulte código, linguagens e histórico diretamente no GitHub](https://github.com/kpassaros/portfolio).

## Autor e atividade do perfil

**Kaíque Passaros** — Desenvolvedor e Consultor de Dados.

[Portfólio](https://kpassaros.github.io/portfolio/) · [GitHub](https://github.com/kpassaros) · [LinkedIn](https://www.linkedin.com/in/kaiquepassaros/)

Os cards abaixo representam o **perfil `kpassaros`**. Top languages considera os repositórios incluídos pelo serviço; streak e activity graph mostram contribuições do perfil. Nenhum deles mede exclusivamente este projeto ou comprova qualidade, testes ou impacto.

<p align="center">
  <a href="https://github.com/kpassaros"><img src="https://github-readme-stats.vercel.app/api?username=kpassaros&amp;show_icons=true&amp;hide_border=true&amp;bg_color=151817&amp;title_color=69A9EE&amp;text_color=D3DBD6&amp;icon_color=69A9EE&amp;locale=pt-br" width="49%" alt="Estatísticas gerais do perfil kpassaros" /></a>
  <a href="https://github.com/kpassaros?tab=repositories"><img src="https://github-readme-stats.vercel.app/api/top-langs/?username=kpassaros&amp;layout=compact&amp;hide_border=true&amp;bg_color=151817&amp;title_color=69A9EE&amp;text_color=D3DBD6&amp;locale=pt-br" width="49%" alt="Top languages do perfil, não somente deste portfólio" /></a>
</p>

<p align="center">
  <a href="https://github.com/kpassaros"><img src="https://streak-stats.demolab.com/?user=kpassaros&amp;hide_border=true&amp;background=151817&amp;ring=69A9EE&amp;fire=69A9EE&amp;currStreakLabel=69A9EE&amp;sideNums=D3DBD6&amp;currStreakNum=D3DBD6&amp;sideLabels=D3DBD6&amp;dates=AAB7AF" width="70%" alt="Streak de contribuições do perfil kpassaros" /></a>
</p>

<p align="center">
  <a href="https://github.com/kpassaros"><img src="https://github-readme-activity-graph.vercel.app/graph?username=kpassaros&amp;bg_color=151817&amp;color=D3DBD6&amp;line=69A9EE&amp;point=72BC8F&amp;area=true&amp;hide_border=true" width="100%" alt="Activity graph do perfil kpassaros" /></a>
</p>

Badges e cards dependem de GitHub, Shields.io, GitHub Readme Stats, Streak Stats e Activity Graph. Seu carregamento não foi verificado no ambiente offline e pode sofrer limites ou indisponibilidade. Se um card falhar, use os links para o perfil e o repositório; os números não são simulados por imagens locais.

## Reutilização

Nenhuma licença foi adicionada por esta entrega. Disponibilidade pública não equivale a uma licença permissiva. Dependências e serviços mantêm suas próprias licenças e termos; para discutir reutilização do material autoral, entre em contato com o autor.
