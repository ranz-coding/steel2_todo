const { app, BrowserWindow, dialog, ipcMain, Menu, safeStorage } = require('electron');
const { createClient } = require('@supabase/supabase-js');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

let supabase;
let mainWindow;
let recoveryReady = false;
let recoveryError = null;
let changePasswordMenuItem = null;
const appProtocol = 'steel2todo';
const pendingAuthUrls = [];

const hasSingleInstanceLock = app.requestSingleInstanceLock();

if (process.defaultApp && process.argv.length >= 2) {
  app.setAsDefaultProtocolClient(appProtocol, process.execPath, [
    path.resolve(process.argv[1]),
  ]);
} else {
  app.setAsDefaultProtocolClient(appProtocol);
}

function readSupabaseConfig() {
  const envPath = path.join(__dirname, '.env');
  const values = {};
  const acceptedKeys = new Set(['VITE_PROJECT_URL', 'VITE_PUBLISHABLE_KEY']);

  for (const line of fs.readFileSync(envPath, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || !acceptedKeys.has(match[1])) {
      continue;
    }

    let value = match[2];
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    values[match[1]] = value;
  }

  const url = process.env.VITE_PROJECT_URL || values.VITE_PROJECT_URL;
  const key = process.env.VITE_PUBLISHABLE_KEY || values.VITE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error('Isi VITE_PROJECT_URL dan VITE_PUBLISHABLE_KEY di file .env.');
  }

  return { url, key };
}

async function createEncryptedSessionStorage() {
  if (!(await safeStorage.isAsyncEncryptionAvailable())) {
    throw new Error('Enkripsi penyimpanan sesi tidak tersedia pada perangkat ini.');
  }

  const storageDirectory = path.join(app.getPath('userData'), 'supabase-auth');
  fs.mkdirSync(storageDirectory, { recursive: true });

  function getStoragePath(key) {
    const fileName = `${crypto.createHash('sha256').update(key).digest('hex')}.enc`;
    return path.join(storageDirectory, fileName);
  }

  return {
    async getItem(key) {
      const filePath = getStoragePath(key);
      if (!fs.existsSync(filePath)) {
        return null;
      }

      const { result, shouldReEncrypt } = await safeStorage.decryptStringAsync(
        fs.readFileSync(filePath),
      );
      if (shouldReEncrypt) {
        const temporaryPath = `${filePath}.tmp`;
        const encryptedValue = await safeStorage.encryptStringAsync(result);
        fs.writeFileSync(temporaryPath, encryptedValue);
        fs.renameSync(temporaryPath, filePath);
      }
      return result;
    },
    async setItem(key, value) {
      const filePath = getStoragePath(key);
      const temporaryPath = `${filePath}.tmp`;
      const encryptedValue = await safeStorage.encryptStringAsync(value);
      fs.writeFileSync(temporaryPath, encryptedValue);
      fs.renameSync(temporaryPath, filePath);
    },
    async removeItem(key) {
      const filePath = getStoragePath(key);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    },
  };
}

async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw error;
  }
  return data.session;
}

async function getProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, role')
    .eq('id', userId)
    .single();

  if (error) {
    throw error;
  }
  return data;
}

function getLocalDate() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function isValidDateOnly(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
}

function getPageCursor(input) {
  if (input == null) {
    return null;
  }

  const createdAt = String(input.createdAt || '');
  const id = String(input.id || '');
  const validTimestamp =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(createdAt);
  const validId = /^[a-z0-9_-]{1,80}$/i.test(id);

  if (!validTimestamp || !validId) {
    throw new Error('Cursor pagination tidak valid. Muat ulang daftar.');
  }

  return { createdAt, id };
}

function getCursorFilter(cursor, timestampColumn) {
  return `${timestampColumn}.lt.${cursor.createdAt},and(${timestampColumn}.eq.${cursor.createdAt},id.lt.${cursor.id})`;
}

function getPageSize(input) {
  const pageSize = Number(input?.pageSize || 20);
  if (!Number.isInteger(pageSize) || pageSize < 1) {
    throw new Error('Ukuran halaman tidak valid.');
  }
  return Math.min(pageSize, 50);
}

function canManageTodos(profile) {
  return profile.role === 'manager' || profile.role === 'supervisor';
}

