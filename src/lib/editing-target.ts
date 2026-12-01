export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const el = target.closest('input, textarea, select, [contenteditable]');
  if (!el) return false;
  if (el instanceof HTMLInputElement) {
    const type = el.type.toLowerCase();
    if (type === 'button' || type === 'submit' || type === 'checkbox' || type === 'radio') return false;
  }
  return true;
}

export function isProseMirrorRoot(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && Boolean(target.closest('.ProseMirror'));
}