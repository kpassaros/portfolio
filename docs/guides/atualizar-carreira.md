# Atualizar a carreira

A página de carreira é preenchida por `src/data/experience.json`; não é necessário editar o HTML.

1. Abra `src/data/experience.json`.
2. Duplique um objeto existente.
3. Atualize `period`, `company`, `role`, `summary` e `highlights`.
4. Mantenha o cargo mais recente no topo. O lado de cada item na linha do tempo é automático.
5. Se o cargo atual mudou, atualize também `src/pages/index.astro` (quadro “Atualmente”), `src/pages/about.astro` (“Meu diferencial”), `jobTitle` e `worksFor` em `src/layouts/BaseLayout.astro` e o currículo em `public/assets/files/`.
6. Faça commit e aguarde o deploy.

## LinkedIn
A leitura automática direta do LinkedIn não é recomendada: exige autenticação, pode quebrar com mudanças da plataforma e pode contrariar restrições de automação. O caminho seguro é atualizar o JSON ou exportar o perfil em PDF e converter os dados durante uma revisão do portfólio.