function normalizeShopName(input) {
  const name = String(input || '').trim();
  if (!name || name.length > 120) {
    throw new Error('Nama shop wajib diisi dan maksimal 120 karakter.');
  }
  return name;
}

function isValidUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function registerIpcHandlers() {
  async function invokeFunction(name, body) {
    const { data, error } = await supabase.functions.invoke(name, { body });
    if (!error) {
      return data;
    }

    let response;
    if (error.context && typeof error.context.json === 'function') {
      try {
        response = await error.context.json();
      } catch {
        response = undefined;
      }
    }

    if (error.context?.status === 404) {
      throw new Error(
        `Edge Function "${name}" tidak ditemukan di project Supabase. Deploy function tersebut ke project yang sama dengan aplikasi.`,
      );
    }
    if (typeof response?.error === 'string') {
      throw new Error(response.error);
    }
    if (typeof response?.message === 'string') {
      throw new Error(response.message);
    }

    throw error;
  }

  async function manageUsers(input) {
    const session = await getSession();
    if (!session) {
      throw new Error('Silakan login kembali.');
    }
    return invokeFunction('manage-user', input);
  }

  ipcMain.handle('auth:sign-in-with-nik', async (_event, credentials) => {
    const nik = String(credentials?.nik || '').trim().toUpperCase();
    const password = String(credentials?.password || '');
    if (!nik || !password) {
      throw new Error('NIK dan password wajib diisi.');
    }

    const session = await invokeFunction('sign-in-with-nik', { nik, password });
    if (!session?.access_token || !session?.refresh_token) {
      throw new Error('Respons login tidak valid. Silakan coba kembali.');
    }

    const { data, error } = await supabase.auth.setSession({
      access_token: session.access_token,
      refresh_token: session.refresh_token,
    });
    if (error) {
      throw error;
    }
    if (!data.session || !data.user) {
      throw new Error('Supabase tidak mengembalikan sesi aktif. Periksa masa berlaku token lalu coba login kembali.');
    }
    const activeSession = await getSession();
    if (!activeSession || activeSession.user.id !== data.user.id) {
      throw new Error('Supabase menerima login, tetapi sesi tidak tersimpan di aplikasi. Tutup semua jendela aplikasi, buka kembali, lalu coba login.');
    }

    recoveryReady = false;
    recoveryError = null;
    return { signedIn: true };
  });

  ipcMain.handle('users:create', async (_event, input) => {
    const session = await getSession();
    if (!session) {
      throw new Error('Silakan login kembali.');
    }

    const result = await invokeFunction('create-user', input);
    if (!result?.created) {
      throw new Error('User tidak berhasil dibuat.');
    }
    return result;
  });

  ipcMain.handle('users:list', async () => {
    const result = await manageUsers({ action: 'list' });
    if (!Array.isArray(result?.users)) {
      throw new Error('Daftar user tidak berhasil dimuat.');
    }
    return result;
  });

  ipcMain.handle('users:update', async (_event, input) => {
    const result = await manageUsers({ ...input, action: 'update' });
    if (!result?.updated) {
      throw new Error('Informasi user tidak berhasil diperbarui.');
    }
    return result;
  });

  ipcMain.handle('users:delete', async (_event, userId) => {
    const result = await manageUsers({ action: 'delete', userId });
    if (!result?.deleted) {
      throw new Error('User tidak berhasil dihapus.');
    }
    return result;
  });

  ipcMain.handle('shops:create', async (_event, input) => {
    const session = await getSession();
    if (!session) {
      throw new Error('Silakan login kembali.');
    }

    const profile = await getProfile(session.user.id);
    if (!canManageTodos(profile)) {
      throw new Error('Hanya manager atau supervisor yang dapat mengelola shop.');
    }

    const name = normalizeShopName(input?.name);
    const { data, error } = await supabase
      .from('shops')
      .insert({ name })
      .select('id, name, created_at')
      .single();
    if (error?.code === '23505') {
      throw new Error('Nama shop tersebut sudah terdaftar.');
    }
    if (error) {
      throw error;
    }
    return { shop: data };
  });

  ipcMain.handle('shops:update', async (_event, input) => {
    const session = await getSession();
    if (!session) {
      throw new Error('Silakan login kembali.');
    }

    const profile = await getProfile(session.user.id);
    if (!canManageTodos(profile)) {
      throw new Error('Hanya manager atau supervisor yang dapat mengelola shop.');
    }

    const shopId = String(input?.shopId || '');
    if (!isValidUuid(shopId)) {
      throw new Error('Shop yang dipilih tidak valid.');
    }

    const name = normalizeShopName(input?.name);
    const { data, error } = await supabase
      .from('shops')
      .update({ name })
      .eq('id', shopId)
      .select('id, name, created_at')
      .maybeSingle();
    if (error?.code === '23505') {
      throw new Error('Nama shop tersebut sudah terdaftar.');
    }
    if (error) {
      throw error;
    }
    if (!data) {
      throw new Error('Shop tidak ditemukan atau tidak dapat diperbarui.');
    }
    return { shop: data };
  });

  ipcMain.handle('window:exit-fullscreen', () => {
    if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isFullScreen()) {
      mainWindow.setFullScreen(false);
    }
    return { fullScreen: false };
  });

  ipcMain.handle('auth:sign-out', async () => {
    const { error } = await supabase.auth.signOut({ scope: 'global' });
    if (error) {
      throw error;
    }
    return { signedOut: true };
  });

  ipcMain.handle('auth:request-password-reset', async (_event, emailInput) => {
    const email = String(emailInput || '').trim();
    if (!email) {
      throw new Error('Masukkan email akun Anda.');
    }

    recoveryError = null;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${appProtocol}://auth/reset-password`,
    });

    if (error) {
      throw error;
    }
    return { requested: true };
  });

  ipcMain.handle('auth:update-recovered-password', async (_event, passwordInput) => {
    const password = String(passwordInput || '');
    if (!recoveryReady) {
      throw new Error('Buka tautan reset password dari email terlebih dahulu.');
    }
    if (password.length < 8) {
      throw new Error('Password baru harus minimal 8 karakter.');
    }

    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      throw error;
    }

    recoveryReady = false;
    recoveryError = null;
    setChangePasswordMenuEnabled(await getSession());
    return { updated: true };
  });

  ipcMain.handle('auth:update-password', async (_event, passwordInput) => {
    if (recoveryReady) {
      throw new Error('Gunakan formulir reset password untuk sesi pemulihan ini.');
    }

    const session = await getSession();
    if (!session) {
      throw new Error('Silakan login untuk mengganti password.');
    }

    const password = String(passwordInput || '');
    if (password.length < 8 || password.length > 72) {
      throw new Error('Password baru harus terdiri dari 8 sampai 72 karakter.');
    }

    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      throw error;
    }
    return { updated: true };
  });

  ipcMain.handle('app:get-state', async () => {
    if (recoveryReady) {
      return {
        user: null,
        profile: null,
        todos: [],
        staff: [],
        shops: [],
        passwordRecovery: recoveryReady,
        recoveryError,
      };
    }

    const session = await getSession();
    if (!session) {
      return {
        user: null,
        profile: null,
        todos: [],
        staff: [],
        shops: [],
        passwordRecovery: false,
        recoveryError,
      };
    }

    const profile = await getProfile(session.user.id);
    const { data: todos, error: todosError } = await supabase
      .from('todos')
      .select(
        'id, title, description, created_by, assigned_to, shop_id, status, original_due_date, recovery_date, actual_date, created_at',
      )
      .order('created_at', { ascending: false });

    if (todosError) {
      throw todosError;
    }

    const { data: shops, error: shopsError } = await supabase
      .from('shops')
      .select('id, name, created_at')
      .order('name');

    if (shopsError) {
      throw shopsError;
    }

    let staff = [];
    if (profile.role === 'manager' || profile.role === 'supervisor') {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, role')
        .eq('role', 'staff')
        .order('full_name');

      if (error) {
        throw error;
      }
      staff = data;
    }

    return {
      user: { id: session.user.id, email: session.user.email },
      profile,
      todos,
      staff,
      shops,
      passwordRecovery: false,
      recoveryError: null,
    };
  });

  ipcMain.handle('todos:get-page', async (_event, input) => {
    const session = await getSession();
    if (!session) {
      throw new Error('Silakan login kembali.');
    }

    const profile = await getProfile(session.user.id);
    const canManage = canManageTodos(profile);
    const statusFilter = String(input?.statusFilter || 'last-year');
    const allowedFilters = new Set(['last-year', 'close', 'open', 'open-delay']);
    if (!allowedFilters.has(statusFilter)) {
      throw new Error('Filter status todo tidak valid.');
    }

    const dueDateFrom = String(input?.dueDateFrom || '');
    const dueDateTo = String(input?.dueDateTo || '');
    if (
      (dueDateFrom && !isValidDateOnly(dueDateFrom)) ||
      (dueDateTo && !isValidDateOnly(dueDateTo))
    ) {
      throw new Error('Filter due date tidak valid.');
    }
    if (dueDateFrom && dueDateTo && dueDateFrom > dueDateTo) {
      throw new Error('Tanggal awal tidak boleh melewati tanggal akhir.');
    }

    const requestedAssignee = String(input?.assignedTo || 'all');
    const assignedTo = canManage && requestedAssignee !== 'all'
      ? requestedAssignee
      : canManage
      ? null
      : session.user.id;
    if (
      canManage &&
      assignedTo &&
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(assignedTo)
    ) {
      throw new Error('Filter penanggung jawab tidak valid.');
    }

    const requestedShopId = String(input?.shopId || 'all');
    const shopId = requestedShopId === 'all' ? null : requestedShopId;
    if (shopId && !isValidUuid(shopId)) {
      throw new Error('Filter shop tidak valid.');
    }

    const cursor = getPageCursor(input?.cursor);
    const pageSize = getPageSize(input);
    const today = getLocalDate();
    let query = supabase
      .from('todos')
      .select(
        'id, title, description, created_by, assigned_to, shop_id, status, original_due_date, recovery_date, actual_date, created_at',
      );

    if (assignedTo) {
      query = query.eq('assigned_to', assignedTo);
    }
    if (shopId) {
      query = query.eq('shop_id', shopId);
    }

    if (statusFilter === 'close') {
      query = query.eq('status', 'done');
    } else if (statusFilter === 'open' || statusFilter === 'open-delay') {
      query = query.in('status', ['open', 'in_progress']);
      const operator = statusFilter === 'open' ? 'gte' : 'lt';
      query = query.or(
        `recovery_date.${operator}.${today},and(recovery_date.is.null,original_due_date.${operator}.${today})`,
      );
    } else if (statusFilter === 'last-year') {
      const oneYearAgo = new Date();
      oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
      query = query.gte('created_at', oneYearAgo.toISOString());
    }

    if (dueDateFrom) {
      query = query.or(
        `recovery_date.gte.${dueDateFrom},and(recovery_date.is.null,original_due_date.gte.${dueDateFrom})`,
      );
    }
    if (dueDateTo) {
      query = query.or(
        `recovery_date.lte.${dueDateTo},and(recovery_date.is.null,original_due_date.lte.${dueDateTo})`,
      );
    }

    if (cursor) {
      query = query.or(getCursorFilter(cursor, 'created_at'));
    }

    const { data, error } = await query
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(pageSize + 1);

    if (error) {
      throw error;
    }

    const hasNext = data.length > pageSize;
    const todos = hasNext ? data.slice(0, pageSize) : data;
    const lastTodo = todos[todos.length - 1];
    return {
      todos,
      hasNext,
      nextCursor: hasNext && lastTodo
        ? { createdAt: lastTodo.created_at, id: lastTodo.id }
        : null,
    };
  });

  ipcMain.handle('logs:get-page', async (_event, input) => {
    const session = await getSession();
    if (!session) {
      throw new Error('Silakan login kembali.');
    }

    const profile = await getProfile(session.user.id);
    const cursor = getPageCursor(input?.cursor);
    const pageSize = getPageSize(input);
    let query = supabase
      .from('todo_due_date_logs')
      .select(
        'id, todo_id, original_due_date, previous_due_date, revised_due_date, changed_by_name, reason, changed_at, todos!inner(title, assigned_to)',
      );

    if (!canManageTodos(profile)) {
      query = query.eq('todos.assigned_to', session.user.id);
    }
    if (cursor) {
      query = query.or(getCursorFilter(cursor, 'changed_at'));
    }

    const { data, error } = await query
      .order('changed_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(pageSize + 1);

    if (error) {
      throw error;
    }

    const hasNext = data.length > pageSize;
    const pageLogs = hasNext ? data.slice(0, pageSize) : data;
    const logs = pageLogs.map(({ todos, ...log }) => ({
      ...log,
      todo_title: todos?.title || 'Todo',
    }));
    const lastLog = pageLogs[pageLogs.length - 1];
    return {
      logs,
      hasNext,
      nextCursor: hasNext && lastLog
        ? { createdAt: lastLog.changed_at, id: lastLog.id }
        : null,
    };
  });

  ipcMain.handle('todos:create', async (_event, input) => {
    const session = await getSession();
    if (!session) {
      throw new Error('Silakan login kembali.');
    }

    const profile = await getProfile(session.user.id);
    const title = String(input?.title || '').trim();
    const originalDueDate = String(input?.originalDueDate || '');
    const description = String(input?.description || '').trim();
    const shopId = String(input?.shopId || '');

    if (!title || !originalDueDate) {
      throw new Error('Judul dan original due date wajib diisi.');
    }
    if (!isValidUuid(shopId)) {
      throw new Error('Pilih shop untuk todo ini.');
    }

    const isManager = profile.role === 'manager' || profile.role === 'supervisor';
    const assignedTo = isManager
      ? String(input?.assignedTo || '')
      : session.user.id;

    if (!assignedTo) {
      throw new Error('Pilih staff yang akan menerima todo.');
    }

    const { error } = await supabase.from('todos').insert({
      title,
      description: description || null,
      created_by: session.user.id,
      assigned_to: assignedTo,
      shop_id: shopId,
      original_due_date: originalDueDate,
    });

    if (error) {
      throw error;
    }
    return { created: true };
  });

  ipcMain.handle('todos:update-status', async (_event, input) => {
    const todoId = String(input?.todoId || '');
    const status = String(input?.status || '');
    if (!todoId || !['open', 'done'].includes(status)) {
      throw new Error('Perubahan status tidak valid.');
    }

    const session = await getSession();
    if (!session) {
      throw new Error('Silakan login kembali.');
    }

    const profile = await getProfile(session.user.id);
    const { data: todo, error: todoError } = await supabase
      .from('todos')
      .select('id, assigned_to, status')
      .eq('id', todoId)
      .single();

    if (todoError) {
      throw todoError;
    }
    if (todo.assigned_to !== session.user.id && !canManageTodos(profile)) {
      throw new Error('Hanya PIC terkait, supervisor, atau manager yang dapat mengubah status.');
    }
    if (status === 'done' && !['open', 'in_progress'].includes(todo.status)) {
      throw new Error('Hanya todo yang masih terbuka yang dapat ditandai selesai.');
    }
    if (status === 'open' && todo.status !== 'done') {
      throw new Error('Hanya todo yang selesai yang dapat dibuka kembali.');
    }

    const { error } = await supabase
      .from('todos')
      .update({
        status,
        actual_date: status === 'done' ? getLocalDate() : null,
      })
      .eq('id', todoId)
      .eq('status', todo.status)
      .select('id')
      .single();

    if (error) {
      throw error;
    }
    return { updated: true };
  });

  ipcMain.handle('todos:revise-due-date', async (_event, input) => {
    const todoId = String(input?.todoId || '');
    const reason = String(input?.reason || '').trim();
    const newRecoveryDate = input?.newRecoveryDate
      ? String(input.newRecoveryDate)
      : null;

    if (!todoId || !reason) {
      throw new Error('Todo dan alasan revisi wajib diisi.');
    }
    if (newRecoveryDate && !isValidDateOnly(newRecoveryDate)) {
      throw new Error('Recovery date harus menggunakan tanggal yang valid.');
    }

    const session = await getSession();
    if (!session) {
      throw new Error('Silakan login kembali.');
    }
    const profile = await getProfile(session.user.id);
    const { data: todo, error: todoError } = await supabase
      .from('todos')
      .select('id, assigned_to, status')
      .eq('id', todoId)
      .single();

    if (todoError) {
      throw todoError;
    }
    if (todo.assigned_to !== session.user.id && !canManageTodos(profile)) {
      throw new Error('Hanya PIC terkait, supervisor, atau manager yang dapat merevisi due date.');
    }
    const { error } = await supabase.rpc('revise_todo_due_date', {
      p_todo_id: todoId,
      p_new_recovery_date: newRecoveryDate,
      p_reason: reason,
    });

    if (error) {
      throw error;
    }
    return { revised: true };
  });

}

