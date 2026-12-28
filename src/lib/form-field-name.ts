const LABEL_EXTRAS =
  'input, select, textarea, button, output, small, i, em, svg, .ui-optional, .pt-req, .xp-req, .required';
const CONTROLS =
  'input:not([type="hidden"]):not([type="radio"]), select, textarea, button[aria-haspopup]';
const STEPPER = /^(add|remove|fewer|more)\s+/i;
const NAME_MAX = 60;

function cleaned(text: string | null | undefined): string {
  const name = (text ?? '').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
  return name.length > NAME_MAX ? `${name.slice(0, NAME_MAX - 1)}…` : name;
}

function labelText(label: Element | null | undefined): string {
  if (!label) return '';
  const copy = label.cloneNode(true) as Element;
  copy.querySelectorAll(LABEL_EXTRAS).forEach(extra => extra.remove());
  return cleaned(copy.textContent);
}

function nearbyLabel(field: Element, form: Element): string {
  let area = field.parentElement;
  while (area && form.contains(area)) {
    const label = [...area.querySelectorAll('label')].find(
      item => !item.querySelector('input, select, textarea')
    );
    if (label) return labelText(label);
    if ([...area.querySelectorAll(CONTROLS)].some(item => item !== field)) {
      return '';
    }
    area = area.parentElement;
  }
  return '';
}

function groupLabel(field: Element): string {
  const group = field.closest('[role="radiogroup"], [role="group"], fieldset');
  return (
    cleaned(group?.getAttribute('aria-label')) ||
    labelText(group?.querySelector('legend'))
  );
}

function buttonName(button: HTMLButtonElement, form: Element): string {
  const own =
    cleaned(button.getAttribute('aria-label')) ||
    labelText(button.labels?.[0]);
  if (STEPPER.test(own)) {
    const name = own.replace(STEPPER, '');
    return button.parentElement?.querySelector('output')
      ? name.charAt(0).toUpperCase() + name.slice(1)
      : '';
  }
  if (button.role === 'radio' || button.hasAttribute('aria-pressed')) {
    return groupLabel(button);
  }
  return button.hasAttribute('aria-haspopup')
    ? own || nearbyLabel(button, form)
    : '';
}

export function formFieldName(target: EventTarget, form: Element): string {
  if (!(target instanceof Element) || !form.contains(target)) return '';
  const given = target.closest('[data-form-field]');
  if (given && form.contains(given)) {
    return cleaned(given.getAttribute('data-form-field'));
  }
  const button = target.closest('button');
  if (button) return buttonName(button, form);
  if (
    !(
      target instanceof HTMLInputElement ||
      target instanceof HTMLSelectElement ||
      target instanceof HTMLTextAreaElement
    )
  ) {
    return '';
  }
  if (target.type === 'radio') {
    return groupLabel(target) || nearbyLabel(target, form);
  }
  if (target.type === 'file') return nearbyLabel(target, form) || 'File';
  return (
    cleaned(target.getAttribute('aria-label')) ||
    labelText(target.labels?.[0]) ||
    nearbyLabel(target, form) ||
    cleaned(target.getAttribute('placeholder')) ||
    cleaned(target.name)
  );
}
