// Conteúdo inicial do Método PLENA (tirado dos documentos da pasta "bruto").
// Roda só quando o banco está vazio. Depois, tudo é editável no painel admin.
const { one, run } = require('./db');

const ex = (name, how, seconds = 0, safety = '') => ({ name, how, seconds, safety });
const APOIO = 'Faça perto de uma parede, bancada ou cadeira firme para se apoiar se precisar.';
const DOR = 'Se sentir dor forte, tontura ou falta de ar, pare e descanse.';

const CONTENT = [
  {
    letter: '♡', title: 'O corpo fala', subtitle: 'Comece por aqui',
    lessons: [
      {
        title: 'Bem-vinda ao PLENA', minutes: 6, is_free: 1,
        body: `Antes de começarmos, uma pergunta: você realmente percebe o seu corpo durante o dia? Ou só percebe quando alguma coisa dói?

Nosso corpo está o tempo todo nos dando informações. A maneira como pisamos, respiramos, olhamos, sentamos, caminhamos e nos movimentamos conta uma história.

O PLENA nasce desse olhar. Não queremos simplesmente corrigir o corpo. Queremos aprender a escutá-lo.

P de Pé · L de Leitura corporal · E de Equilíbrio · N de Naturalidade · A de Autonomia.

Durante o curso, não tente fazer tudo perfeito. Experimente. Observe. Sinta.`,
        task: 'Uma vez por dia, pare por 30 segundos e pergunte: "Como eu estou chegando hoje?"',
        exercises: [ex('Pausa de percepção', 'Sente-se confortável, pés no chão. Feche os olhos se quiser. Perceba sua respiração, sem mudar nada.', 60)]
      }
    ]
  },
  {
    letter: 'P', title: 'Pé', subtitle: 'Pé, pelve, percussão, pele e prevenção',
    lessons: [
      {
        title: 'O pé como base', minutes: 10, is_free: 1,
        body: `O pé é uma estrutura incrível: 26 ossos, 33 articulações e mais de 100 músculos, tendões e ligamentos. Ele sustenta todo o peso do corpo e ainda absorve impacto.

O pé se apoia em 3 pontos — o calcanhar, a base do dedão e a base do dedinho — e forma 3 arcos que funcionam como molas. Quando os arcos caem, temos o pé chato; quando ficam altos demais, o pé cavo.

Propriocepção é a capacidade do cérebro saber onde o corpo está sem precisar olhar. A sola do pé é cheia de sensores. Pé que não sente, corpo que não segura.

Tornozelo rígido: o cérebro recebe pouca informação e o corpo balança. Tornozelo móvel: informação rica e mais equilíbrio.

Para quem tem 50+: dormência na sola, sensação de "meia grossa" ou queimação à noite merecem atenção. Converse com seu médico ou fisioterapeuta.`,
        task: 'Durante a semana, observe: onde você apoia o peso quando está em pé na fila ou na pia?',
        exercises: [
          ex('Encontrar o tripé', 'Em pé, descalça, sinta o calcanhar, a base do dedão e a base do dedinho tocando o chão ao mesmo tempo.', 30, APOIO),
          ex('Bolinha na sola', 'Sentada, passe uma bolinha debaixo da sola, bem devagar, do calcanhar até o dedão. Faça um minuto em cada pé.', 60)
        ]
      },
      {
        title: 'Pé e pelve', minutes: 10,
        body: `O que acontece no pé sobe pelo corpo: joelho, quadril, pelve e coluna se organizam a partir da base.

O nervo tibial cuida da sola e é o "chefe" da propriocepção do pé. Se a sola não sente, o cérebro não sabe onde você está — e reage com medo, rigidez ou dor.

Os exercícios abaixo acordam os pés e fortalecem a pelve, que sustenta o tronco.`,
        task: 'Escolha 2 exercícios desta aula e faça todos os dias desta semana.',
        exercises: [
          ex('Puxar o pé para cima', 'Sentada, puxe a ponta do pé para cima com força, como se mostrasse a sola para frente. Segure 5 segundos. Repita 8 vezes.', 40),
          ex('Ponte', 'Deitada de costas, joelhos dobrados, pés no chão. Suba o quadril devagar, apertando os glúteos. Desça vértebra por vértebra. 2 séries de 10.', 0, DOR),
          ex('Báscula da pelve', 'Deitada, joelhos dobrados. Encoste a lombar no chão e depois faça um pequeno arco. Alterne devagar.', 60),
          ex('Ostra', 'Deitada de lado, joelhos dobrados e pés juntos. Abra o joelho de cima sem girar o tronco. 2 séries de 12 de cada lado.', 0),
          ex('Assoalho pélvico (Kegel)', 'Sentada ou deitada, contraia como se segurasse o xixi. Segure 3 a 5 segundos e solte pelo mesmo tempo. Repita 8 a 10 vezes.', 80)
        ]
      },
      {
        title: 'Percussão e percepção corporal', minutes: 8,
        body: `A percussão óssea são batidinhas suaves e ritmadas sobre os ossos. O osso é um tecido vivo: pequenos estímulos ajudam a ativar as células que formam osso e a melhorar a circulação ao redor das articulações.

Ela também acorda os sensores que contam ao cérebro onde está cada parte do esqueleto — melhorando postura e organização do movimento.

É uma prática complementar: não substitui o tratamento indicado pelo seu médico em caso de osteoporose.`,
        task: 'Faça a percussão ao acordar, por 2 minutos.',
        exercises: [ex('Percussão suave', 'Com as mãos em concha, dê batidinhas leves nas pernas, quadril, braços e ombros. Ritmo calmo. Sem dor.', 120, 'Evite batidas sobre áreas com fratura recente, varizes doloridas ou feridas.')]
      },
      {
        title: 'Pele e sensibilidade', minutes: 7,
        body: `A pele é o maior órgão do corpo. Ela protege, regula a temperatura e sente toque, pressão, calor e dor. Como dizia Paul Valéry: "O que há de mais profundo é a pele".

Tocar a própria pele com atenção é uma forma de voltar a habitar o corpo.`,
        task: 'Depois do banho, ao passar hidratante, faça devagar e perceba cada parte.',
        exercises: [ex('Toque consciente', 'Toque pernas e braços sentindo o calor e a textura. Faça pequenas torções suaves na pele para ajudar a circulação.', 120)]
      },
      {
        title: 'Prevenção', minutes: 6,
        body: `Prevenir é agir antes que o problema apareça. Existem 3 níveis:

Primária — evitar a lesão: fortalecimento, postura, consciência corporal.

Secundária — cuidar cedo: dar atenção a pequenas dores e desequilíbrios antes que cresçam.

Terciária — reduzir o impacto do que já existe: reabilitação e manutenção da qualidade de vida.

Agora você percebe que o pé não é apenas o que nos leva de um lugar a outro. Ele é uma porta de entrada para percebermos o corpo inteiro.`,
        task: 'Olhe seus sapatos: eles apertam, escorregam ou deixam o pé firme?',
        exercises: []
      }
    ]
  },
  {
    letter: 'L', title: 'Leitura corporal', subtitle: 'Leveza, liberdade e o simbolismo do corpo',
    lessons: [
      { title: 'O que é leitura corporal?', minutes: 8, body: `Leitura corporal é observar como a postura, o tônus e os gestos contam a nossa história. O corpo reflete como nos posicionamos no mundo.

Aqui o simbolismo é um convite à percepção — não é diagnóstico.`, task: 'Ao se olhar no espelho, observe sem julgar: como está sua cabeça, seus ombros, seus pés?', exercises: [ex('Como eu estou chegando hoje?', 'Em vez de perguntar "o que está doendo?", pergunte "como eu estou chegando hoje?". Respire e observe.', 60)] },
      { title: 'Leveza', minutes: 7, body: 'Leveza não é fraqueza. É usar só a força necessária. Muitas vezes seguramos tensão sem perceber — nos ombros, na mandíbula, nas mãos.', task: 'Perceba 3 vezes por dia se seus ombros estão subindo.', exercises: [ex('Soltar os ombros', 'Suba os ombros ao inspirar e deixe cair ao soltar o ar. 5 vezes.', 40)] },
      { title: 'Liberdade', minutes: 7, body: 'Um corpo livre tem todas as possibilidades disponíveis: pode se fechar para se proteger e se abrir para se expressar. O problema é ficar preso em um único padrão.', task: 'Experimente sentar de um jeito diferente do habitual.', exercises: [] },
      { title: 'GDS e organização corporal', minutes: 10, body: `O método GDS, criado pela fisioterapeuta belga Godelieve Denys-Struyf, organiza o corpo em 6 cadeias musculares que unem postura e comportamento.

AM — ancoragem e afeto. PM — ação e impulso. AL — recolhimento e proteção. PL — abertura e comunicação. PA — verticalidade e rigor. AP — adaptação e ritmo.

Em um corpo saudável, todas as cadeias se alternam. A dor aparece quando uma delas fica presa em tensão.`, task: 'Qual dessas palavras mais se parece com você hoje?', exercises: [] },
      { title: 'O simbolismo do corpo humano', minutes: 8, body: `Autores como Stanley Keleman e Pierre Weil mostram que emoções e experiências moldam a forma do corpo — e que pequenos ajustes conscientes podem abrir novas formas de agir.

O pé é nossa raiz: quanto mais saudável a raiz, mais a árvore floresce.`, task: 'Escreva no Diário uma palavra para como seu corpo está hoje.', exercises: [] }
    ]
  },
  {
    letter: 'E', title: 'Equilíbrio', subtitle: 'Olhos, ouvido interno, coluna e centro',
    lessons: [
      { title: 'Equilíbrio e os olhos', minutes: 8, body: `O equilíbrio depende de 3 sistemas trabalhando juntos: a visão, o ouvido interno (vestibular) e os sensores dos pés e articulações.

Por isso é mais difícil ficar em um pé só de olhos fechados: tiramos uma das fontes de informação.`, task: 'Ao escovar os dentes, fique alguns segundos com o peso mais em um pé, segurando na pia.', exercises: [ex('Olhar fixo', 'Em pé, segurando no encosto de uma cadeira, olhe para um ponto fixo na altura dos olhos e respire.', 30, APOIO)] },
      { title: 'Olhos e orientação espacial', minutes: 8, body: 'Os olhos usam o horizonte, as paredes e o chão como referência. Calculam distância de degraus e obstáculos. Quando a cabeça se move, os olhos se ajustam para manter o foco estável.', task: 'Ao caminhar, olhe para o horizonte e não só para o chão.', exercises: [ex('Cabeça mexe, olhos ficam', 'Sentada, olhe para o polegar à frente e mova a cabeça devagar para os lados, mantendo o olhar no polegar.', 30, 'Se sentir tontura, pare e respire.')] },
      { title: 'Coluna', minutes: 10, body: 'A coluna é o eixo central. Suas curvas funcionam como molas e seus músculos profundos se ativam antes de qualquer movimento para manter o corpo estável.', task: 'Escolha um exercício desta aula para fazer todos os dias.', exercises: [
        ex('Gato e vaca', 'Em quatro apoios, ao inspirar curve a coluna para baixo olhando para frente; ao soltar o ar arredonde para cima. 1 a 2 minutos.', 90),
        ex('Perdigueiro', 'Em quatro apoios, estique um braço à frente e a perna oposta para trás. Segure 3 segundos. Alterne. 2 séries de 8.', 0, DOR),
        ex('Rotação de tronco ajoelhada', 'Uma mão no chão, a outra atrás da cabeça. Gire o cotovelo para o teto acompanhando com o olhar. 10 de cada lado.', 0)
      ] },
      { title: 'Centro (Hara)', minutes: 9, body: 'O centro, ou Hara, fica dois a três dedos abaixo do umbigo. É onde passa o centro de gravidade. Quando o movimento nasce dali, o peso se distribui melhor e a coluna e os ombros descansam.', task: 'Faça a respiração no centro antes de dormir.', exercises: [
        ex('Respiração no centro', 'Mãos no baixo-ventre. Inspire pelo nariz levando o ar para as mãos, sem subir os ombros. Solte devagar pela boca.', 120),
        ex('Bug morto', 'Deitada, braços para o teto e joelhos dobrados no ar. Estenda um braço para trás e a perna oposta à frente, sem tirar a lombar do chão. 8 de cada lado.', 0, DOR),
        ex('Árvore com apoio', 'Em pé, segurando numa cadeira, apoie a sola de um pé na panturrilha da outra perna. Pense no centro. 30 segundos de cada lado.', 30, APOIO)
      ] },
      { title: 'Encontrando o próprio eixo', minutes: 10, body: 'Fique em pé por 30 segundos e observe: respiração, apoio dos pés, posição da cabeça, tensão e equilíbrio. Sem corrigir, apenas perceba.', task: 'Faça a auto-observação uma vez por dia.', exercises: [
        ex('Auto-observação em pé', 'Pés na largura do quadril. Observe respiração, apoio dos pés, cabeça e tensões.', 30, APOIO),
        ex('Pêndulo vivo', 'Corpo inteiro como um bloco: leve o peso um pouco para frente e para trás, depois para os lados, sem tirar os pés do chão. Diminua até achar o centro.', 60, APOIO),
        ex('Ponta e calcanhar', 'Suba na ponta dos pés, segure 2 segundos e desça devagar. Depois suba as pontas, apoiando nos calcanhares. 12 vezes.', 0, APOIO),
        ex('Caminhada em linha', 'Perto de uma parede, caminhe colocando o calcanhar encostado nos dedos do outro pé. 15 passos lentos.', 0, APOIO)
      ] }
    ]
  },
  {
    letter: 'N', title: 'Naturalidade', subtitle: 'Menos esforço. Mais percepção.',
    lessons: [
      { title: 'O que é movimento natural?', minutes: 7, body: 'Movimento natural é aquele que acontece sem excesso de força, respeitando o seu ritmo. É o corpo fazendo o que sabe fazer quando deixamos.', task: 'Observe como você levanta da cadeira. Dá para usar menos força?', exercises: [] },
      { title: 'Conforto', minutes: 6, body: 'Conforto é informação. Quando estamos confortáveis, o sistema nervoso relaxa e o movimento flui melhor.', task: 'Ajuste uma coisa no seu dia para ficar mais confortável: a cadeira, o travesseiro, o sapato.', exercises: [] },
      { title: 'Respiração', minutes: 8, body: 'A respiração liga o corpo e as emoções. Quando o susto ou o estresse duram muito, prendemos o ar sem perceber. Respirar devagar avisa ao corpo que ele está seguro.', task: 'Três vezes ao dia, faça 5 respirações lentas.', exercises: [ex('Respiração 4–6', 'Inspire contando até 4, solte o ar contando até 6. Repita por 2 minutos.', 120)] },
      { title: 'Movimento sem excesso de esforço', minutes: 7, body: 'Alguns movimentos não precisam de mais força. Precisam de mais consciência.', task: 'Ao subir uma escada, perceba se dá para subir com menos tensão.', exercises: [] },
      { title: 'O corpo que encontra seu próprio caminho', minutes: 6, body: 'Cada corpo tem sua história e sua maneira de se mover. Quando damos espaço, ele encontra o próprio caminho.', task: 'Dance uma música que você gosta, do jeito que o corpo quiser.', exercises: [] }
    ]
  },
  {
    letter: 'A', title: 'Autonomia', subtitle: 'Afeto, acolhimento e autocuidado',
    lessons: [
      { title: 'Autonomia corporal', minutes: 6, body: 'Autonomia é saber o que o seu corpo precisa e ter ferramentas para cuidar dele no dia a dia.', task: '', exercises: [] },
      { title: 'Afeto', minutes: 6, body: 'Cuidar do corpo também é uma forma de se acolher. Como você fala com o seu corpo?', task: 'Troque uma crítica ao seu corpo por um agradecimento.', exercises: [] },
      { title: 'Acolhimento', minutes: 6, body: 'Acolher é aceitar como o corpo está hoje, sem desistir do que ele pode ser amanhã.', task: '', exercises: [] },
      { title: 'Autocuidado', minutes: 6, body: 'Autocuidado é rotina, não sacrifício. Pequenas práticas diárias valem mais do que grandes esforços de vez em quando.', task: '', exercises: [] },
      { title: 'Criando uma prática pessoal', minutes: 8, body: 'Marque com a estrela ☆ as aulas que mais fizeram sentido para você. Elas aparecem em "Minha prática" — sua rotina pessoal para os próximos dias.', task: 'Monte sua prática com 3 a 5 exercícios favoritos.', exercises: [] }
    ]
  },
  {
    letter: '★', title: 'Lombar e quadril', subtitle: 'Exercícios em vídeo',
    lessons: [
      { title: 'Exercício para lombar com bola', minutes: 5, video_url: 'https://drive.google.com/file/d/19sCdZrRN7zcKX_30slE7ZnS11nSLh9Tk/view', body: 'Siga o vídeo no seu ritmo.', exercises: [], task: '' },
      { title: 'Exercício para relaxar a lombar', minutes: 5, video_url: 'https://drive.google.com/file/d/11GKqjfxcRDW8CbKbc2Qxg3a7W7LiY40p/view', body: 'Siga o vídeo no seu ritmo.', exercises: [], task: '' },
      { title: 'Core para lombar — parte 1', minutes: 5, video_url: 'https://drive.google.com/file/d/1RwmneuuUt51sBCBIbOooGxanpJZ8AZ_w/view', body: 'Siga o vídeo no seu ritmo.', exercises: [], task: '' },
      { title: 'Core para fortalecer a lombar', minutes: 5, video_url: 'https://drive.google.com/file/d/1hIV43FkH4P0rTvEwWrkC6UorZNXLXvff/view', body: 'Siga o vídeo no seu ritmo.', exercises: [], task: '' },
      { title: 'Fortalecer o quadril', minutes: 5, video_url: 'https://drive.google.com/file/d/1hRHUaXMpJTT8rG50ZwpIO9xzIcmrxbpm/view', body: 'Siga o vídeo no seu ritmo.', exercises: [], task: '' }
    ]
  },
  {
    letter: '→', title: 'Encerramento', subtitle: 'Aula final',
    lessons: [
      { title: 'Seu corpo é único', minutes: 6, body: `Você chegou ao final do curso. Talvez tenha percebido algo que antes passava despercebido: seu pé, sua respiração, seus olhos, sua coluna, seu centro.

Talvez tenha percebido que alguns movimentos não precisam de mais força. Precisam de mais consciência.

Mas existe uma diferença entre conhecer uma metodologia e conseguir aplicá-la profundamente ao seu próprio corpo. Porque o seu corpo é único. A sua história é única.

Se você sente que precisa de um olhar mais individualizado, existe a Mentoria PLENA.`, task: '', exercises: [] }
    ]
  }
];