function setChangePasswordMenuEnabled(session) {
  if (changePasswordMenuItem) {
    changePasswordMenuItem.enabled = Boolean(session) && !recoveryReady;
  }
}

function createApplicationMenu() {
  const menu = Menu.buildFromTemplate([
    {
      label: 'File',
      submenu: [
        { role: 'close' },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        {
          id: 'change-active-password',
          label: 'Ganti password',
          enabled: false,
          click: async () => {
            try {
              const session = await getSession();
              if (!session || recoveryReady) {
                return;
              }
              if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send('auth:show-change-password');
              }
            } catch (error) {
              if (mainWindow && !mainWindow.isDestroyed()) {
                dialog.showErrorBox('Ganti password', error.message);
              }
            }
          },
        },
        { type: 'separator' },
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'delete' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'close' },
      ],
    },
  ]);
  Menu.setApplicationMenu(menu);
  changePasswordMenuItem = menu.getMenuItemById('change-active-password');
}

async function handleAuthCallback(rawUrl) {
  try {
    const callbackUrl = new URL(rawUrl);
    if (
      callbackUrl.protocol !== `${appProtocol}:` ||
      callbackUrl.hostname !== 'auth' ||
      callbackUrl.pathname !== '/reset-password'
    ) {
      return;
    }

    const code = callbackUrl.searchParams.get('code');
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        throw error;
      }
    } else {
      const hashParams = new URLSearchParams(callbackUrl.hash.slice(1));
      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');
      if (!accessToken || !refreshToken) {
        throw new Error('Tautan reset tidak valid atau sudah kedaluwarsa.');
      }

      const { error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
      if (error) {
        throw error;
      }
    }

    recoveryReady = true;
    recoveryError = null;
    setChangePasswordMenuEnabled(null);
  } catch (error) {
    recoveryReady = false;
    recoveryError = error.message;
  }

  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('auth:recovery-state-changed');
  }
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 850,
    minHeight: 640,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow = window;
  window.on('enter-full-screen', () => {
    window.webContents.send('window:fullscreen-changed', true);
  });
  window.on('leave-full-screen', () => {
    window.webContents.send('window:fullscreen-changed', false);
  });
  window.on('closed', () => {
    if (mainWindow === window) {
      mainWindow = null;
    }
  });
  window.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') {
      return;
    }
    if (input.key === 'F11') {
      event.preventDefault();
      window.setFullScreen(!window.isFullScreen());
    } else if (input.key === 'Escape' && window.isFullScreen()) {
      event.preventDefault();
      window.setFullScreen(false);
    }
  });
  window.webContents.once('did-finish-load', () => {
    window.webContents.send('window:fullscreen-changed', window.isFullScreen());
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.loadFile(path.join(__dirname, 'renderer.html'));
}

if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', (_event, commandLine) => {
    const callbackUrl = commandLine.find((argument) =>
      argument.startsWith(`${appProtocol}://`),
    );
    if (callbackUrl) {
      if (supabase) {
        handleAuthCallback(callbackUrl);
      } else {
        pendingAuthUrls.push(callbackUrl);
      }
    }

    if (mainWindow) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.focus();
    }
  });

  app.on('open-url', (event, callbackUrl) => {
    event.preventDefault();
    if (supabase) {
      handleAuthCallback(callbackUrl);
    } else {
      pendingAuthUrls.push(callbackUrl);
    }
  });

  const initialAuthUrl = process.argv.find((argument) =>
    argument.startsWith(`${appProtocol}://`),
  );
  if (initialAuthUrl) {
    pendingAuthUrls.push(initialAuthUrl);
  }

  app.whenReady()
    .then(async () => {
      const { url, key } = readSupabaseConfig();
      supabase = createClient(url, key, {
        auth: {
          autoRefreshToken: true,
          detectSessionInUrl: false,
          flowType: 'pkce',
          persistSession: true,
          storage: await createEncryptedSessionStorage(),
        },
      });

      createApplicationMenu();
      supabase.auth.onAuthStateChange((_event, session) => {
        setChangePasswordMenuEnabled(session);
      });
      registerIpcHandlers();
      createWindow();
      for (const callbackUrl of pendingAuthUrls.splice(0)) {
        handleAuthCallback(callbackUrl);
      }

      app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
          createWindow();
        }
      });
    })
    .catch((error) => {
      dialog.showErrorBox('Steel2 Todo tidak dapat dijalankan', error.message);
      app.quit();
    });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
