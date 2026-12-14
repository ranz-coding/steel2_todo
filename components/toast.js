window.Steel2Todo = window.Steel2Todo || {};

window.Steel2Todo.toast = {
  show(message) {
    const region = document.querySelector('#toast-region');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.textContent = message;
    region.append(toast);
    window.setTimeout(() => toast.remove(), 4000);
  },
};
