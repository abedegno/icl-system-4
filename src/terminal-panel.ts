import { Terminal, banner } from './terminal.js';
import { images } from './imp-images.js';
const el = (id: string) => document.getElementById(id)!;
const button = (id: string) => el(id) as HTMLButtonElement;
const line = el('line') as HTMLInputElement,
  editor = el('editor') as HTMLTextAreaElement,
  paper = el('paper');
const key = 'system4.terminal.guest1.v1';
let saved: string | undefined,
  canSave = true,
  busy = false;
try {
  saved = localStorage.getItem(key) ?? undefined;
} catch {
  canSave = false;
}
let term: Terminal;
try {
  term = new Terminal(saved);
} catch {
  canSave = false;
  term = new Terminal();
}
function print(s: string) {
  paper.textContent = ((paper.textContent || '') + s + '\n').slice(-100000);
  paper.scrollTop = paper.scrollHeight;
}
function store() {
  if (canSave)
    try {
      if ((localStorage.getItem(key) ?? undefined) !== saved) throw Error('Volume changed');
      const image = term.snapshot();
      localStorage.setItem(key, image);
      saved = image;
    } catch {
      canSave = false;
    }
}
function render() {
  const editing = term.phase === 'edit',
    connected = editing || term.phase === 'command';
  el('prompt').textContent = term.prompt;
  el('session').textContent = busy
    ? 'Busy'
    : editing
      ? 'Editing ' + term.editor
      : connected
        ? 'GUEST1 · Connected'
        : 'Login';
  line.type = term.phase === 'password' ? 'password' : 'text';
  line.hidden = editing;
  editor.hidden = !editing;
  button('enter').textContent = editing ? 'Save source' : 'Enter';
  button('enter').disabled = line.disabled = editor.disabled = busy;
  button('abort').hidden = !editing && !term.active;
  button('abort').textContent = editing ? 'Cancel edit' : 'Stop job';
  button('demo').hidden = term.phase !== 'name';
  button('demo').disabled = busy;
  for (const b of document.querySelectorAll<HTMLButtonElement>('#shortcuts button'))
    b.disabled = busy || term.phase !== 'command';
  el('owner').textContent = connected ? 'GUEST1' : '';
  el('directory').textContent = connected
    ? term.director
        .files()
        .map(
          (name) => name.padEnd(10) + (term.director.read(name)[0] === 'S' ? 'SOURCE' : 'OBJECT'),
        )
        .join('\n') || 'No files'
    : 'Log in to view files.';
  el('storage').textContent = canSave
    ? 'Local storage · 16 pages per file'
    : 'Session only. Browser storage unavailable, full or changed in another tab.';
  if (connected && term.last) {
    const j = term.last;
    el('metrics').textContent =
      j.name +
      ' · ' +
      j.status +
      ' · ' +
      j.instructions.toLocaleString('en-GB') +
      ' instructions · ' +
      j.faults +
      ' faults · ' +
      j.waits +
      ' page waits';
  } else el('metrics').textContent = connected ? 'Type HELP to list commands.' : '';
}
async function send(command: string) {
  const phase = term.phase;
  print(term.prompt + ' ' + (phase === 'password' ? '' : command));
  const task = term.line(command);
  if (term.active) render();
  const response = await task;
  if (response) print(response);
  if (
    (phase === 'edit' && term.phase === 'command' && command !== '.CANCEL') ||
    (phase === 'command' && /^(IMP|RENAME|DESTROY)\s/i.test(command.trim()))
  )
    store();
  if (phase === 'command' && term.phase === 'edit') editor.value = term.draft;
}
async function submit(commands: string[]) {
  if (busy) return;
  busy = true;
  line.value = '';
  try {
    render();
    for (const command of commands) await send(command);
  } catch (e) {
    print('? ' + (e instanceof Error ? e.message : String(e)));
    if (term.phase === 'edit') await term.line('.CANCEL');
  } finally {
    busy = false;
    render();
    (term.phase === 'edit' ? editor : line).focus();
  }
}
function enter() {
  if (term.phase === 'edit') {
    const source = editor.value.trimEnd();
    if (source.length >= 16000 || /[^\t\n -~]/.test(source)) {
      print('Use up to 15,999 ASCII characters before the final newline.');
      return;
    }
    const rows = source.split('\n');
    if (rows.some((r) => /^\.(end|cancel)$/i.test(r.trim()))) {
      print('Save source adds .END automatically. Remove .END and .CANCEL lines.');
      return;
    }
    void submit([...rows, '.END']);
  } else void submit([line.value]);
}
line.onkeydown = (e) => {
  if (e.key === 'Enter') enter();
};
editor.onkeydown = (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    enter();
  }
};
button('enter').onclick = enter;
button('abort').onclick = () => {
  if (term.active) term.stop();
  else void submit(['.CANCEL']);
};
for (const b of document.querySelectorAll<HTMLButtonElement>('#shortcuts button'))
  b.onclick = () => void submit([b.textContent!]);
button('demo').onclick = () => {
  const names = term.director.files();
  let i = 1;
  while (names.includes('DEMO' + i) || names.includes('OBJ' + i)) i++;
  void submit([
    'GUEST1',
    'DEMO',
    'NEW DEMO' + i,
    ...images.examples.squares.trimEnd().split('\n'),
    '.END',
    'IMP DEMO' + i + ',OBJ' + i,
    'RUN OBJ' + i,
  ]);
};
print(banner);
render();
line.focus();
