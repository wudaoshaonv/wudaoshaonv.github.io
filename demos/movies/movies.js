// Titles and images come from the search and recommendation screens in the prototype.
const films = [
  ['slipper', '水晶鞋与玫瑰花', 'The Slipper and the Rose', 1976, 146, '音乐 爱情 奇幻'],
  ['pepper', '佩珀军士', "Sgt. Pepper’s Lonely Hearts Club Band", 1978, 113, '音乐 喜剧'],
  ['music', '世界上最悲伤的音乐', 'The Saddest Music in the World', 2003, 100, '音乐 喜剧 剧情'],
  ['lucky', '幸运儿', 'O Lucky Man!', 1973, 183, '喜剧 剧情'],
  ['army', '从军乐', 'This Is the Army', 1943, 121, '音乐 战争 喜剧'],
  ['holy', '神圣车行', 'Holy Motors', 2012, 115, '奇幻 剧情'],
  ['lamerica', 'Lamerica', 'Lamerica', 1994, 116, '剧情'],
  ['lord', '小公子', 'Little Lord Fauntleroy', 1936, 102, '剧情 家庭'],
  ['town', '大赌局', 'The Big Town', 1987, 109, '爱情 剧情'],
  ['maelstrom', '迷情漩涡', 'Maelström', 2000, 87, '剧情 爱情'],
  ['madame', '伯爵夫人的耳环', 'The Earrings of Madame de…', 1953, 105, '爱情 剧情'],
  ['ben', '本 X', 'Ben X', 2007, 90, '剧情 惊悚'],
  ['law', '法律之上', 'Above the Law', 1988, 99, '动作 犯罪 剧情'],
  ['eight', '八秒出击', '8 Seconds', 1994, 105, '剧情 运动'],
  ['dawn', '赤色黎明', 'Red Dawn', 1984, 114, '战争 动作'],
  ['flatliners', '别闯阴阳界', 'Flatliners', 1990, 115, '科幻 惊悚'],
  ['gone', '极速 60 秒', 'Gone in 60 Seconds', 2000, 118, '动作 犯罪'],
  ['seconds', '第二生命', 'Seconds', 1966, 100, '科幻 惊悚 悬疑'],
  ['gone74', '极速 60 秒', 'Gone in 60 Seconds', 1974, 105, '动作 犯罪'],
  ['last', '宇宙只有我和你', 'Last Life in the Universe', 2003, 112, '爱情 剧情'],
  ['hitch', '银河系漫游指南', "The Hitchhiker’s Guide to the Galaxy", 2005, 109, '科幻 喜剧 冒险']
].map(([id, title, original, year, duration, genres]) => ({
  id, title, original, year, duration, genres: genres.split(' '), tags: new Set()
}));

const shelves = document.querySelector('#shelves');
const search = document.querySelector('#search input');
const notice = document.querySelector('.notice');
const details = document.querySelector('dialog');
const tag = document.querySelector('#tag');
const ratings = new Map();
let page = 'home';
let category = '全部';
let activeFilm;
let noticeTimer;

function element(name, text) {
  const node = document.createElement(name);
  node.textContent = text;
  return node;
}

function renderStars(container, film) {
  container.replaceChildren();
  const score = ratings.get(film) || 0;
  for (let value = 1; value <= 5; value++) {
    const star = element('button', value <= score ? '★' : '☆');
    star.classList.toggle('filled', value <= score);
    star.setAttribute('aria-label', film.title + '，' + value + ' 星');
    star.setAttribute('aria-pressed', value === score);
    star.addEventListener('click', () => rate(film, value));
    container.append(star);
  }
}

function rate(film, score) {
  // Re-inserting a changed rating puts it first in the recent activity list.
  ratings.delete(film);
  ratings.set(film, score);
  render();
  if (details.open) {
    renderStars(details.querySelector('.stars'), film);
    details.querySelector('.rate-hint').textContent = '已评 ' + score + ' 星 · 推荐已更新';
    details.querySelector('.primary').focus({preventScroll: true});
    return;
  }
  notice.querySelector('span').textContent = '《' + film.title + '》已评 ' + score + ' 星';
  notice.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { notice.hidden = true; }, 4500);
}

function renderTags() {
  const tags = document.querySelector('#tags');
  tags.replaceChildren();
  for (const label of activeFilm.tags) {
    const remove = element('button', label + ' ×');
    remove.type = 'button';
    remove.setAttribute('aria-label', '移除标签 ' + label);
    remove.addEventListener('click', () => {
      activeFilm.tags.delete(label);
      renderTags();
    });
    tags.append(remove);
  }
}

function openDetails(film) {
  activeFilm = film;
  notice.hidden = true;
  details.querySelector('img').src = 'posters/' + film.id + '.webp';
  details.querySelector('h2').textContent = film.title;
  details.querySelector('.original').textContent = film.original;
  details.querySelector('.metadata').textContent =
    [film.year, film.duration + ' 分钟', ...film.genres].join(' · ');
  details.querySelector('.rate-hint').textContent = ratings.has(film)
    ? '已评 ' + ratings.get(film) + ' 星'
    : '我的评分';
  renderStars(details.querySelector('.stars'), film);
  tag.value = '';
  renderTags();
  details.showModal();
}

