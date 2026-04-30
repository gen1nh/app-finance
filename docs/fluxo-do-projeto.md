# Fluxo do Projeto

Este documento explica como o app funciona hoje, por que cada parte existe e qual caminho estamos seguindo no MVP.

## Atualizacao importante: pagamento por fatura

O fluxo atual mudou: compras nao devem mais ser marcadas como pagas uma por uma.

Agora a compra serve para montar a fatura mensal do cartao. O usuario pode editar ou excluir uma compra, mas o pagamento acontece na fatura do mes, por cartao.

Isso deixa o UX mais parecido com o mundo real:

- a compra entra no cartao;
- o app calcula em quais meses as parcelas aparecem;
- a dashboard soma a fatura atual por cartao;
- o usuario registra quanto pagou da fatura;
- se pagou parcial, informa o percentual de juros cobrado pelo banco;
- o app mostra saldo da fatura, limite usado e alertas.

Para isso existem dois conceitos:

- `dividas`: ainda representa as compras parceladas cadastradas manualmente;
- `faturas`: representa o pagamento mensal de um cartao em um mes.

As compras agora tambem possuem `categoria`, usada como tag visivel no app.

## Atualizacao: primeira fatura automatica

O cadastro de compra agora usa `data_compra` como entrada principal.

O app calcula `data_vencimento`, que representa a primeira fatura em que a compra vai cair, usando:

- data da compra;
- dia de fechamento do cartao;
- dia de vencimento do cartao.

Regra geral:

- se a compra aconteceu ate o fechamento, ela cai na fatura atual;
- se a compra aconteceu depois do fechamento, ela cai na proxima fatura;
- se o cartao nao tiver dia de fechamento cadastrado, o app estima usando alguns dias antes do vencimento e avisa na interface.

Isso reduz erro manual e deixa a experiencia mais proxima de como cartao de credito funciona na pratica.

## Ideia do app

O objetivo é criar um app pessoal de finanças para acompanhar cartões, instituições e compras parceladas.

A ideia original tinha Open Finance, mas o caminho atual é mais simples e mais seguro para começar:

- cadastrar tudo manualmente;
- guardar os dados no Supabase;
- calcular parcelas e projeções no app;
- evoluir depois para faturas, PDF e automações.

Hoje o app não conecta diretamente com bancos. Isso evita complexidade regulatória, integração com provedores pagos e fluxo de consentimento.

## Fluxo principal do usuário

O fluxo atual é:

1. O usuário abre o app.
2. O app cria ou reutiliza uma sessão anônima no Supabase.
3. O usuário cadastra uma instituição.
4. O usuário cadastra um cartão ligado a essa instituição.
5. O usuário cadastra uma compra parcelada escolhendo um cartão.
6. O usuário escolhe o mês da primeira fatura.
7. Se for uma compra antiga, o usuário informa quantas parcelas já pagou.
8. O app calcula o valor da parcela.
9. O app mostra totais, compras pendentes e projeção dos próximos meses.
10. O usuário marca parcelas como pagas.

Na prática, o app está organizando manualmente aquilo que normalmente fica espalhado entre vários apps de banco.

## Sessão anônima

O app usa autenticação anônima do Supabase.

Isso significa que o usuário não precisa criar conta com email e senha agora, mas o Supabase ainda gera um `user_id`.

Esse `user_id` é importante porque:

- separa os dados de cada usuário;
- permite usar RLS;
- evita que uma pessoa veja dados de outra;
- prepara o projeto para login real no futuro.

O arquivo responsável por isso é:

```text
src/services/supabase/auth.ts
```

A função principal é:

```ts
getOrCreateUserId()
```

Ela tenta pegar o usuário atual. Se não existir sessão, tenta criar uma sessão anônima.

## Supabase

O Supabase é usado como backend do app.

Hoje ele guarda três tabelas principais:

- `instituicoes`
- `cartoes`
- `dividas`

As migrations ficam em:

```text
supabase/migrations/
```

### Migration 001

Arquivo:

```text
supabase/migrations/001_manual_mvp.sql
```

Essa migration recria a base atual do MVP.

Ela apaga tabelas antigas/parciais deste projeto e cria somente o que o app usa hoje.

Use essa migration quando quiser deixar o banco limpo.

### Migration 002

Arquivo:

```text
supabase/migrations/002_add_cartao_id_to_dividas.sql
```

