# iPhone: relatório de 14/12/2026

## Pedido
Vídeo do João: pelo ícone do Sallos, o microfone do Voice pede permissão, mostra "Ouvindo…" e termina em "Não ouvi".

## Fato
- No app aberto pelo ícone, a escuta do navegador liga o microfone e não devolve nenhuma palavra (visto no vídeo, duas vezes seguidas).
- Conserto em `telas/voz.jsx` (`iosApp`, `ditar`, `aoDigitar`): pelo ícone, o botão do microfone abre o teclado para o ditado do iPhone e envia sozinho 2,5 s depois da última palavra. No Safari, escuta sem palavra cai no mesmo caminho.
- `node ferramentas/testes/iphone.cjs`: "Tudo certo" (três tamanhos, Safari e Tela de Início, simulados no Chromium).

## Não verificado (não há iPhone neste ambiente)
- Se o teclado abre no toque do microfone e se o ditado escreve no campo como a simulação supõe (de palavra em palavra).
- A escuta do navegador no Safari do iPhone.
Roteiro para o aparelho: `docs/iphone/ROTEIRO-APARELHO.md`.
