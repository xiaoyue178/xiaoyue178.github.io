(() => {
  if (document.documentElement.dataset.textEditor !== 'enabled') return;
  const fields = new Map(
    Array.from(document.querySelectorAll('[data-edit-id]'), element => [element.dataset.editId, element])
  );
  const bar = document.createElement('aside');
  bar.className = 'editor-bar';
  bar.setAttribute('aria-label', '网页文字编辑');
  bar.innerHTML = `
    <span class="editor-status" role="status" aria-live="polite"></span>
    <button type="button" class="primary" data-action="edit">编辑文字</button>
    <button type="button" class="primary" data-action="save" hidden>保存文字</button>
    <button type="button" data-action="cancel" hidden>撤销未保存</button>
    <button type="button" data-action="done" hidden>完成</button>
  `;
  document.body.append(bar);
  const status = bar.querySelector('.editor-status');
  const edit = bar.querySelector('[data-action="edit"]');
  const save = bar.querySelector('[data-action="save"]');
  const cancel = bar.querySelector('[data-action="cancel"]');
  const done = bar.querySelector('[data-action="done"]');
  let baseline = new Map();
  let revision;
  let editing = false;
  let busy = false;

  function changes() {
    const values = {};
    fields.forEach((element, key) => {
      const text = element.innerText.replace(/\r/g, '');
      if (text !== baseline.get(key)) values[key] = text;
    });
    return values;
  }
  function pending() {
    return editing && Object.keys(changes()).length > 0;
  }
  function update() {
    const count = editing ? Object.keys(changes()).length : 0;
    save.disabled = busy || count === 0;
    cancel.disabled = busy || count === 0;
    done.disabled = busy;
    edit.disabled = busy;
    status.textContent = editing
      ? (count ? count + '处文字待保存' : '点击页面文字即可修改')
      : '';
  }
  function setEditing(enabled) {
    editing = enabled;
    document.body.classList.toggle('text-editing', enabled);
    edit.hidden = enabled;
    save.hidden = cancel.hidden = done.hidden = !enabled;
    fields.forEach(element => {
      if (enabled) {
        element.setAttribute('contenteditable', 'plaintext-only');
        element.setAttribute('spellcheck', 'false');
      } else {
        element.removeAttribute('contenteditable');
        element.removeAttribute('spellcheck');
      }
    });
    update();
  }
  async function begin() {
    if (location.protocol === 'file:') {
      status.textContent = '请从 http://127.0.0.1:8427 打开作品集进行保存。';
      return;
    }
    busy = true;
    edit.disabled = true;
    try {
      const response = await fetch('/__editor/state', {cache: 'no-store'});
      if (!response.ok) throw new Error('请启动作品集目录中的 serve.py 后再编辑。');
      const state = await response.json();
      fields.forEach((element, key) => {
        if (!(key in state.texts)) throw new Error('页面结构有更新，请刷新后再编辑。');
      });
      revision = state.revision;
      baseline = new Map();
      fields.forEach((element, key) => {
        element.textContent = state.texts[key];
        baseline.set(key, state.texts[key]);
      });
      busy = false;
      setEditing(true);
    } catch (error) {
      busy = false;
      edit.disabled = false;
      status.textContent = error.message || '暂时无法打开文字编辑，请重试。';
    }
  }
  async function persist() {
    const values = changes();
    if (Object.keys(values).length === 0) return true;
    busy = true;
    update();
    status.textContent = '正在保存到本地网页…';
    try {
      const response = await fetch('/__editor/save', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({revision, changes: values}),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message);
      revision = result.revision;
      Object.entries(values).forEach(([key, text]) => baseline.set(key, text));
      busy = false;
      update();
      status.textContent = '已保存到本地网页';
      return true;
    } catch (error) {
      busy = false;
      update();
      status.textContent = error.message || '保存失败，当前修改仍保留在页面中。';
      return false;
    }
  }
  edit.addEventListener('click', begin);
  save.addEventListener('click', persist);
  cancel.addEventListener('click', () => {
    baseline.forEach((text, key) => { fields.get(key).textContent = text; });
    update();
  });
  done.addEventListener('click', async () => {
    if (pending() && !(await persist())) return;
    setEditing(false);
    edit.focus();
  });
  document.addEventListener('input', event => {
    if (editing && event.target.closest('[data-edit-id]')) update();
  });
  // While editing, selecting text inside a link or button should keep focus in the text.
  for (const type of ['pointerdown', 'pointerup', 'click']) {
    document.addEventListener(type, event => {
      if (!editing || !event.target.closest('[data-edit-id]')) return;
      event.stopImmediatePropagation();
      if (type === 'click') event.preventDefault();
    }, true);
  }
  document.addEventListener('keydown', async event => {
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 's' || !editing) return;
    event.preventDefault();
    if (!busy) await persist();
  });
  window.addEventListener('beforeunload', event => {
    if (pending()) {
      event.preventDefault();
      event.returnValue = '';
    }
  });
})();