Essa migration foi criada porque, depois da primeira versão, adicionamos vínculo entre compra e cartão.

Ela adiciona:

```text
dividas.cartao_id
```

Use a `002` se você já tinha rodado a `001` antes dessa mudança.

### Migration 003

Arquivo:

```text
supabase/migrations/003_card_visual_identity.sql
```

Essa migration adiciona campos visuais sem apagar dados:

- `instituicoes.dominio`;
- `instituicoes.logo_url`;
- `cartoes.bandeira`;
- `cartoes.ultimos_digitos`.

Use a `003` se o banco ja estava criado antes da etapa de logos/bandeiras.

## Tabelas atuais

### instituicoes

Representa bancos, carteiras, fintechs ou qualquer lugar onde você tem cartão/conta.

Exemplos:

- Nubank
- Itaú
- Mercado Pago
- Inter

Campos principais:

- `id`: identificador da instituição;
- `user_id`: dono do registro;
- `nome`: nome da instituição;
- `tipo`: banco, carteira ou outro;
- `cor_hex`: cor usada na interface;
- `dominio`: dominio identificado automaticamente pelo app quando possivel;
- `logo_url`: URL de logo montada automaticamente pelo app quando houver fonte disponivel;
- `created_at`: data de criação;
- `updated_at`: data da última alteração.

No app, essa tabela é usada na aba `Cartões`.

### cartoes

Representa um cartão cadastrado pelo usuário.

Cada cartão pertence a uma instituição.

Exemplo:

```text
Instituição: Nubank
Cartão: Crédito principal
Vencimento: dia 10
Fechamento: dia 3
```

Campos principais:

- `id`: identificador do cartão;
- `user_id`: dono do registro;
- `instituicao_id`: instituição relacionada;
- `nome`: nome do cartão;
- `bandeira`: bandeira opcional, como Visa, Mastercard, Elo ou outra;
- `ultimos_digitos`: final opcional do cartao, com 4 digitos;
- `limite`: limite opcional;
- `dia_fechamento`: dia em que a fatura fecha;
- `dia_vencimento`: dia em que a fatura vence;
- `ativo`: indica se o cartão aparece para novas compras;
- `created_at`: data de criação;
- `updated_at`: data da última alteração.

No app, essa tabela é usada na aba `Cartões` e na tela `Nova compra`.

### dividas

Apesar do nome `dividas`, hoje essa tabela representa compras parceladas.

O nome foi mantido por simplicidade porque o app começou assim. No futuro, ela pode virar uma tabela mais bem nomeada, como `compras`.

Campos principais:

- `id`: identificador da compra;
- `user_id`: dono do registro;
- `cartao_id`: cartão usado na compra;
- `banco`: texto legado usado como fallback quando uma compra antiga nao tem `cartao_id`;
- `descricao`: nome da compra;
- `valor_total`: valor total da compra;
- `parcelas_pagas`: quantas parcelas já foram pagas;
- `total_parcelas`: total de parcelas da compra;
- `valor_parcela`: valor calculado da parcela;
- `data_vencimento`: data da primeira fatura da compra;
- `created_at`: data de criação;
- `updated_at`: data da última alteração.

Hoje, `banco` recebe um texto derivado do cartão escolhido, como:

```text
Nubank - Crédito principal
```

Isso mantem compatibilidade com compras antigas, mas os relatorios principais agora usam `cartao_id`.

## RLS

RLS significa Row Level Security.

No nosso projeto, todas as tabelas atuais usam RLS.

A regra principal é:

```sql
auth.uid() = user_id
```

Isso quer dizer:

> O usuário só pode ver, criar, editar ou apagar registros cujo `user_id` seja igual ao ID da sessão atual.

Mesmo com usuário anônimo, essa proteção continua funcionando.

## Estrutura de telas

As rotas ficam dentro da pasta:

```text
app/
```

Como usamos Expo Router, cada arquivo dentro de `app` vira uma rota.

### app/(tabs)/index.tsx

Rota inicial.

Mostra o dashboard financeiro.

Ela importa:

```text
src/features/dividas/screens/DashboardScreen.tsx
```

Essa tela mostra:

- resumo do mês;
- próximo mês;
- saldo pendente;
- compras agrupadas por cartão/instituição;
- botões para pagar parcela ou excluir compra.

### app/(tabs)/cartoes.tsx

Rota da aba de cartões.

Ela importa:

```text
src/features/cartoes/screens/CartoesScreen.tsx
```

