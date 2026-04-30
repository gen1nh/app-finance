# Deploy e Configurações de Infraestrutura

Este documento registra as mudanças de infraestrutura e deploy feitas no projeto
em 30/04/2026, para que qualquer agente ou desenvolvedor entenda o estado atual.

---

## 1. Correção do schema do Supabase — coluna `dominio`

### Problema

O app estava travando com o erro:

```
Could not find the 'dominio' column of 'instituicoes' in the schema cache
```

### Causa

A migration `001_manual_mvp.sql` define a coluna `dominio` na tabela `instituicoes`,
mas essa migration **não havia sido executada** no banco real do Supabase.
O banco estava em um estado parcial de uma versão anterior.

### Solução

Foi criada a migration:

```text
supabase/migrations/004_add_dominio_to_instituicoes.sql
```

Conteúdo:

```sql
alter table public.instituicoes
  add column if not exists dominio text;

create index if not exists instituicoes_user_dominio_idx
  on public.instituicoes(user_id, dominio);
```

Essa migration é **segura** — usa `add column if not exists`, então não quebra se a
coluna já existir.

### Como aplicar

Acesse o **Supabase Dashboard → SQL Editor** e cole o conteúdo acima,
ou execute as migrations na ordem completa (001 → 004) para um banco zerado.

> ⚠️ A migration 001 contém `DROP TABLE ... CASCADE`. Só use ela em banco de
> desenvolvimento ou quando quiser reiniciar os dados.

---

## 2. Geração de APK sem Git — EAS Build com `EAS_NO_VCS=1`

### Contexto

O desenvolvedor trabalha em uma máquina corporativa onde o Git está bloqueado.
O EAS Build normalmente exige Git para empacotar os arquivos do projeto.

### Solução

O EAS CLI aceita a variável de ambiente `EAS_NO_VCS=1` para bypassar a verificação
de controle de versão e usar o diretório atual como raiz do projeto.

### Comando para gerar o APK

```powershell
$env:EAS_NO_VCS = "1"; npx eas-cli build --platform android --profile preview --non-interactive
```

> Use sempre esse comando no lugar do `eas build` padrão enquanto Git estiver
> indisponível na máquina.

### Ajuste feito em `app.json`

O EAS Build em modo `--non-interactive` exige que o campo `android.package`
esteja definido no `app.json`. Foi adicionado:

```json
"android": {
  "package": "com.genisson.financasapp",
  ...
}
```

---

## 3. Configuração de variáveis de ambiente no EAS

### Problema

O app abria e fechava imediatamente no Android após o primeiro build.

### Causa

O arquivo `.env` local **não é incluído nos builds do EAS**. Ele só funciona
durante o desenvolvimento com `npx expo start`.

No código, o arquivo `src/config/env.ts` usa `requirePublicEnv()` que lança
um `throw new Error()` se as variáveis estiverem ausentes:

```ts
function requirePublicEnv(value: string | undefined, key: string) {
  if (!value) {
    throw new Error(`Variavel de ambiente ausente: ${key}`);
  }
  return value;
}
```

Como `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_ANON_KEY` não existiam
no ambiente de build, o app crashava imediatamente ao tentar inicializar o
cliente Supabase, antes de renderizar qualquer tela.

### Solução

As variáveis foram cadastradas no EAS via CLI:

```powershell
# URL do Supabase (visibilidade pública)
$env:EAS_NO_VCS = "1"; npx eas-cli env:create `
  --environment production `
  --name EXPO_PUBLIC_SUPABASE_URL `
  --value "https://vblzjzdjibxkcbvpwwog.supabase.co" `
  --visibility plaintext `
  --non-interactive

# Chave anônima do Supabase (visibilidade sensível)
$env:EAS_NO_VCS = "1"; npx eas-cli env:create `
  --environment production `
  --name EXPO_PUBLIC_SUPABASE_ANON_KEY `
  --value "<valor_da_chave>" `
  --visibility sensitive `
  --non-interactive
```

As variáveis ficam armazenadas no painel do projeto em:
**https://expo.dev/accounts/gen1nh/projects/financas-app/environment-variables**

### Ajuste feito em `eas.json`

O profile `preview` (que gera o APK) e o profile `production` foram configurados
para carregar o ambiente `production` do EAS:

```json
{
  "build": {
    "preview": {
      "environment": "production",
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "environment": "production",
      "android": {
        "buildType": "app-bundle"
      }
    }
  }
}
```

Sem `"environment": "production"`, as variáveis cadastradas no EAS não são
injetadas no build.

---

## 4. Regras para futuros builds

### Sempre usar `EAS_NO_VCS=1`

Enquanto Git estiver bloqueado na máquina:

```powershell
$env:EAS_NO_VCS = "1"; npx eas-cli build --platform android --profile preview --non-interactive
```

### Variáveis de ambiente novas

Se o projeto precisar de novas variáveis `EXPO_PUBLIC_*`:

1. Adicione no `.env` para desenvolvimento local.
2. Cadastre no EAS via CLI:

```powershell
$env:EAS_NO_VCS = "1"; npx eas-cli env:create `
  --environment production `
  --name NOME_DA_VARIAVEL `
  --value "valor" `
  --visibility plaintext `
  --non-interactive
```

3. O próximo build já vai incluir a variável automaticamente.

### Migrations novas

Se adicionar colunas ou tabelas novas:

1. Crie um arquivo em `supabase/migrations/` com o próximo número sequencial.
2. Use `add column if not exists` para operações seguras.
3. Execute o SQL no **Supabase Dashboard → SQL Editor**.

---

## 5. Estado dos builds

| Build | Profile | Resultado | Link |
|---|---|---|---|
| Build 1 | `preview` | ❌ Crash — sem variáveis de ambiente | [ver](https://expo.dev/accounts/gen1nh/projects/financas-app/builds/b6940e96-6bc2-40ec-af0a-c1c4cc883f38) |
| Build 2 | `preview` | ✅ Funcional — variáveis corrigidas | [ver](https://expo.dev/accounts/gen1nh/projects/financas-app/builds/3cb613f6-4801-4e7e-8dc1-d261988b6f5e) |

---

## 6. Arquivos modificados nesta sessão

| Arquivo | Tipo de mudança | Motivo |
|---|---|---|
| `supabase/migrations/004_add_dominio_to_instituicoes.sql` | Criado | Adicionar coluna `dominio` que faltava no banco |
| `app.json` | Modificado | Adicionado `android.package` obrigatório para build não-interativo |
| `eas.json` | Modificado | Criado do zero com profiles `preview` e `production` + `environment` |
| EAS Dashboard (env vars) | Configurado externamente | `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_ANON_KEY` cadastradas |
