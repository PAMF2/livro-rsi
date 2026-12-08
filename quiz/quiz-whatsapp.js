const model = JSON.parse(document.querySelector('#quiz-data').textContent);
const quiz = document.querySelector('#quiz');
const panel = document.querySelector('#live-queue');
let topic = 0;
let goal = 0;
const answers = [];
const totalStages = 10;
const maleScenes = {
  'dor-0':'pedido', 'dor-1':'repasse', 'dor-2':'agenda',
  'meta-1':'recibos', 'meta-2':'retorno',
  'historico-0':'historico', 'historico-2':'duvida', 'prazo-2':'espera',
  'qualidade-0':'revisao', 'qualidade-2':'divergencia', 'caso-0-2':'suporte',
  'caso-1-0':'cobranca', 'caso-1-2':'retorno', 'caso-2-2':'agenda'
};

function el(tag, text = '', css = '') {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (css) node.className = css;
  return node;
}
function button(label, css, action) {
  const control = el('button', label, css);
  control.type = 'button';
  control.addEventListener('click', action);
  return control;
}
function heading(text) {
  const title = el('h1', text);
  title.tabIndex = -1;
  return title;
}
function frame(stage, title) {
  quiz.parentElement?.classList.remove('show-result');
  const h = heading(title);
  const label = [model.step, stage, model.of, totalStages].join(' ');
  const progress = el('progress');
  progress.max = totalStages;
  progress.value = stage;
  progress.setAttribute('aria-label', label);
  quiz.replaceChildren(el('p', label, 'step'), progress, h);
  panel.hidden = true;
  h.focus();
}
function cardImage(name, width, height) {
  const image = el('img');
  const suffix = name === 'homem' || name === 'solo' ? '' : '-original';
  const maleScene = quiz.dataset.segment === 'homem' ? maleScenes[name] : undefined;
  const file = maleScene ? 'masculino-' + maleScene : name + suffix;
  image.src = 'quiz-media/' + file + '.webp';
  image.alt = '';
  image.width = width;
  image.height = height;
  return image;
}
function options(items, imageSet, callback) {
  const group = el('div', '', 'answers profile-cards illustrated-answers');
  items.forEach((text,index) => {
    const control = button('', 'profile-card', () => callback(index));
    control.append(cardImage(imageSet + '-' + index, 440, 338), el('span',text));
    group.append(control);
  });
  quiz.append(group);
  return group;
}
function start() {
  frame(2, model.pain);
  options(model.picks, 'dor', index => { topic=index; askGoal(); });
  quiz.append(button(model.back,'back',landing));
}
function askGoal() {
  frame(3,model.goal);
  options(model.goals, 'meta', index => { goal=index; askCheck(0); });
  quiz.append(button(model.back,'back',start));
}
function askCheck(index) {
  const [question, hint, items] = model.checks[index];
  const imageSets = ['volume', 'espera', 'historico', 'prazo', 'qualidade', 'ia'];
  frame(index + 4, question);
  quiz.append(el('p', hint, 'question-hint'));
  const group = options(items, imageSets[index], choice => {
    answers[index] = choice;
    if (index + 1 === model.checks.length) askScenario();
    else askCheck(index + 1);
  });
  if (answers[index] !== undefined) group.children[answers[index]].dataset.selected = 'true';
  quiz.append(button(model.back, 'back', index ? () => askCheck(index - 1) : askGoal));
}
function askScenario() {
  frame(totalStages,model.exercise);
  const [label,message,context,a,b,c,feedback] = model.rounds[topic];
  const inline = el('div','','inline-case');
  inline.append(el('p',message),el('p',context,'case-context'));
  quiz.append(inline);
  const group = options([a,b,c], 'caso-' + topic, index => {
    [...group.children].forEach((control,i)=>{
      control.disabled=true;
      control.dataset.selected=String(i===index);
    });
    status.replaceChildren(el('p',feedback[index]),button(model.finish,'primary finish-action',result));
    status.querySelector('button').focus();
  });
  const status = el('div','','quiz-feedback');
  status.setAttribute('role','status');
  quiz.append(status,button(model.back,'back',() => askCheck(model.checks.length - 1)));
}
function result() {
  const [title,practice,metric]=model.plans[topic];
  const h=heading(title);
  const details=el('dl','','result');
  details.append(el('dt',model.measure),el('dd',metric));
  const issuePriority = [4, 3, 2, 1, 0];
  const strongest = issuePriority.find(index => answers[index] === 2);
  const adjustment = strongest === undefined ? '' : model.actions[strongest];
  const scopeIndex = model.checks.length - 1;
  const scope = model.checks[scopeIndex][2][answers[scopeIndex]];
  if (adjustment) details.append(el('dt',model.adjustment),el('dd',adjustment));
  details.append(el('dt',model.scope),el('dd',scope));
  const archive=button(model.download,'primary download-plan',()=>{
    const url=URL.createObjectURL(new Blob([title,practice,metric,adjustment,scope].filter(Boolean).join('\n\n'),{type:'text/plain;charset=utf-8'}));
    const link=el('a');link.href=url;link.download='plano-whatsapp.txt';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  const experiment = el('section', '', 'result-experiment');
  experiment.append(el('p',model.test,'experiment-label'),el('p',practice),archive);
  const actions = el('div', '', 'result-actions');
  actions.append(button(model.again,'restart-link',landing));
  quiz.parentElement?.classList.add('show-result');
  quiz.replaceChildren(el('p',model.result,'step result-kicker'),h,
    el('p',model.goals[goal],'result-goal'),experiment,details,actions);
  const link=el('a',model.offerAction,'book-link');
  link.href=document.documentElement.lang==='es-MX'?'https://pamf2.github.io/livro-rsi/#amostra':'https://pay.kiwify.com.br/m9pfQSJ';
  panel.hidden = false;
  const cover = el('img', '', 'result-cover');
  cover.src = 'quiz-media/capa-livro.webp';
  cover.alt = '';
  cover.width = 170;
  cover.height = 255;
  panel.replaceChildren(el('p',model.bookLabel,'panel-kicker'),el('p',model.goals[goal],'goal-result'),cover,
    el('h2','A empresa de uma pessoa'),el('p',model.offerPoints[topic],'handoff-note'),link);
  h.focus();
}
function landing() {
  delete quiz.dataset.segment;
  answers.length = 0;
  topic=0;
  goal=0;
  frame(1,model.title);
  quiz.append(el('p', model.intro, 'lead'));
  quiz.append(el('h2', model.profile, 'first-prompt'));
  const cards = el('div', '', 'profile-cards');
  const profiles = [
    { image: 'homem', segment: 'homem', label: model.profiles[0] },
    { image: 'solo', segment: 'mulher', label: model.profiles[1] }
  ];
  profiles.forEach(({image, segment, label}) => {
    const card = button('', 'profile-card', () => {
      quiz.dataset.segment = segment;
      start();
    });
    card.append(cardImage(image, 440, 340), el('span', label));
    cards.append(card);
  });
  quiz.append(cards);
}
landing();
