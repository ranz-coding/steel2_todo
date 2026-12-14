window.Steel2Todo = window.Steel2Todo || {};

window.Steel2Todo.loading = (() => {
  let activeRequests = 0;
  const overlay = document.querySelector('#loading-overlay');
  const message = document.querySelector('#loading-message');

  return {
    async run(operation, loadingMessage = 'Memproses permintaan...') {
      activeRequests += 1;
      message.textContent = loadingMessage;
      overlay.classList.remove('hidden');

      try {
        return await operation();
      } finally {
        activeRequests -= 1;
        if (activeRequests === 0) {
          overlay.classList.add('hidden');
        }
      }
    },
  };
})();
