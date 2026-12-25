# Roteiro do vídeo curto (cerca de 2 min; 15/12/2026: guia novo e Sallos Voice; 20/12/2026: calendário com sigla, Quem me deve e Impostos novo; 23/12/2026: tela Lançar). Cada cena: tipo, duração (s) e o que aparece.
# est: [(segundo, ('vp', foto)) ou (segundo, ('full', foto, 0), [(seg, y_css), ...])]  -> troca de tela e rolagem
# toques: [(segundo, 'ponto do pontos.json' ou (x_css, y_css))]
import json, os
T = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pontos.json')))
Y_MENOS = max(0, T['m-menos-y'] - 120)

CENAS = [
 dict(nome='abertura', tipo='abertura', dur=3.6),
 dict(nome='gancho', tipo='gancho', dur=9.0, frases=[('03', 'Plantão noturno na UPA Norte.'), ('10', 'O hospital não pagou.'), ('15', 'Quanto disso é imposto?'), ('30', 'Sobrou quanto?'), 'O Sallos lembra de tudo isso por você.']),
 dict(nome='guia', tipo='cel', dur=7.0, lado='esq', texto=('Primeiro acesso', 'Aprende em um minuto', 'Uma passagem de plantão: cada tela mostra onde fica cada coisa.'),
      est=[(0, ('vp', 'm-guia-1')), (2.4, ('vp', 'm-guia-2')), (4.8, ('vp', 'm-guia-5'))], toques=[(2.1, 'm-guia-seguir'), (4.5, 'm-guia-seguir')]),
 dict(nome='hoje', tipo='cel', dur=8.0, texto=('Hoje', 'O seu mês numa tela', 'Saldo, próximo plantão e o que caiu. Um toque em Sim e pronto.'),
      est=[(0, ('full', 'm-hoje', 0), [(0, 0), (4.0, 0), (6.4, 330)])], toques=[(2.6, (325, 317))]),
 dict(nome='lancar', tipo='cel', dur=10.0, lado='esq', texto=('Plantões', 'Bateu o olho, lançou', 'Toque nos dias, todos de uma vez. O valor já vem igual ao do último plantão.'),
      est=[(0, ('vp', 'm-cal')), (1.8, ('vp', 'm-add')), (3.4, ('vp', 'm-lz-0')), (5.2, ('vp', 'm-lz-1')), (6.2, ('vp', 'm-lz-2')), (7.8, ('vp', 'm-cal-lancado'))],
      toques=[(1.5, 'mnovo'), (3.1, 'm-add-plantao'), (4.9, 'm-lz-d1'), (5.9, 'm-lz-d2'), (7.5, 'm-lz-ir')]),
 dict(nome='voz', tipo='cel', dur=8.5, texto=('Sallos Voice', 'Saiu do plantão? É só falar.', 'Uma frase vira a escala inteira na agenda. Você confere antes de salvar.'),
      est=[(0, ('vp', 'm-voz-txt')), (3.0, ('vp', 'm-voz'))], toques=[(2.7, 'm-voz-entender')]),
 dict(nome='dias', tipo='fluxo', dur=10.0, titulo='Cada fonte paga num dia. Cada conta vence em outro.',
      linhas=[('05', 'Hospital Central', 'R$ 8.200', 'Aluguel', 'R$ 4.500', False), ('10', 'UPA Norte', 'R$ 4.080', 'Escola', 'R$ 2.900', True),
              ('15', 'Salário do cargo fixo', 'R$ 9.500', '', '', False), ('17', '', '', 'Fatura do cartão', 'R$ 6.480', False),
              ('20', '', '', 'Imposto da empresa', 'R$ 2.300', False), ('25', 'Hospital São Lucas', 'R$ 5.440', 'Condomínio', 'R$ 1.200', False)],
      t_atraso=3.4, t_resumo=4.6, t_cobrar=7.2, resumo=[('Tenho hoje, dia 12', 'R$ 800'), ('Ainda vou pagar', 'R$ 9.980'), ('Próximos 7 dias', 'R$ 6.480')],
      cobrar='A UPA atrasou: a cobrança da nota já está pronta no WhatsApp.'),
 dict(nome='contas', tipo='cel', dur=6.5, lado='esq', texto=('Contas', 'Quanto tenho, quanto vou pagar', 'O que já caiu, o que falta pagar e o que vence em cada dia da semana. Paguei com um toque.'),
      est=[(0, ('full', 'm-contas', 0), [(0, 0), (3.6, 0), (5.6, 300)])]),
 dict(nome='cobrar', tipo='cel', dur=8.0, texto=('Quem me deve', 'O hospital atrasou?', 'Quem deve e há quantos dias. Um toque em Cobrar e a mensagem sai pronta no WhatsApp.'),
      est=[(0, ('full', 'm-deve', 0), [(0, 0)]), (2.4, ('vp', 'm-cob'))], toques=[(2.1, 'm-cobrar'), (5.8, 'm-cob-enviar')]),
 dict(nome='impostos', tipo='desk', dur=7.0, texto=('Impostos', 'O imposto deixa de ser surpresa', 'Quanto separar de cada recebimento, o lembrete no dia de pagar e o IR do ano.'),
      est=[(0, ('vp', 'd-contab'))], cel=[(0, ('full', 'm-impostos', 0), [(0, 0)])]),
 dict(nome='investimentos', tipo='desk', dur=7.0, texto=('Investimentos', 'Ganha, paga e investe num app só', 'Cotação a cada 5 minutos no pregão. Também no computador, pelo site.'),
      est=[(0, ('vp', 'd-inv')), (4.0, ('vp', 'd-ativos'))]),
 dict(nome='dividendos', tipo='cel', dur=6.5, lado='esq', texto=('Dividendos', 'Os dividendos entram sozinhos', 'Cada pagamento cai nos recebimentos do mês, sem digitar nada.'),
      est=[(0, ('full', 'm-div', 0), [(0, 700), (3.0, 700), (5.4, 1250)])]),
 dict(nome='analise', tipo='cel', dur=6.5, texto=('Análise', 'Cada ação e FII por dentro', 'Preço, máxima e mínima do ano, proventos e indicadores. Só números, sem recomendação.'),
      est=[(0, ('vp', 'm-analise'))], zoom=[(0, 1.0, 0, 0), (2.6, 1.0, 0, 0), (3.8, 1.35, 0, 160), (6.5, 1.35, 0, 160)]),
 dict(nome='menos', tipo='cel', dur=8.5, lado='esq', texto=('Metas', 'Quando posso dar menos plantões?', 'O que seus investimentos rendem, contado em plantões. Hoje, em 5 e em 10 anos.'),
      est=[(0, ('full', 'm-metas', 0), [(0, Y_MENOS)])], zoom=[(0, 1.0, 0, 0), (3.4, 1.0, 0, 0), (4.6, 1.5, -40, 150), (7.6, 1.5, -40, 150), (8.6, 1.0, 0, 0)]),
 dict(nome='tecnologia', tipo='tecnologia', dur=7.0, texto=('', 'Feito para a rotina de plantão'),
      itens=[('Funciona sem internet', 'Lance no subsolo, sincroniza depois'), ('Celular e computador', 'Os mesmos dados nos dois'),
             ('Resumo da manhã', 'O plantão e as contas do dia'), ('Seus dados são seus', 'Exporte ou apague quando quiser')]),
 dict(nome='fim', tipo='fim', dur=5.0),
]
