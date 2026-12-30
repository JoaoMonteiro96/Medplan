# iPhone: o que já quebrou e como ficou

Nada aqui foi testado num iPhone neste ambiente. "Confirmado" quer dizer que o João testou no aparelho dele.

| Data | O que acontecia | Causa | Como ficou | Situação |
|---|---|---|---|---|
| 12/12/2026 | Barra de baixo cortada no Safari | A parte de baixo da tela fica atrás da barra do navegador | O app mede o que está escondido (`--fundo-vv`) | Teste `barra-iphone.cjs` |
| 13/12/2026 | Tela esticava, barra pulava para o meio, zoom ao tocar num campo | Elástico do iOS lido como barra escondida; campo com letra menor que 16 px | `overscroll-behavior-y: none` na classe `ios`, `maximum-scale=1` só no iPhone | Confirmado pelo João |
| 13/12/2026 | Campo de data do Voice cobria a Categoria | Aparência do sistema no `input[type=date]` | Sem a aparência do sistema na janela do Voice | Falta conferir no aparelho |
| 13/12/2026 | Microfone do Voice sumia e mandava usar o teclado | Voltar a ouvir sem toque é recusado | Escuta contínua num toque só | Não resolveu no app do ícone (ver abaixo) |
| 14/12/2026 | Voice pelo ícone: pede o microfone, mostra "Ouvindo…" e termina em "Não ouvi" | No app da Tela de Início a escuta do navegador liga mas não devolve nenhuma palavra | Pelo ícone, o botão do microfone abre o teclado e a pessoa fala pelo microfone do teclado; 2,5 s depois da última palavra o app entende sozinho. No Safari, escuta que não ouve nada cai no mesmo caminho | Passou na simulação (`iphone.cjs`); falta conferir no aparelho |
| 19/12/2026 | João: "pede para apertar o botão do teclado; fica contraintuitivo" | O caminho do teclado funciona, mas são dois toques e confunde | Pelo ícone (e onde a escuta falha), o botão do app grava o áudio (`MediaRecorder`), para sozinho 2 s depois da última fala e manda para a função `voz` (modo `ouvir`) transformar em texto. Precisa da conta aberta e do segredo `OPENAI_API_KEY` no Supabase; sem isso continua o microfone do teclado | Passou na simulação (`voz-audio.cjs`); falta publicar a função, criar a chave e conferir no aparelho |
| 29/12/2026 | Importar › Print: "Não consegui carregar o leitor de imagem", com Wi-Fi bom, logo ao voltar da galeria | Não confirmada: cópia guardada do leitor estragada no aparelho ou pedido recusado na volta da galeria; o app tentava uma vez só | Tenta de novo, troca a cópia guardada, busca direto do site e abre o leitor antes da galeria | Passou na simulação (`leitor-foto-iphone.cjs`); falta conferir no aparelho **Confirmado no aparelho em 30/12/2026: resolveu.** |

## O que só o aparelho mostra
- Se o teclado abre ao tocar no microfone e se o microfone do teclado aparece (depende de "Ditado" ligado em Ajustes › Geral › Teclado).
- O pedido de permissão do microfone e o indicador laranja.
- O elástico da tela, a área do entalhe e a barra de início.
- Avisos (resumo da manhã) e o app guardado sem internet.


## Aviso "Não deu para abrir o Sallos" por cima do app (26/12/2026)

No Safari do iPhone, com a janela "Complete seu cadastro" aberta, o aviso de erro da abertura ficou preso por cima do app que já estava funcionando. Causa: o aviso não sumia depois que o app abria. Conserto no `index.html` (o aviso só fica quando o app não está na tela). O erro que disparou naquele aparelho não foi identificado. Teste: `node ferramentas/testes/aviso-erro.cjs`.
