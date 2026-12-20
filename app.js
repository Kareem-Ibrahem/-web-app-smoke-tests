'use strict';

const $ = id => document.getElementById(id);
let displayName = '';

function validate(input, error, message) {
  $(error).textContent = message;
  if (message) {
    $(input).setAttribute('aria-invalid', 'true');
    $(input).focus();
  } else {
    $(input).removeAttribute('aria-invalid');
  }
}

$('join').addEventListener('submit', event => {
  event.preventDefault();
  const name = $('name').value.trim();
  if (!name) return validate('name', 'join-error', 'Enter a display name.');
  validate('name', 'join-error', '');
  displayName = name;
  $('identity').textContent = 'Joined as ' + displayName;
  $('welcome').hidden = true;
  $('chat').hidden = false;
  $('message').focus();
});

$('composer').addEventListener('submit', event => {
  event.preventDefault();
  if (!displayName) return;
  const message = $('message').value.trim();
  if (!message) return validate('message', 'message-error', 'Enter a message.');
  validate('message', 'message-error', '');
  const item = document.createElement('li');
  item.textContent = displayName + ': ' + message;
  $('messages').appendChild(item);
  $('composer').reset();
  $('message').focus();
});

$('leave').addEventListener('click', () => {
  displayName = '';
  $('identity').textContent = '';
  $('messages').replaceChildren();
  $('composer').reset();
  $('join').reset();
  validate('message', 'message-error', '');
  $('chat').hidden = true;
  $('welcome').hidden = false;
  $('name').focus();
});

for (const [field, error] of [['name','join-error'], ['message','message-error']]) {
  $(field).addEventListener('input', () => validate(field, error, ''));
}
