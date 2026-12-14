import { App } from '@capacitor/app';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = __SUPABASE_URL__;
const publishableKey = __SUPABASE_PUBLISHABLE_KEY__;
const appProtocol = 'steel2todo';
const recoveryListeners = new Set();
const passwordChangeListeners = new Set();
let recoveryReady = false;
let recoveryError = null;

const supabase = createClient(supabaseUrl, publishableKey, {
  auth: {
    autoRefreshToken: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
    persistSession: true,
  },
});

function emit(listeners, ...args) {
  for (const listener of listeners) {
    listener(...args);
  }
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
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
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

function isValidUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function normalizeShopName(input) {
  const name = String(input || '').trim();
  if (!name || name.length > 120) {
    throw new Error('Nama shop wajib diisi dan maksimal 120 karakter.');
  }
  return name;
}

function safeNetworkDiagnosticText(value) {
  return String(value || '')
    .replace(/\bBearer\s+[^\s,;]+/gi, 'Bearer [redacted]')
    .replace(/\bsb_(?:publishable|secret)_[A-Za-z0-9_-]+/gi, '[redacted]')
    .replace(/\beyJ[A-Za-z0-9_-]*\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[redacted]')
    .slice(0, 200);
}

async function invokeFunction(name, body) {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (!error) {
    return data;
  }

  if (error.name === 'FunctionsFetchError') {
    const cause = error.context;
    const nestedCause = cause?.cause;
    console.error('Supabase Edge Function network request failed', {
      functionName: name,
      causeName: safeNetworkDiagnosticText(cause?.name) || 'unknown',
      causeMessage: safeNetworkDiagnosticText(cause?.message),
      nestedCauseName: safeNetworkDiagnosticText(nestedCause?.name),
      nestedCauseMessage: safeNetworkDiagnosticText(nestedCause?.message),
    });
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

async function requireSession() {
  const session = await getSession();
  if (!session) {
    throw new Error('Silakan login kembali.');
  }
  return session;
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
  } catch (error) {
    recoveryReady = false;
    recoveryError = error.message;
  }
  emit(recoveryListeners);
}

window.todoApp = {
  async signInWithNik(credentials) {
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
      throw new Error('Supabase menerima login, tetapi sesi tidak tersimpan di aplikasi. Buka kembali aplikasi lalu coba login.');
    }
    recoveryReady = false;
    recoveryError = null;
    return { signedIn: true };
  },

  async signOut() {
    const { error } = await supabase.auth.signOut({ scope: 'global' });
    if (error) {
      throw error;
    }
    return { signedOut: true };
  },

  async requestPasswordReset(emailInput) {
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
  },

  async updateRecoveredPassword(passwordInput) {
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
    return { updated: true };
  },

  async updatePassword(passwordInput) {
    if (recoveryReady) {
      throw new Error('Gunakan formulir reset password untuk sesi pemulihan ini.');
    }
    await requireSession();
    const password = String(passwordInput || '');
    if (password.length < 8 || password.length > 72) {
      throw new Error('Password baru harus terdiri dari 8 sampai 72 karakter.');
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      throw error;
    }
    return { updated: true };
  },

  async getState() {
    if (recoveryReady) {
      return {
        user: null, profile: null, todos: [], staff: [], shops: [],
        passwordRecovery: true, recoveryError,
      };
    }
    const session = await getSession();
    if (!session) {
      return {
        user: null, profile: null, todos: [], staff: [], shops: [],
        passwordRecovery: false, recoveryError,
      };
    }

    const profile = await getProfile(session.user.id);
    const { data: todos, error: todosError } = await supabase
      .from('todos')
      .select('id, title, description, created_by, assigned_to, shop_id, status, original_due_date, recovery_date, actual_date, created_at')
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
    if (canManageTodos(profile)) {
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
      profile, todos, staff, shops,
      passwordRecovery: false, recoveryError: null,
    };
  },

  async createUser(input) {
    await requireSession();
    const result = await invokeFunction('create-user', input);
    if (!result?.created) {
      throw new Error('User tidak berhasil dibuat.');
    }
    return result;
  },

  async getUsers() {
    await requireSession();
    const result = await invokeFunction('manage-user', { action: 'list' });
    if (!Array.isArray(result?.users)) {
      throw new Error('Daftar user tidak berhasil dimuat.');
    }
    return result;
  },

  async updateUser(input) {
    await requireSession();
    const result = await invokeFunction('manage-user', { ...input, action: 'update' });
    if (!result?.updated) {
      throw new Error('Informasi user tidak berhasil diperbarui.');
    }
    return result;
  },

  async deleteUser(userId) {
    await requireSession();
    const result = await invokeFunction('manage-user', { action: 'delete', userId });
    if (!result?.deleted) {
      throw new Error('User tidak berhasil dihapus.');
    }
    return result;
  },

  async createShop(input) {
    const session = await requireSession();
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
  },

  async updateShop(input) {
    const session = await requireSession();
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
  },

  async getTodosPage(input) {
    const session = await requireSession();
    const profile = await getProfile(session.user.id);
    const canManage = canManageTodos(profile);
    const statusFilter = String(input?.statusFilter || 'last-year');
    if (!new Set(['last-year', 'close', 'open', 'open-delay']).has(statusFilter)) {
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
      : canManage ? null : session.user.id;
    if (canManage && assignedTo && !isValidUuid(assignedTo)) {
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
      .select('id, title, description, created_by, assigned_to, shop_id, status, original_due_date, recovery_date, actual_date, created_at');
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
    } else {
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
      todos, hasNext,
      nextCursor: hasNext && lastTodo
        ? { createdAt: lastTodo.created_at, id: lastTodo.id }
        : null,
    };
  },

  async getLogsPage(input) {
    const session = await requireSession();
    const profile = await getProfile(session.user.id);
    const cursor = getPageCursor(input?.cursor);
    const pageSize = getPageSize(input);
    let query = supabase
      .from('todo_due_date_logs')
      .select('id, todo_id, original_due_date, previous_due_date, revised_due_date, changed_by_name, reason, changed_at, todos!inner(title, assigned_to)');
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
      ...log, todo_title: todos?.title || 'Todo',
    }));
    const lastLog = pageLogs[pageLogs.length - 1];
    return {
      logs, hasNext,
      nextCursor: hasNext && lastLog
        ? { createdAt: lastLog.changed_at, id: lastLog.id }
        : null,
    };
  },

  async createTodo(input) {
    const session = await requireSession();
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
    const assignedTo = canManageTodos(profile)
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
  },

  async updateTodoStatus(input) {
    const todoId = String(input?.todoId || '');
    const status = String(input?.status || '');
    if (!todoId || !['open', 'done'].includes(status)) {
      throw new Error('Perubahan status tidak valid.');
    }
    const session = await requireSession();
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
  },

  async reviseDueDate(input) {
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
    const session = await requireSession();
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
  },

  async exitFullScreen() {
    return { fullScreen: false };
  },

  onRecoveryStateChanged(callback) {
    recoveryListeners.add(callback);
    return () => recoveryListeners.delete(callback);
  },

  onChangePasswordRequested(callback) {
    passwordChangeListeners.add(callback);
    return () => passwordChangeListeners.delete(callback);
  },

  onFullScreenChanged(callback) {
    callback(false);
    return () => {};
  },
};

App.addListener('appUrlOpen', ({ url }) => handleAuthCallback(url))
  .then(() => App.getLaunchUrl())
  .then((launch) => {
    if (launch?.url) {
      return handleAuthCallback(launch.url);
    }
    return undefined;
  })
  .catch((error) => {
    recoveryError = error.message;
    emit(recoveryListeners);
  });

supabase.auth.onAuthStateChange((_event, session) => {
  if (!session && !recoveryReady) {
    recoveryError = null;
  }
});

