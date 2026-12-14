const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('todoApp', {
  signInWithNik: (credentials) => ipcRenderer.invoke('auth:sign-in-with-nik', credentials),
  signOut: () => ipcRenderer.invoke('auth:sign-out'),
  requestPasswordReset: (email) =>
    ipcRenderer.invoke('auth:request-password-reset', email),
  updateRecoveredPassword: (password) =>
    ipcRenderer.invoke('auth:update-recovered-password', password),
  updatePassword: (password) => ipcRenderer.invoke('auth:update-password', password),
  getState: () => ipcRenderer.invoke('app:get-state'),
  createUser: (input) => ipcRenderer.invoke('users:create', input),
  getUsers: () => ipcRenderer.invoke('users:list'),
  updateUser: (input) => ipcRenderer.invoke('users:update', input),
  deleteUser: (userId) => ipcRenderer.invoke('users:delete', userId),
  createShop: (input) => ipcRenderer.invoke('shops:create', input),
  updateShop: (input) => ipcRenderer.invoke('shops:update', input),
  getTodosPage: (input) => ipcRenderer.invoke('todos:get-page', input),
  getLogsPage: (input) => ipcRenderer.invoke('logs:get-page', input),
  exitFullScreen: () => ipcRenderer.invoke('window:exit-fullscreen'),
  createTodo: (input) => ipcRenderer.invoke('todos:create', input),
  updateTodoStatus: (input) => ipcRenderer.invoke('todos:update-status', input),
  reviseDueDate: (input) => ipcRenderer.invoke('todos:revise-due-date', input),
  onRecoveryStateChanged: (callback) => {
    const listener = () => callback();
    ipcRenderer.on('auth:recovery-state-changed', listener);
    return () => ipcRenderer.removeListener('auth:recovery-state-changed', listener);
  },
  onChangePasswordRequested: (callback) => {
    const listener = () => callback();
    ipcRenderer.on('auth:show-change-password', listener);
    return () => ipcRenderer.removeListener('auth:show-change-password', listener);
  },
  onFullScreenChanged: (callback) => {
    const listener = (_event, isFullScreen) => callback(Boolean(isFullScreen));
    ipcRenderer.on('window:fullscreen-changed', listener);
    return () => ipcRenderer.removeListener('window:fullscreen-changed', listener);
  },
});
