# Redesign premium: protótipo (31/12/2026)

**Recusado pelo João em 31/12/2026** (as cores, ficou sem vida, mudou demais). Não usar como base. Ele quer o visual atual melhorado aos poucos.

Pedido do João (texto "Redesign premium da interface do Sallos"). É só a frente, com dados inventados: não é o app e não está no ar.

- `python3 monta.py` gera `saida/index.html` (um arquivo só); `NODE_PATH=$(npm root -g) node teste.cjs` confere toque, larguras de 344 a 1440, movimento reduzido e celular lento.
- `dados.js` (números; tudo na tela é somado daqui), `app.js` (telas e movimento), `estilo.css` (cores nas variáveis do topo), `icones.json` (Lucide 0.468, licença ISC).
- Cores: `#tom=verde` no endereço troca para o verde Sallos; `#topo=claro` deixa o topo branco. Também em Configurações, dentro do protótipo.
- Regras do desenho: um número principal por tela; linhas finas no lugar de cartões; verde só para dinheiro que entrou; champanhe só para "hoje"; amarelo só para atraso; cheio = aconteceu, contorno = previsto.

Telas prontas: Início, Plantões (mês, semana em 24 horas, lista), detalhe e lançamento, Fluxo de caixa, Investimentos, Impostos, Documentos, Quem te deve, Avisos, Cobrar. Faltam: Metas, Importar, Ajuda, Voice, Análise do ativo, modo Simples, tema escuro, entrar e guia de abertura.

Muda coisa já aprovada antes (confirmar com o João): topo do app, barra de baixo (Carteira no lugar de Mais), cor do plantão pela situação e não pelo hospital, patrimônio total (caixa + investido) como número principal.
