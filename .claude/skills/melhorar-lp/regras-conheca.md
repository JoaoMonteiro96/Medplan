# Regras da /conheca (a página de vendas do Sallos)

Resumo para os comandos `/lp-*` e `/melhorar-lp`. Se algo aqui for diferente do `CLAUDE.md`, vale o `CLAUDE.md`. Atualize este arquivo quando o João aprovar ou recusar algo novo.

## Para quem e para quê

- **Quem chega:** médico que dá plantão, quase sempre no celular, vindo de um link no WhatsApp ou no Instagram. Tem poucos segundos.
- **Uma oferta, um público, uma ação:** criar a conta. O Sallos está em fase de testes, gratuito. **Sem preço na página.**
- **A alma da página (palavras do João):** o médico recebe em dias diferentes e o boleto tem dia certo; "o que me ajudou, quero que ajude a todos". Feito por médicos, para médicos.
- **Foco (o que o relatório de uso mostra):** Agenda, Recebimentos e Hoje. O resto merece só ser citado.
- A página não pode ser só telas: precisa da ideia (a dor e o feito por médicos), com as telas como prova. Depois que a solução aparece, a página não volta ao problema.

## Nunca

- Inventar número, cliente, depoimento, selo, logo de parceiro ou "média dos médicos". Valor de exemplo vem escrito como exemplo.
- João Vitor Monteiro (médico, criador) e Fernando Sampaio (médico, sócio) como clientes. Só com fatos e falas que eles contaram; sem detalhes pessoais.
- Recomendar investimento, prometer rendimento, citar nome de papel.
- Dados reais de alguém. Só o médico inventado e os hospitais fictícios (UPA Central, UPA Girassol, Hospital Central, UPA Norte, Hospital São Lucas).
- Emoji, vídeo embutido na página, biblioteca de fora (CDN) ou fonte do Google: código nosso, fontes de `fontes/`.
- Dizer que o site é premiado ou comparar com marca alheia. Nada de marca, nome ou aparência copiada de outro site.

## Visual que ele aprovou

- Telas **sempre inteiras dentro do celular**, moldura preta fina e igual em todos (7 px). Nada de tela recortada em caixa colorida.
- Desde 31/12/2026: papel `#F6F3EA` com grão de fundo, verde-noite `#052419` no texto e num bloco escuro só, verde-limão como único destaque; botões em pílula; Gabarito e Figtree; letras só em 13, 15, 17, 20, 24, 28 e 32 px fora os títulos. (Até 26/12 era branco e cinza-claro `#F1F5F2`.)
- Pouco texto: bater o olho e entender. Uma ideia por parte. Parte nova só entra se outra sair.
- Coisa real agrada: conversas de grupo, telas do app, a simulação "Teste agora, sem cadastro".

## O que ele já recusou (não sugerir de novo)

- Mural curvo de telas, esfera de pontos ("cópia muito explícita" de outro site).
- Cenário e metáfora: jaleco, relógio do plantão, crachás, corredor do hospital, "prontuário do dinheiro", bonecos feitos do símbolo.
- Animação só bonita, que não explica o app.
- Conversa presa na rolagem, cartões que deslizam para o lado, leque que gira sozinho, botão de pausa. **Um jeito só de navegar: rolar para baixo.**
- Textos grandes na história; trilha comprida; três quadros com desenhos.
- Duas propostas no estilo do site da Belvo.
- Página que só mostra telas, uma atrás da outra (30/12/2026: "muito IA", "mais desgastante do que trazendo os clientes"). As telas entram como prova, poucas: hoje são dois celulares na página (o calendário e o teste).
- A direção "Tudo num lugar só" pura, com avisos soltos se arrumando ao rolar ("gostei, mas confuso ainda"): ficou só a cena Sem o Sallos / Com o Sallos, com uma chave e uma troca sozinha, uma vez.
- "Uma noite só" (31/12/2026: "Gostei nao"; perguntado, marcou **o fundo escuro** e **o jeito das letras**: palavras gigantes, letra larga): a página inteira no modelo que ele mandou (site de hospedagem com globo), com o celular do Sallos no lugar do globo: fundo verde-noite do topo ao rodapé, letra Archivo larga, palavra "Em dia" gigante atrás do celular que gira com a mão, ponto aceso que cai no campo "nome do hospital", "63 dias" e "2 toques" gigantes. Não foi ao ar; a página de 31/12 (papel) continua. Os arquivos saíram do projeto, mas estão no histórico do Git (`conheca-noite.html` e `conheca-noite.py`).
- A página no ar com a roda de telas em 3D, a régua de 31 dias, "E o plantão de hoje, quando cai?" e a marca gigante no rodapé (31/12/2026: "Não gostei"; perguntado, marcou "ficou comprido"). Logo depois: **"Não mexa no site. Deixe como está."** Só voltar à /conheca quando ele pedir.
- Primeira tela (26/12/2026): a atual foi achada "muito artificial de IA"; quatro opções paradas foram recusadas ("muito grande" e depois "não gostei"). O pedido é **"um recurso mais interativo, algo mais lúdico e tecnológico"**, que chame a atenção e convide a continuar. Leitura nossa: interação comandada pelo dedo (tocar, arrastar), não coisa que anda sozinha.