Essa tela permite:

- cadastrar instituição;
- escolher cor da instituição;
- cadastrar cartão;
- identificar dominio/logo automaticamente a partir do nome;
- escolher bandeira e final do cartao opcionais;
- informar vencimento;
- informar fechamento;
- informar limite opcional;
- ativar ou pausar cartão.

### app/(tabs)/nova-divida.tsx

Rota da tela de nova compra.

Ela importa:

```text
src/features/dividas/screens/NovaDividaScreen.tsx
```

Essa tela permite:

- escolher um cartão ativo;
- informar descrição;
- escolher a data da primeira fatura em um calendário;
- informar valor total;
- informar número de parcelas;
- informar quantas parcelas já foram pagas;
- salvar compra parcelada.

O app calcula o valor da parcela automaticamente.

### app/(tabs)/relatorios.tsx

Rota de relatórios.

Ela importa:

```text
src/features/dividas/screens/RelatoriosScreen.tsx
```

Essa tela mostra:

- projeção dos próximos meses;
- cartao que mais pesa no mes atual;
- totais do mes atual, proximo mes e saldo pendente por cartao;
- separacao entre cartoes ativos e inativos com compras pendentes;
- compras ativas previstas;
- evolução simples baseada nas parcelas restantes.

## Providers

Providers guardam estado compartilhado entre telas.

Eles evitam que cada tela precise buscar dados do zero ou repetir lógica.

### DividasProvider

Arquivo:

```text
src/features/dividas/context/DividasProvider.tsx
```

Responsável por:

- listar compras parceladas;
- calcular resumo;
- calcular compras pendentes;
- agrupar por cartao real usando `cartao_id`;
- criar compra;
- atualizar compra;
- excluir compra;
- pagar próxima parcela.

Ele usa a API:

```text
src/features/dividas/api/dividasApi.ts
```

### CartoesProvider

Arquivo:

```text
src/features/cartoes/context/CartoesProvider.tsx
```

Responsável por:

- listar instituições;
- listar cartões;
- juntar cartão com instituição;
- filtrar cartões ativos;
- criar instituição;
- criar cartão;
- ativar ou pausar cartão.

Ele usa a API:

```text
src/features/cartoes/api/cartoesApi.ts
```

## APIs

As APIs são arquivos que conversam diretamente com o Supabase.

### dividasApi

Arquivo:

```text
src/features/dividas/api/dividasApi.ts
```

Funções principais:

- `listarDividas()`
- `criarDivida()`
- `atualizarDivida()`
- `excluirDivida()`
- `pagarProximaParcela()`

Antes de fazer operações, ela chama `getOrCreateUserId()`.

Isso garante que toda compra tenha `user_id`.

### cartoesApi

Arquivo:

```text
src/features/cartoes/api/cartoesApi.ts
```

Funções principais:

- `listarInstituicoes()`
- `listarCartoes()`
- `criarInstituicao()`
- `criarCartao()`
- `atualizarCartao()`
- `alternarCartaoAtivo()`

Também usa `getOrCreateUserId()`.

## Identidade visual de cartoes

Arquivos:

```text
src/features/cartoes/components/CardIdentity.tsx
src/features/cartoes/utils/visualIdentity.ts
```

Essa parte resolve logos e bandeiras sem pedir dominio ou URL para o usuario.

Fluxo atual:

1. O usuario informa somente o nome da instituicao.
2. Se `EXPO_PUBLIC_LOGO_DEV_TOKEN` existir, o app monta a URL da Logo.dev por nome.
3. Se nao houver token, o app tenta identificar bancos comuns em um catalogo local e usa a Logo API gratuita da Hunter pelo dominio.
4. Se a imagem falhar, o app mostra iniciais da instituicao usando a cor cadastrada.
5. A bandeira do cartao e exibida como badge local, sem depender de arquivo externo.

APIs usadas/preparadas:

- Logo.dev: boa para nome -> logo, com plano gratis e chave publica;
- Hunter Logo API: boa para dominio -> logo, gratuita e sem chave;
- catalogo local: resolve bancos brasileiros comuns quando nao houver chave.

Esse desenho deixa o cadastro simples e ainda permite trocar o provedor depois.

## Calculo de parcelas

Arquivo:

```text
src/features/dividas/domain/installments.ts
```

Esse arquivo concentra regras de cálculo.

Funções principais:

- `calcularValorParcela()`
- `calcularParcelasRestantes()`
- `projetarMeses()`

