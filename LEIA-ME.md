# Caderno de Treino (v0.1, só anotações)

App web instalável (PWA) para anotar a musculação no celular. Funciona offline, e os dados
ficam **só no celular** (IndexedDB do Chrome).

## Arquivos
| Arquivo | Função |
|---|---|
| `index.html` | página do app |
| `app.js` | toda a lógica (telas, banco local, exportação) |
| `styles.css` | visual |
| `sw.js` | service worker (funcionar offline) |
| `manifest.webmanifest` + `icons/` | instalação na tela inicial |

## Como colocar no Android
O app precisa ser servido por **HTTPS** para instalar e funcionar offline. Só o código vai
para a internet; os seus dados nunca saem do celular.

**Opção A — GitHub Pages (grátis, fácil de atualizar)**
1. Crie um repositório no GitHub e envie estes arquivos (sem a pasta `.claude`).
2. Settings → Pages → Branch `main` / pasta raiz → Save.
3. Abra `https://SEU-USUARIO.github.io/NOME-DO-REPO/` no Chrome do celular.

**Opção B — Netlify Drop (sem git)**
1. Acesse app.netlify.com/drop e arraste a pasta com os arquivos.
2. Abra o link gerado no Chrome do celular.

**Instalar:** no Chrome, menu ⋮ → *Adicionar à tela inicial* / *Instalar app*.
Depois de instalado, abra uma vez com internet; a partir daí funciona offline.

## Atualizar o app
Altere os arquivos, aumente a versão em `sw.js` (`caderno-treino-v1` → `v2`) e publique de novo.
O celular pega a versão nova na segunda vez que abrir o app. Os dados não são afetados.

## Backup
Aba **Dados** → *Backup completo (JSON)*. Faça com frequência: limpar os dados do Chrome ou
desinstalar o app apaga o histórico. Para restaurar, use *Restaurar backup* na mesma aba.

## CSV para estudos
Uma linha por bloco (uma série convencional = 1 linha; um cluster de 4 mini-blocos = 4 linhas).
Separador `;`, vírgula decimal. Colunas principais: `data, ficha, movimento, variacao, estilo,
serie, bloco, carga_kg, peso_corporal_kg, carga_total_kg, reps, rir, musculos`.

```python
import pandas as pd
df = pd.read_csv("treino_2026-11-29.csv", sep=";", decimal=",")
```

`musculos` traz os pesos de recrutamento do exercício (`peitoral:1|triceps:0.5`), base da
contagem de volume fracionada que entra na próxima versão.