## O que ele disse que gosta (31/12/2026)

- "Essa passada de telas para o lado eu gosto": roda de telas em 3D, a do meio na frente e as outras inclinadas atrás, comandada pelo dedo. Vale sobre a recusa antiga de cartões que deslizam para o lado, só para essa roda.
- Os modelos que ele manda (textos com sites prontos) são referência de estrutura e movimento; as letras e o fundo claro da página ficam.

## Como se trabalha

1. Editar `ferramentas/paginas/conheca-molde.html` e as listas de `ferramentas/paginas/conheca.py`; gerar com `python3 ferramentas/paginas/conheca.py ferramentas/paginas/conheca-molde.html conheca/index.html`. Nunca editar `conheca/index.html` à mão.
2. Testar: `node ferramentas/testes/conheca.cjs` (aceita `fotos` e larguras como `390,1440`) e `node ferramentas/testes/rascunho.cjs`.
3. **Imagens primeiro** (celular e computador) para o João. Em mudança de visual, só a frente, sem publicar.
4. Publicar só com "ok", "pode" ou "faça". Depois, conferir no ar.
5. Mudou a página: novo arquivo para o irmão dele (`ferramentas/paginas/rascunho.py`).
6. Falar com o João em português simples, poucas linhas, sem termo técnico.

## Aprovado em 26/12/2026 (4ª rodada, no ar)

- Abertura que responde ao toque (dois hospitais pagaram, um boleto; o caixa muda).
- Fotos com o visual novo do app (30/12/2026): na abertura a Hoje aparece um pouco rolada, com o saldo logo abaixo da barra, para o botão "Caiu na conta" caber na primeira tela do iPhone. Refazer as fotos sempre que o app mudar de cara.
- Teste com Lançar, Cobrar e Investir; os mesmos hospitais e valores na página inteira.
- Cadastro só com nome, e-mail e senha, além do Google.

## Aprovado em 31/12/2026 (no ar)

Pedido: "ainda acho ele muito IA... só tá mostrando as telas... mostrar mais a essência... teor mais premium... texturas, animações, transições". Resposta ao ver: "Gostei muito!".

- Oito partes: abertura em papel, sem celular, com um botão só e "Gratuito na fase de testes. Não pede cartão nem senha de banco."; a dor em três datas enormes (plantão feito, aluguel venceu, dinheiro caiu, 63 dias, exemplo); quem fez (as duas falas); "Com o Sallos, você sabe." com a chave Sem / Com; o teste em quatro etapas (Marcar, Lançar, Cobrar, Investir); "E ele ainda faz isso por você." em lista numerada; "Antes de começar" com "Para quem é. E para quem não é." e cinco perguntas; convite.
- Em "Com o Sallos" ele pediu **a tela do calendário com o número de plantões e o valor de cada hospital**: a tela inteira num celular (dia do próximo plantão marcado, "9 plantões em dezembro, 6 feitos") ao lado da folha com "Quem te deve." por hospital e "Quanto sobra.". No celular, um embaixo do outro.
- Os mesmos hospitais e valores na página inteira: a folha é o estado em que o teste começa (o `conheca.py` confere).
- Nada de três cartões com ícone, nada de brilho, nenhum depoimento ou número inventado.
- Ainda aberto: imagem do link nova (mostrar antes de trocar), fala autorizada de um médico que usa, um número que ele aceite mostrar, foto dos dois.
