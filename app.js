const labels = 'BINGO';
const storageKey = 'bingo.draws.v1';
const board = document.querySelector('#board');
const reset = document.querySelector('#reset');
const historyDialog = document.querySelector('#history-dialog');
const confirmDialog = document.querySelector('#confirm-dialog');
const buttons = new Map();

let draws = [];
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(saved)) {
    draws = [...new Set(saved.filter(n => Number.isInteger(n) && n >= 1 && n <= 75))];
  }
} catch (error) {
  console.warn('抽選記録を読み込めませんでした。', error);
}

function labelFor(number) {
  return labels[Math.floor((number - 1) / 15)] + number;
}

function render() {
  for (const [number, button] of buttons) {
    button.setAttribute('aria-pressed', draws.includes(number));
  }
  reset.disabled = draws.length === 0;
}

function save(next) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    window.alert('抽選記録を保存できませんでした。');
    return false;
  }
  draws = next;
  render();
  return true;
}

let pendingChange;
function confirmChange(message, action, change, number) {
  const heading = document.querySelector('#confirm-number');
  heading.hidden = number === undefined;
  heading.textContent = number === undefined ? '' : labelFor(number);
  document.querySelector('#prompt').textContent = message;
  document.querySelector('#confirm').textContent = action;
  pendingChange = change;
  confirmDialog.returnValue = '';
  confirmDialog.showModal();
}

board.addEventListener('animationend', event => {
  if (event.animationName === 'number-pop') event.target.classList.remove('pop');
});

confirmDialog.addEventListener('close', () => {
  const change = pendingChange;
  pendingChange = undefined;
  if (confirmDialog.returnValue === 'confirm') change?.();
});

for (const [index, letter] of [...labels].entries()) {
  const column = document.createElement('section');
  column.className = 'column';
  const heading = document.createElement('h2');
  heading.id = 'heading-' + letter;
  heading.setAttribute('aria-label', letter);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 128 128');
  svg.setAttribute('aria-hidden', 'true');
  const glyph = document.createElementNS(svg.namespaceURI, 'use');
  glyph.setAttribute('href', 'letters.svg#' + letter);
  svg.append(glyph);
  heading.append(svg);
  column.setAttribute('aria-labelledby', heading.id);
  column.append(heading);

  for (let row = 1; row <= 15; row++) {
    const number = index * 15 + row;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'number';
    button.textContent = number;
    button.setAttribute('aria-label', labelFor(number));
    button.addEventListener('click', () => {
      if (draws.includes(number)) {
        confirmChange('未抽選に戻しますか？', '戻す', () => {
          save(draws.filter(draw => draw !== number));
        }, number);
      } else if (save([...draws, number])) {
        button.classList.add('pop');
      }
    });
    buttons.set(number, button);
    column.append(button);
  }
  board.append(column);
}

document.querySelector('#history').addEventListener('click', () => {
  document.querySelector('#draws').replaceChildren(...draws.map(number => {
    const item = document.createElement('li');
    item.textContent = labelFor(number);
    item.dataset.column = item.textContent[0];
    return item;
  }));
  document.querySelector('#empty').hidden = draws.length > 0;
  historyDialog.showModal();
});

historyDialog.addEventListener('click', event => {
  if (event.target !== historyDialog) return;
  const { left, top, right, bottom } = historyDialog.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
    historyDialog.close();
  }
});

reset.addEventListener('click', () => {
  confirmChange('すべての記録をリセットしますか？', 'リセット', () => save([]));
});

window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) {
    draws = JSON.parse(event.newValue) ?? [];
    render();
  }
});

render();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(console.error);
}