Hoje a projeção usa `data_vencimento` como primeira fatura da compra.

O usuário escolhe uma data real em um calendário. Para os relatórios mensais, o app agrupa essa data pelo mês.

Exemplo:

```text
Primeira fatura: 10/05/2026
Total de parcelas: 3
Parcelas pagas: 1
```

Nesse caso, a primeira parcela já foi paga, então o app projeta cobranças para junho/2026 e julho/2026.

Para uma compra antiga que ainda está em andamento, o usuário deve:

1. abrir o calendário;
2. usar as setas de mês e ano para encontrar a data da primeira fatura;
3. preencher o total de parcelas original;
4. preencher quantas parcelas já foram pagas.

Exemplo:

```text
Compra feita em janeiro/2026
Total de parcelas: 10
Parcelas já pagas: 3
```

Nesse cenário, o app entende que as parcelas 1, 2 e 3 já passaram e começa a projetar a partir da próxima parcela em aberto.

## Tema e utilitários

### Tema

Arquivo:

```text
src/shared/theme/tokens.ts
```

Guarda cores, fontes, espaçamentos, raios e sombras.

A ideia é evitar cores espalhadas pelo app inteiro.

### Formatadores

Arquivo:

```text
src/shared/utils/formatters.ts
```

Funções para formatar valores.

Exemplo:

```ts
formatCurrency(123.45)
```

Retorna:

```text
R$ 123,45
```

### Parsing de números

Arquivo:

```text
src/shared/utils/number.ts
```

Funções para transformar texto digitado pelo usuário em número.

Exemplos:

- `"1.200,50"` vira `1200.5`;
- `"12"` vira `12`;
- entradas inválidas viram `null`.

## Fluxo técnico de cadastro de compra

Quando o usuário salva uma nova compra:

1. A tela `NovaDividaScreen` valida os campos.
2. Ela pega o cartão selecionado.
3. Ela calcula `valor_parcela`.
4. Ela chama `addDivida()` do `DividasProvider`.
5. O provider chama `criarDivida()` na API.
6. A API chama `getOrCreateUserId()`.
7. A API insere o registro em `dividas`.
8. O provider atualiza a lista.
9. A tela volta para o dashboard.

O registro salvo fica parecido com:

```text
cartao_id: id do cartão escolhido
banco: "Nubank - Crédito principal"
descricao: "Curso"
valor_total: 1200
total_parcelas: 12
valor_parcela: 100
parcelas_pagas: 0
data_vencimento: "2026-05-10"
```

## O que funciona hoje

Hoje o app já consegue:

- criar sessão anônima;
- salvar dados separados por usuário;
- cadastrar instituições;
- cadastrar cartões;
- resolver dominio/logo automaticamente ao criar instituicao;
- salvar bandeira/final de cartao;
- ativar/pausar cartões;
- cadastrar compra parcelada escolhendo cartão;
- calcular automaticamente a primeira fatura (data de vencimento) baseada no fechamento do cartão;
- calcular o valor exato das parcelas;
- listar compras pendentes e faturas no dashboard;
- projetar faturas mensais;
- registrar pagamentos totais ou parciais de faturas mensais;
- mostrar projeção gráfica dos próximos meses.

## Limitações atuais

Ainda não temos:

- login definitivo/vinculação de conta (para backup real em nuvem);
- importação e leitura de faturas em PDF;
- controle de assinaturas e recorrências mensais;
- definição de orçamento mensal global;
- exportação de dados.

Essas coisas entram melhor depois que o fluxo manual estiver estável.

## Próximos passos recomendados

### 1. Renomear tabela dividas para compras

No futuro, o ideal é trocar a nomenclatura interna `dividas` por `compras` ou `transacoes`.

Mas isso deve ser feito com cuidado, porque envolve:

- migration;
- refatoração profunda de tipos, APIs, providers e telas;
- migração de histórico.

### 4. Importação de PDF

Só depois faz sentido pensar em importar PDF.

O fluxo ideal seria:

1. Usuário envia PDF da fatura.
2. O app extrai possíveis compras.
3. O usuário revisa.
4. O app salva somente depois da confirmação.

## Regra de ouro do projeto

Antes de automatizar, o app precisa funcionar bem manualmente.

Se o cadastro manual estiver claro, confiável e útil, fica muito mais fácil evoluir para PDF, inteligência artificial ou integrações externas depois.
