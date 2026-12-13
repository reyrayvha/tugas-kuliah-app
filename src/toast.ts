export interface ToastAction {
  label: string;
  onClick: () => void;
}

const MAX_TOASTS = 3;

/** Menampilkan notifikasi singkat di pojok layar, opsional dengan satu tombol aksi. */
export function showToast(message: string, action?: ToastAction): void {
  const region = document.querySelector<HTMLDivElement>('#toast-region');
  if (!region) return;

  const toast = document.createElement('div');
  toast.className = 'toast';

  const text = document.createElement('span');
  text.textContent = message;
  toast.append(text);

  let timer = 0;
  const dismiss = (): void => {
    window.clearTimeout(timer);
    toast.classList.add('is-leaving');
    window.setTimeout(() => toast.remove(), 180);
  };

  if (action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'toast-action';
    button.textContent = action.label;
    button.addEventListener('click', () => {
      action.onClick();
      dismiss();
    });
    toast.append(button);
  }

  region.append(toast);
  while (region.children.length > MAX_TOASTS) region.firstElementChild?.remove();
  timer = window.setTimeout(dismiss, action ? 6000 : 3000);
}