function shelf(title, summary, items) {
  const section = document.createElement('section');
  section.append(element('h2', title));
  if (summary) section.append(element('p', summary));
  const grid = document.createElement('div');
  grid.className = 'grid';
  for (const film of items) {
    const card = document.querySelector('#film-card').content.cloneNode(true);
    const button = card.querySelector('.film');
    button.title = film.original;
    button.querySelector('img').src = 'posters/' + film.id + '.webp';
    button.querySelector('strong').textContent = film.title;
    button.querySelector('span').textContent = film.year + ' · ' + film.genres[0];
    button.addEventListener('click', () => openDetails(film));
    renderStars(card.querySelector('.stars'), film);
    grid.append(card);
  }
  section.append(grid);
  shelves.append(section);
}

// Use genre overlap as a local stand-in for the original recommendation service.
function recommend(history, candidates) {
  const affinity = new Map();
  for (const film of history) {
    for (const genre of film.genres) {
      affinity.set(genre, (affinity.get(genre) || 0) + ratings.get(film) - 3);
    }
  }
  const score = movie => movie.genres.reduce((sum, genre) => sum + (affinity.get(genre) || 0), 0);
  return candidates.slice().sort((a, b) => score(b) - score(a)).slice(0, 6);
}

function home(history) {
  const latest = history[0];
  const unseen = films.filter(film => !ratings.has(film));
  const ready = history.length >= 3;
  const sample = films.slice(6, 12).filter(film => !ratings.has(film));
  const candidates = ready ? unseen : unseen.filter(film => !sample.includes(film));
  const recent = recommend(history.slice(0, 1), candidates);
  const description = latest
    ? '根据你刚给《' + latest.title + '》打的 ' + ratings.get(latest) + ' 星更新。'
    : '点亮海报下的星星，看看这份片单会怎么变。';
  if (recent.length) shelf('实时推荐', description, recent);
  else shelf('看过的电影', '片库已全部评完，点星星可以修改评分。', history);

  const remaining = unseen.filter(film => !recent.includes(film));
  if (remaining.length) {
    const regular = ready ? recommend(history, remaining) : sample;
    shelf('离线推荐', ready ? '综合你给 ' + history.length + ' 部电影的评分。' :
      '从一份示例片单开始，评满 3 部后按你的整体偏好更新。', regular);
    const popular = remaining.filter(film => !regular.includes(film));
    if (popular.length) shelf('热门推荐', '', popular.slice(0, 6));
  }
}

function library() {
  const genres = new Set(['全部', ...films.flatMap(film => film.genres)]);
  const filters = document.createElement('div');
  filters.className = 'filters';
  for (const genre of genres) {
    const button = element('button', genre);
    button.setAttribute('aria-pressed', genre === category);
    button.addEventListener('click', () => {
      category = genre;
      render();
    });
    filters.append(button);
  }
  shelves.append(filters);
  const selection = films.filter(film => category === '全部' || film.genres.includes(category));
  shelf(category + '影片 · ' + selection.length, '', selection);
}

function statistics(history) {
  if (history.length) {
    const chart = document.createElement('section');
    chart.className = 'chart';
    chart.append(element('h2', '各类型平均分'));
    for (const genre of new Set(history.flatMap(film => film.genres))) {
      const matches = history.filter(film => film.genres.includes(genre));
      const mean = matches.reduce((sum, film) => sum + ratings.get(film), 0) / matches.length;
      const row = document.createElement('div');
      const bar = document.createElement('meter');
      bar.max = 5;
      bar.value = mean;
      row.append(element('span', genre), bar, element('strong', mean.toFixed(1)), element('span', matches.length + ' 部'));
      chart.append(row);
    }
    shelves.append(chart);
  }
  shelf('我的评分 · ' + history.length, history.length ? '点星星可以修改评分。' : '先去推荐片单给看过的电影打分吧。', history);
}

function render() {
  shelves.replaceChildren();
  const history = [...ratings.keys()].reverse();
  for (const button of document.querySelectorAll('nav button')) {
    button.setAttribute('aria-current', button.dataset.page === page ? 'page' : 'false');
  }
  if (page === 'home') home(history);
  if (page === 'library') library();
  if (page === 'ratings') statistics(history);
  if (page === 'search') {
    const normalize = text => text.toLowerCase().replace(/\s+/g, '');
    const query = normalize(search.value);
    const found = films.filter(film => normalize(film.title + film.original + film.year).includes(query));
    shelf('搜索结果 · ' + found.length, found.length ? '' : '示例片库里还没有这部电影，试试搜「seconds」。', found);
  }
}

function navigate(next) {
  page = next;
  if (page !== 'search') search.value = '';
  if (details.open) details.close();
  notice.hidden = true;
  render();
  window.scrollTo(0, 0);
}

for (const button of document.querySelectorAll('[data-page]')) {
  button.addEventListener('click', () => navigate(button.dataset.page));
}
document.querySelector('#search').addEventListener('submit', event => {
  event.preventDefault();
  navigate(search.value.trim() ? 'search' : 'home');
});
search.addEventListener('input', () => {
  if (search.value.trim() || page === 'search') navigate(search.value.trim() ? 'search' : 'home');
});
document.querySelector('#labels').addEventListener('submit', event => {
  event.preventDefault();
  if (tag.value.trim()) activeFilm.tags.add(tag.value.trim());
  tag.value = '';
  renderTags();
});
notice.querySelector('.close').addEventListener('click', () => { notice.hidden = true; });
details.querySelector('.close').addEventListener('click', () => details.close());
render();
