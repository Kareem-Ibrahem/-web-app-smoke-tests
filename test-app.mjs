import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';

const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');

function fixture() {
  const elements = Object.fromEntries([
    'join','composer','leave','name','message','join-error',
    'message-error','identity','welcome','chat','messages',
  ].map(id => [id, {
    value: '', textContent: '', hidden: id === 'chat', children: [],
    attributes: new Map(), events: new Map(),
    addEventListener(name, callback) { this.events.set(name, callback); },
    setAttribute(name, val) { this.attributes.set(name, val); },
    removeAttribute(name) { this.attributes.delete(name); },
    appendChild(child) { this.children.push(child); },
    replaceChildren() { this.children.length = 0; },
    focus() { document.activeElement = this; },
  }]));
  const document = {
    getElementById: id => elements[id],
    createElement: tag => ({ tag, textContent: '' }),
  };
  elements.join.reset = () => { elements.name.value = ''; };
  elements.composer.reset = () => { elements.message.value = ''; };
  runInNewContext(app, { document });
  const click = (id, kind = 'submit') => elements[id].events.get(kind)({preventDefault() {}});
  const join = name => { elements.name.value = name; click('join'); };
  const submit = text => { elements.message.value = text; click('composer'); };
  return { elements, document, click, join, submit };
}

test('rejects whitespace-only display name without entering room', () => {
  const { elements: e, join } = fixture();
  join('   ');
  assert.equal(e['join-error'].textContent, 'Enter a display name.');
  assert.equal(e.chat.hidden, true);
});

test('accepts a trimmed name and focuses the composer', () => {
  const { elements: e, document, join } = fixture();
  join('  Alex  ');
  assert.equal(e.identity.textContent, 'Joined as Alex');
  assert.equal(e.welcome.hidden, true);
  assert.equal(e.chat.hidden, false);
  assert.equal(document.activeElement, e.message);
});

test('appends a plain text message and clears the composer', () => {
  const { elements: e, join, submit } = fixture();
  join('Alex');
  submit('  Hello team  ');
  assert.equal(e.messages.children[0].textContent, 'Alex: Hello team');
  assert.equal(e.message.value, '');
});

test('rejects blank message, then clears the error after a valid retry', () => {
  const { elements: e, join, submit } = fixture();
  join('Alex');
  submit('   ');
  assert.equal(e.messages.children.length, 0);
  assert.equal(e.message.attributes.get('aria-invalid'), 'true');
  submit('Second try');
  assert.equal(e.messages.children.length, 1);
  assert.equal(e['message-error'].textContent, '');
  assert.equal(e.message.attributes.has('aria-invalid'), false);
});

test('leaving clears state before the next simulated sign-in', () => {
  const { elements: e, join, submit, click } = fixture();
  join('Alex');
  submit('Old conversation');
  click('leave', 'click');
  assert.equal(e.messages.children.length, 0);
  assert.equal(e.identity.textContent, '');
  assert.equal(e.chat.hidden, true);
  assert.equal(e.welcome.hidden, false);
  join('Sam');
  submit('New conversation');
  assert.equal(e.messages.children.length, 1);
  assert.equal(e.messages.children[0].textContent, 'Sam: New conversation');
});