async function seed() {
  if ((await one('SELECT COUNT(*) c FROM modules')).c > 0) return;
  for (const [mi, m] of CONTENT.entries()) {
    const r = await run('INSERT INTO modules(letter,title,subtitle,position) VALUES(?,?,?,?)', m.letter, m.title, m.subtitle, mi);
    for (const [li, l] of m.lessons.entries()) {
      await run(`INSERT INTO lessons(module_id,title,video_url,body,exercises,task,minutes,is_free,position)
           VALUES(?,?,?,?,?,?,?,?,?)`,
        Number(r.lastInsertRowid), l.title, l.video_url || '', l.body || '', JSON.stringify(l.exercises || []),
        l.task || '', l.minutes || 8, l.is_free || 0, li);
    }
  }
  if ((await one('SELECT COUNT(*) c FROM products')).c === 0) {
    await run(`INSERT INTO products(slug,name,description,price_text,grants) VALUES(?,?,?,?,?)`,
      'curso', 'Curso Método PLENA', 'Acesso completo às aulas P-L-E-N-A, exercícios guiados, diário do corpo e checklist.', '12x de R$ 29,70', 'curso');
    await run(`INSERT INTO products(slug,name,description,price_text,grants) VALUES(?,?,?,?,?)`,
      'mentoria', 'Mentoria PLENA', '8 semanas de acompanhamento individual + todo o curso incluído.', 'Vagas limitadas', 'curso,mentoria');
  }
}

module.exports = { seed };
