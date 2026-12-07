# Roteiro do vídeo curto (cerca de 1 min 40 s). Cada cena: tipo, duração (s) e o que aparece.
# est: [(segundo, ('vp', foto)) ou (segundo, ('full', foto, 0), [(seg, y_css), ...])]  -> troca de tela e rolagem
# toques: [(segundo, 'ponto do pontos.json' ou (x_css, y_css))]
import json, os
T = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pontos.json')))
Y_MENOS = max(0, T['m-menos-y'] - 120)

CENAS = [
 dict(nome='abertura', tipo='abertura', dur=3.6),
 dict(nome='gancho', tipo='gancho', dur=6.0, frases=['Plantão em 4 hospitais.', 'Cada um paga num dia.', 'Imposto, contas, investimentos…', 'O Sallos organiza tudo.']),
 dict(nome='hoje', tipo='cel', dur=8.0, texto=('Hoje', 'Seu dia em uma tela', 'Saldo, próximo plantão e o que confirmar. Um toque em Sim e pronto.'),
      est=[(0, ('full', 'm-hoje', 0), [(0, 0), (4.0, 0), (6.4, 330)])], toques=[(2.6, (325, 317))]),
 dict(nome='lancar', tipo='cel', dur=8.0, lado='esq', texto=('Plantões', 'Plantão lançado em 2 toques', 'Toque no dia e no hospital. Valor e turno vêm do último plantão.'),
      est=[(0, ('vp', 'm-cal')), (2.2, ('vp', 'm-cal-sheet')), (4.6, ('vp', 'm-cal-lancado'))], toques=[(1.9, 'm-cal-dia'), (4.3, 'm-rapido')]),
 dict(nome='cobrar', tipo='cel', dur=8.0, texto=('Recebimentos', 'Atrasou? Cobre pelo WhatsApp', 'O app junta o que está atrasado e escreve a mensagem para o financeiro.'),
      est=[(0, ('full', 'm-receb', 0), [(0, 0)]), (2.4, ('vp', 'm-cob'))], toques=[(2.1, 'm-cobrar'), (5.8, 'm-cob-enviar')]),
 dict(nome='contas', tipo='cel', dur=7.0, lado='esq', texto=('Contas', 'Recebi, paguei, tenho agora', 'O mês em três números, e as contas da semana com um botão Paguei.'),
      est=[(0, ('full', 'm-contas', 0), [(0, 0), (3.6, 0), (5.6, 300)])]),
 dict(nome='impostos', tipo='desk', dur=7.0, texto=('Impostos', 'Imposto calculado, guia no dia', 'Simples ou Lucro Presumido, notas do mês e o IR do ano.'),
      est=[(0, ('vp', 'd-contab'))], cel=[(0, ('full', 'm-impostos', 0), [(0, 0)])]),
 dict(nome='investimentos', tipo='desk', dur=8.0, texto=('Investimentos', 'Sua carteira com preço do pregão', 'Ações, FIIs, renda fixa, exterior e cripto. Cotação a cada 5 minutos.'),
      est=[(0, ('vp', 'd-inv')), (4.0, ('vp', 'd-ativos'))]),
 dict(nome='analise', tipo='cel', dur=6.5, lado='esq', texto=('Análise', 'Cada ação e FII por dentro', 'Preço, máxima e mínima do ano, proventos e indicadores, com dados da B3.'),
      est=[(0, ('vp', 'm-analise'))], zoom=[(0, 1.0, 0, 0), (2.6, 1.0, 0, 0), (3.8, 1.35, 0, 160), (6.5, 1.35, 0, 160)]),
 dict(nome='menos', tipo='cel', dur=9.0, texto=('Metas', 'Quando posso dar menos plantões?', 'O que seus investimentos rendem, contado em plantões. Hoje, em 5 e em 10 anos.'),
      est=[(0, ('full', 'm-metas', 0), [(0, Y_MENOS)])], zoom=[(0, 1.0, 0, 0), (3.4, 1.0, 0, 0), (4.6, 1.5, -40, 150), (7.6, 1.5, -40, 150), (8.6, 1.0, 0, 0)]),
 dict(nome='importar', tipo='cel', dur=6.0, lado='esq', texto=('Importar', 'Importe em vez de digitar', 'Nota da corretora, print da carteira ou fatura do cartão.'),
      est=[(0, ('vp', 'm-importar'))]),
 dict(nome='tecnologia', tipo='tecnologia', dur=9.0, texto=('Tecnologia', 'Feito para a rotina de plantão'),
      itens=[('raio', 'Abre na hora', 'Leve e rápido, até no 4G'), ('offline', 'Funciona sem internet', 'Lança no hospital, sincroniza depois'), ('duo', 'Celular e computador', 'Os mesmos dados nos dois'),
             ('cadeado', 'Conexão protegida', 'Cada conta só vê os próprios dados'), ('sino', 'Resumo da manhã', 'Plantão e contas do dia no celular'), ('nuvem', 'Sem loja de apps', 'Instala direto do navegador')]),
 dict(nome='planos', tipo='planos', dur=7.0, texto=('Planos', 'Simples de assinar')),
 dict(nome='fim', tipo='fim', dur=5.0),
]
