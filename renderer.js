const elements = {
  account: document.querySelector('#account'),
  accountName: document.querySelector('#account-name'),
  accountRole: document.querySelector('#account-role'),
  addUserDialog: document.querySelector('#add-user-dialog'),
  addUserForm: document.querySelector('#add-user-form'),
  addUserTab: document.querySelector('#add-user-tab'),
  addUserView: document.querySelector('#add-user-view'),
  allTodosTab: document.querySelector('#all-todos-tab'),
  allTodosView: document.querySelector('#all-todos-view'),
  allTodoList: document.querySelector('#all-todo-list'),
  appNavigation: document.querySelector('.app-nav'),
  appPanel: document.querySelector('#app-panel'),
  assigneeField: document.querySelector('#assignee-field'),
  assigneeFilter: document.querySelector('#assignee-filter'),
  assigneeFilterField: document.querySelector('#assignee-filter-field'),
  cancelAddUser: document.querySelector('#cancel-add-user'),
  cancelDeleteUser: document.querySelector('#cancel-delete-user'),
  cancelEditUser: document.querySelector('#cancel-edit-user'),
  cancelResetRequest: document.querySelector('#cancel-reset-request'),
  cancelChangeOwnPassword: document.querySelector('#cancel-change-own-password'),
  addUserError: document.querySelector('#add-user-error'),
  changeOwnPasswordDialog: document.querySelector('#change-own-password-dialog'),
  changeOwnPassword: document.querySelector('#change-own-password'),
  changeOwnPasswordError: document.querySelector('#change-own-password-error'),
  changeOwnPasswordForm: document.querySelector('#change-own-password-form'),
  clearTodoDates: document.querySelector('#clear-todo-dates'),
  confirmPassword: document.querySelector('#confirm-password'),
  createTodoPanel: document.querySelector('#create-todo-panel'),
  dashboardTab: document.querySelector('#dashboard-tab'),
  dashboardView: document.querySelector('#dashboard-view'),
  deadlineChart: document.querySelector('#deadline-chart'),
  deleteUserDialog: document.querySelector('#delete-user-dialog'),
  deleteUserError: document.querySelector('#delete-user-error'),
  deleteUserMessage: document.querySelector('#delete-user-message'),
  editUserDialog: document.querySelector('#edit-user-dialog'),
  editUserEmail: document.querySelector('#edit-user-email'),
  editUserError: document.querySelector('#edit-user-error'),
  editUserForm: document.querySelector('#edit-user-form'),
  editUserName: document.querySelector('#edit-user-name'),
  editUserNik: document.querySelector('#edit-user-nik'),
  editUserRole: document.querySelector('#edit-user-role'),
  exitFullScreen: document.querySelector('#exit-fullscreen'),
  loginNik: document.querySelector('#login-nik'),
  loginForm: document.querySelector('#login-form'),
  loginPanel: document.querySelector('#login-panel'),
  loginPassword: document.querySelector('#login-password'),
  toggleLoginPassword: document.querySelector('#toggle-login-password'),
  logsNextPage: document.querySelector('#logs-next-page'),
  logsPageInfo: document.querySelector('#logs-page-info'),
  logsPreviousPage: document.querySelector('#logs-previous-page'),
  logsTable: document.querySelector('#logs-table'),
  logsTab: document.querySelector('#logs-tab'),
  logsView: document.querySelector('#logs-view'),
  notice: document.querySelector('#notice'),
  newPassword: document.querySelector('#new-password'),
  ownNewPassword: document.querySelector('#own-new-password'),
  ownConfirmPassword: document.querySelector('#own-confirm-password'),
  newUserEmail: document.querySelector('#new-user-email'),
  newUserName: document.querySelector('#new-user-name'),
  newUserNik: document.querySelector('#new-user-nik'),
  newUserPassword: document.querySelector('#new-user-password'),
  newUserRole: document.querySelector('#new-user-role'),
  recentTodoList: document.querySelector('#recent-todo-list'),
  resetEmail: document.querySelector('#reset-email'),
  resetPasswordForm: document.querySelector('#reset-password-form'),
  resetPasswordPanel: document.querySelector('#reset-password-panel'),
  resetRequestForm: document.querySelector('#reset-request-form'),
  refreshData: document.querySelector('#refresh-data'),
  refreshLabel: document.querySelector('#refresh-label'),
  refreshSpinner: document.querySelector('#refresh-spinner'),
  cancelReviseDueDate: document.querySelector('#cancel-revise-due-date'),
  reviseDueDateDialog: document.querySelector('#revise-due-date-dialog'),
  reviseDueDateForm: document.querySelector('#revise-due-date-form'),
  reviseDueDateInput: document.querySelector('#revise-due-date-input'),
  reviseDueDateReason: document.querySelector('#revise-due-date-reason'),
  signOut: document.querySelector('#sign-out'),
  cancelShop: document.querySelector('#cancel-shop'),
  saveShop: document.querySelector('#save-shop'),
  shopDialog: document.querySelector('#shop-dialog'),
  shopDialogTitle: document.querySelector('#shop-dialog-title'),
  shopError: document.querySelector('#shop-error'),
  shopFilter: document.querySelector('#shop-filter'),
  shopForm: document.querySelector('#shop-form'),
  shopName: document.querySelector('#shop-name'),
  shopSaveLabel: document.querySelector('#shop-save-label'),
  shopSaveSpinner: document.querySelector('#shop-save-spinner'),
  shopsTab: document.querySelector('#shops-tab'),
  shopsTable: document.querySelector('#shops-table'),
  shopsView: document.querySelector('#shops-view'),
  showAddShop: document.querySelector('#show-add-shop'),
  showResetRequest: document.querySelector('#show-reset-request'),
  showAddUserDialog: document.querySelector('#show-add-user-dialog'),
  usersTable: document.querySelector('#users-table'),
  confirmDeleteUser: document.querySelector('#confirm-delete-user'),
  staffFilterNote: document.querySelector('#staff-filter-note'),
  statsGrid: document.querySelector('#stats-grid'),
  statusDonut: document.querySelector('#status-donut'),
  statusLegend: document.querySelector('#status-legend'),
  statusTotal: document.querySelector('#status-total'),
  staffWorkChart: document.querySelector('#staff-work-chart'),
  todoAssignee: document.querySelector('#todo-assignee'),
  todoCount: document.querySelector('#todo-count'),
  todoDateFrom: document.querySelector('#todo-date-from'),
  todoDateTo: document.querySelector('#todo-date-to'),
  todoDescription: document.querySelector('#todo-description'),
  todoDueDate: document.querySelector('#todo-due-date'),
  todoForm: document.querySelector('#todo-form'),
  todoFilterPanel: document.querySelector('#todo-filter-panel'),
  todoNextPage: document.querySelector('#todo-next-page'),
  todoPageInfo: document.querySelector('#todo-page-info'),
  todoPreviousPage: document.querySelector('#todo-previous-page'),
  todoStatusFilter: document.querySelector('#todo-status-filter'),
  todoShop: document.querySelector('#todo-shop'),
  todoShopNote: document.querySelector('#todo-shop-note'),
  todoTitle: document.querySelector('#todo-title'),
  toggleCreateTodo: document.querySelector('#toggle-create-todo'),
  viewAllFromDashboard: document.querySelector('#view-all-from-dashboard'),
};

let currentState = null;
let stateLoadRevision = 0;
let userLoadRevision = 0;
let todoBeingRevised = null;
let userBeingEdited = null;
let userBeingDeleted = null;
let shopBeingEdited = null;
let managedUsers = [];
let currentView = 'dashboard';
let assigneeFilter = 'all';
let shopFilter = 'all';
let todoStatusFilter = 'last-year';
let todoDateFrom = '';
let todoDateTo = '';
let todoPageIndex = 0;
let todoPageCursors = [null];
let todoPageNextCursor = null;
let todoPageHasNext = false;
let todoPageData = [];
let logPageIndex = 0;
let logPageCursors = [null];
let logPageNextCursor = null;
let logPageHasNext = false;
let logPageData = [];

function showNotice(message, isError = false) {
  elements.notice.textContent = message;
  elements.notice.classList.remove('hidden', 'notice-error');
  if (isError) {
    elements.notice.classList.add('notice-error');
  }
}

function clearNotice() {
  elements.notice.textContent = '';
  elements.notice.classList.add('hidden');
  elements.notice.classList.remove('notice-error');
}

function showDialogError(element, message) {
  element.textContent = message;
  element.classList.remove('hidden');
}

function clearDialogError(element) {
  element.textContent = '';
  element.classList.add('hidden');
}

function toast(message) {
  window.Steel2Todo.toast.show(message);
}

function withLoading(operation, message) {
  return window.Steel2Todo.loading.run(operation, message);
}

function isManagerOrSupervisor() {
  return currentState?.profile?.role === 'manager' ||
    currentState?.profile?.role === 'supervisor';
}

function buildAssigneeNames() {
  const people = [...(currentState?.staff || [])];
  if (currentState?.profile && !people.some((person) => person.id === currentState.profile.id)) {
    people.push(currentState.profile);
  }
  return new Map(people.map((person) => [person.id, person.full_name]));
}

function addSelectOption(select, value, label) {
  const option = document.createElement('option');
  option.value = value;
  option.textContent = label;
  select.append(option);
}

function renderUserRoleOptions() {
  elements.newUserRole.replaceChildren();
  addSelectOption(elements.newUserRole, 'staff', 'Staff');
  if (currentState.profile.role === 'manager') {
    addSelectOption(elements.newUserRole, 'supervisor', 'Supervisor');
  }
}

function canManageUser(user) {
  return currentState?.profile?.role === 'manager' ||
    (currentState?.profile?.role === 'supervisor' && user.role === 'staff');
}

function renderEditUserRoleOptions(currentRole) {
  elements.editUserRole.replaceChildren();
  if (currentRole === 'manager') {
    addSelectOption(elements.editUserRole, 'manager', 'Manager');
  } else {
    addSelectOption(elements.editUserRole, 'staff', 'Staff');
  }
  if (currentState.profile.role === 'manager' && currentRole !== 'manager') {
    addSelectOption(elements.editUserRole, 'supervisor', 'Supervisor');
  }
  elements.editUserRole.value = currentRole;
}

function renderUsers(users) {
  managedUsers = users;
  elements.usersTable.replaceChildren();
  if (users.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'Belum ada user untuk ditampilkan.';
    elements.usersTable.append(empty);
    return;
  }

  const table = document.createElement('table');
  table.className = 'data-table';
  const header = document.createElement('thead');
  const headerRow = document.createElement('tr');
  for (const column of ['Nama', 'NIK', 'Email', 'Role', 'Action']) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = column;
    headerRow.append(cell);
  }
  header.append(headerRow);

  const body = document.createElement('tbody');
  for (const user of users) {
    const row = document.createElement('tr');
    for (const value of [
      user.fullName,
      user.nik || '—',
      user.email || '—',
      String(user.role || '').toUpperCase(),
    ]) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }

    const actionCell = document.createElement('td');
    const actions = document.createElement('div');
    actions.className = 'table-actions';
    const editButton = document.createElement('button');
    editButton.className = 'button button-small';
    editButton.type = 'button';
    editButton.textContent = 'Edit';
    editButton.dataset.userAction = 'edit';
    editButton.dataset.userId = user.id;
    editButton.disabled = !canManageUser(user);
    const deleteButton = document.createElement('button');
    deleteButton.className = 'button button-small';
    deleteButton.type = 'button';
    deleteButton.textContent = 'Hapus';
    deleteButton.dataset.userAction = 'delete';
    deleteButton.dataset.userId = user.id;
    deleteButton.disabled = !canManageUser(user) || user.id === currentState.user.id;
    if (user.id === currentState.user.id) {
      deleteButton.title = 'Akun yang sedang digunakan tidak dapat dihapus.';
    }
    actions.append(editButton, deleteButton);
    actionCell.append(actions);
    row.append(actionCell);
    body.append(row);
  }

  table.append(header, body);
  elements.usersTable.append(table);
}

async function loadUsers() {
  if (!currentState?.user || !isManagerOrSupervisor()) {
    return;
  }

  const loadRevision = ++userLoadRevision;
  elements.usersTable.textContent = 'Memuat daftar user...';
  const result = await withLoading(
    () => window.todoApp.getUsers(),
    'Memuat daftar user...',
  );
  if (loadRevision === userLoadRevision) {
    renderUsers(result.users);
  }
}

function renderAssigneeControls() {
  const canFilterAssignees = isManagerOrSupervisor();
  elements.todoFilterPanel.classList.toggle('no-assignee', !canFilterAssignees);
  elements.assigneeField.classList.toggle('hidden', !canFilterAssignees);
  elements.assigneeFilterField.classList.toggle('hidden', !canFilterAssignees);
  elements.staffFilterNote.classList.toggle('hidden', canFilterAssignees);

  elements.todoAssignee.replaceChildren();
  if (canFilterAssignees) {
    addSelectOption(elements.todoAssignee, '', 'Pilih staff');
    for (const staff of currentState.staff) {
      addSelectOption(elements.todoAssignee, staff.id, staff.full_name);
    }
  }

  elements.todoAssignee.required = canFilterAssignees;
  elements.assigneeFilter.replaceChildren();
  addSelectOption(elements.assigneeFilter, 'all', 'Semua penanggung jawab');
  for (const staff of currentState.staff) {
    addSelectOption(elements.assigneeFilter, staff.id, staff.full_name);
  }
  elements.assigneeFilter.value = assigneeFilter;
  elements.todoStatusFilter.value = todoStatusFilter;
}

function renderShopControls() {
  const shops = currentState?.shops || [];
  if (!shops.some((shop) => shop.id === shopFilter)) {
    shopFilter = 'all';
  }

  elements.shopFilter.replaceChildren();
  addSelectOption(elements.shopFilter, 'all', 'Semua shop');
  for (const shop of shops) {
    addSelectOption(elements.shopFilter, shop.id, shop.name);
  }
  elements.shopFilter.value = shopFilter;

  const selectedTodoShop = elements.todoShop.value;
  elements.todoShop.replaceChildren();
  addSelectOption(
    elements.todoShop,
    '',
    shops.length ? 'Pilih shop' : 'Belum ada shop',
  );
  for (const shop of shops) {
    addSelectOption(elements.todoShop, shop.id, shop.name);
  }
  elements.todoShop.value = shops.some((shop) => shop.id === selectedTodoShop)
    ? selectedTodoShop
    : '';
  elements.todoShop.disabled = shops.length === 0;
  elements.todoForm.querySelector('button[type="submit"]').disabled = shops.length === 0;
  elements.todoShopNote.classList.toggle('hidden', shops.length > 0);
  elements.todoShopNote.textContent = isManagerOrSupervisor()
    ? 'Tambahkan shop melalui menu Shop terlebih dahulu.'
    : 'Hubungi manager atau supervisor untuk menambahkan shop.';
}

function renderShops() {
  const shops = currentState?.shops || [];
  elements.shopsTable.replaceChildren();
  if (shops.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'Belum ada shop. Tambahkan shop untuk mulai mengelompokkan todo.';
    elements.shopsTable.append(empty);
    return;
  }

  const table = document.createElement('table');
  table.className = 'data-table';
  const header = document.createElement('thead');
  const headerRow = document.createElement('tr');
  for (const column of ['Nama shop', 'Jumlah todo', 'Dibuat', 'Action']) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = column;
    headerRow.append(cell);
  }
  header.append(headerRow);

  const body = document.createElement('tbody');
  for (const shop of shops) {
    const row = document.createElement('tr');
    const nameCell = document.createElement('td');
    nameCell.textContent = shop.name;
    row.append(nameCell);

    const todoCount = (currentState?.todos || [])
      .filter((todo) => todo.shop_id === shop.id)
      .length;
    const countCell = document.createElement('td');
    countCell.textContent = String(todoCount);
    row.append(countCell);

    const createdCell = document.createElement('td');
    createdCell.textContent = shop.created_at
      ? new Date(shop.created_at).toLocaleDateString('id-ID')
      : '—';
    row.append(createdCell);

    const actionCell = document.createElement('td');
    const editButton = document.createElement('button');
    editButton.className = 'button button-small';
    editButton.type = 'button';
    editButton.textContent = 'Edit';
    editButton.dataset.shopAction = 'edit';
    editButton.dataset.shopId = shop.id;
    actionCell.append(editButton);
    row.append(actionCell);
    body.append(row);
  }

  table.append(header, body);
  elements.shopsTable.append(table);
}

function renderTodoLists() {
  const todos = currentState?.todos || [];
  window.Steel2Todo.todoList.render(
    elements.recentTodoList,
    todos.slice(0, 5),
    {
      emptyMessage: 'Belum ada todo untuk ditampilkan.',
      shopNames: new Map((currentState?.shops || []).map((shop) => [shop.id, shop.name])),
      showActions: false,
      showShop: true,
      showRevisionAction: true,
      canChangeTodo: (todo) => isManagerOrSupervisor() ||
        todo.assigned_to === currentState?.profile?.id,
      onRevise: reviseDueDate,
    },
  );
}

function renderTodoPage() {
  elements.todoCount.textContent =
    `${todoPageData.length} todo · halaman ${todoPageIndex + 1}`;
  elements.todoPageInfo.textContent = `Halaman ${todoPageIndex + 1}`;
  elements.todoPreviousPage.disabled = todoPageIndex === 0;
  elements.todoNextPage.disabled = !todoPageHasNext;
  window.Steel2Todo.todoList.renderTable(
    elements.allTodoList,
    todoPageData,
    {
      assigneeNames: buildAssigneeNames(),
      shopNames: new Map((currentState?.shops || []).map((shop) => [shop.id, shop.name])),
      canChangeTodo: (todo) => isManagerOrSupervisor() ||
        todo.assigned_to === currentState?.profile?.id,
      onRevise: reviseDueDate,
      onStatusChange: updateStatus,
      showAssignee: isManagerOrSupervisor(),
      showShop: true,
    },
  );
}

async function loadTodoPage(showLoading = true) {
  if (!currentState?.user) {
    return;
  }

  const operation = () => window.todoApp.getTodosPage({
    statusFilter: todoStatusFilter,
    assignedTo: assigneeFilter,
    shopId: shopFilter,
    dueDateFrom: todoDateFrom,
    dueDateTo: todoDateTo,
    cursor: todoPageCursors[todoPageIndex],
    pageSize: 20,
  });
  const result = showLoading
    ? await withLoading(operation, 'Memuat halaman todo...')
    : await operation();

  if (result.todos.length === 0 && todoPageIndex > 0) {
    todoPageIndex -= 1;
    return loadTodoPage(showLoading);
  }

  todoPageData = result.todos;
  todoPageHasNext = result.hasNext;
  todoPageNextCursor = result.nextCursor;
  renderTodoPage();
}

function renderLogPage() {
  elements.logsPageInfo.textContent = `Halaman ${logPageIndex + 1}`;
  elements.logsPreviousPage.disabled = logPageIndex === 0;
  elements.logsNextPage.disabled = !logPageHasNext;
  window.Steel2Todo.todoList.renderLogTable(elements.logsTable, logPageData);
}

async function loadLogPage(showLoading = true) {
  if (!currentState?.user) {
    return;
  }

  const operation = () => window.todoApp.getLogsPage({
    cursor: logPageCursors[logPageIndex],
    pageSize: 20,
  });
  const result = showLoading
    ? await withLoading(operation, 'Memuat log revisi...')
    : await operation();

  if (result.logs.length === 0 && logPageIndex > 0) {
    logPageIndex -= 1;
    return loadLogPage(showLoading);
  }

  logPageData = result.logs;
  logPageHasNext = result.hasNext;
  logPageNextCursor = result.nextCursor;
  renderLogPage();
}

function renderState() {
  const isLoggedIn = Boolean(currentState?.user);
  const isRecovery = Boolean(currentState?.passwordRecovery);
  const canManageUsers = isLoggedIn && !isRecovery && isManagerOrSupervisor();
  const canManageShops = isLoggedIn && !isRecovery && isManagerOrSupervisor();
  if (currentView === 'add-user' && !canManageUsers) {
    currentView = 'dashboard';
  }
  if (currentView === 'shops' && !canManageShops) {
    currentView = 'dashboard';
  }

  elements.loginPanel.classList.toggle('hidden', isLoggedIn || isRecovery);
  elements.resetPasswordPanel.classList.toggle('hidden', !isRecovery);
  elements.appPanel.classList.toggle('hidden', !isLoggedIn || isRecovery);
  elements.appNavigation.classList.toggle('hidden', !isLoggedIn || isRecovery);
  elements.account.classList.toggle('hidden', !isLoggedIn || isRecovery);
  elements.addUserTab.classList.toggle('hidden', !canManageUsers);
  elements.shopsTab.classList.toggle('hidden', !canManageShops);
  elements.addUserView.classList.toggle('hidden', currentView !== 'add-user' || !canManageUsers);
  elements.shopsView.classList.toggle('hidden', currentView !== 'shops' || !canManageShops);

  if (!isLoggedIn || isRecovery) {
    return;
  }

  const { profile, user, todos } = currentState;
  elements.accountName.textContent = profile.full_name || user.email || 'Pengguna';
  elements.accountRole.textContent = profile.role;
  elements.dashboardTab.classList.toggle('active', currentView === 'dashboard');
  elements.allTodosTab.classList.toggle('active', currentView === 'all-todos');
  elements.shopsTab.classList.toggle('active', currentView === 'shops' && canManageShops);
  elements.logsTab.classList.toggle('active', currentView === 'logs');
  elements.addUserTab.classList.toggle('active', currentView === 'add-user' && canManageUsers);
  elements.dashboardTab.setAttribute(
    'aria-current',
    currentView === 'dashboard' ? 'page' : 'false',
  );
  elements.allTodosTab.setAttribute(
    'aria-current',
    currentView === 'all-todos' ? 'page' : 'false',
  );
  elements.shopsTab.setAttribute(
    'aria-current',
    currentView === 'shops' && canManageShops ? 'page' : 'false',
  );
  elements.logsTab.setAttribute('aria-current', currentView === 'logs' ? 'page' : 'false');
  elements.addUserTab.setAttribute(
    'aria-current',
    currentView === 'add-user' && canManageUsers ? 'page' : 'false',
  );
  elements.dashboardView.classList.toggle('hidden', currentView !== 'dashboard');
  elements.allTodosView.classList.toggle('hidden', currentView !== 'all-todos');
  elements.logsView.classList.toggle('hidden', currentView !== 'logs');

  renderUserRoleOptions();
  renderAssigneeControls();
  renderShopControls();
  renderShops();
  window.Steel2Todo.dashboard.renderStats(elements.statsGrid, todos);
  window.Steel2Todo.dashboard.renderCharts(todos, {
    deadlineChart: elements.deadlineChart,
    staff: currentState.staff,
    profile: currentState.profile,
    statusDonut: elements.statusDonut,
    statusLegend: elements.statusLegend,
    statusTotal: elements.statusTotal,
    staffWorkChart: elements.staffWorkChart,
  });
  renderTodoLists();
  renderTodoPage();
  renderLogPage();
}

async function loadState() {
  const loadRevision = ++stateLoadRevision;
  const nextState = await window.todoApp.getState();
  if (loadRevision !== stateLoadRevision) {
    return;
  }

  currentState = nextState;
  renderState();
  if (currentState.user) {
    await loadTodoPage(false);
    if (loadRevision !== stateLoadRevision) {
      return;
    }
    if (currentView === 'logs') {
      await loadLogPage(false);
    }
  }
  if (currentState.recoveryError) {
    showNotice(currentState.recoveryError, true);
  }
}

function resetTodoPagination() {
  todoPageIndex = 0;
  todoPageCursors = [null];
  todoPageNextCursor = null;
  todoPageHasNext = false;
}

function resetLogPagination() {
  logPageIndex = 0;
  logPageCursors = [null];
  logPageNextCursor = null;
  logPageHasNext = false;
}

async function refreshState(
  loadingMessage = 'Memuat dashboard...',
  successMessage = 'Dashboard berhasil dimuat.',
) {
  clearNotice();
  await withLoading(loadState, loadingMessage);
  if (currentState?.user) {
    toast(successMessage);
  }
}

async function runTodoMutation(operation, loadingMessage, successMessage) {
  clearNotice();
  try {
    await withLoading(async () => {
      await operation();
      await loadState();
    }, loadingMessage);
    toast(successMessage);
    return true;
  } catch (error) {
    showNotice(error.message, true);
    return false;
  }
}

function updateStatus(todo, status) {
  const confirmation = status === 'done'
    ? `Tandai "${todo.title}" sebagai selesai?`
    : `Buka kembali "${todo.title}"?`;
  if (!window.confirm(confirmation)) {
    return;
  }

  return runTodoMutation(
    () => window.todoApp.updateTodoStatus({ todoId: todo.id, status }),
    'Memperbarui status todo...',
    status === 'done'
      ? 'Todo berhasil ditandai selesai.'
      : 'Todo berhasil dibuka kembali.',
  );
}

function reviseDueDate(todo) {
  todoBeingRevised = todo;
  elements.reviseDueDateInput.value = todo.recovery_date || todo.original_due_date || '';
  elements.reviseDueDateReason.value = '';
  elements.reviseDueDateDialog.showModal();
}

function setLoginPasswordVisibility(isVisible) {
  elements.loginPassword.type = isVisible ? 'text' : 'password';
  elements.toggleLoginPassword.setAttribute('aria-pressed', String(isVisible));
  elements.toggleLoginPassword.setAttribute(
    'aria-label',
    isVisible ? 'Sembunyikan password' : 'Tampilkan password',
  );
  elements.toggleLoginPassword.title = isVisible ? 'Sembunyikan password' : 'Tampilkan password';
  elements.toggleLoginPassword
    .querySelector('.password-eye-visible')
    .classList.toggle('hidden', isVisible);
  elements.toggleLoginPassword
    .querySelector('.password-eye-hidden')
    .classList.toggle('hidden', !isVisible);
}

elements.cancelReviseDueDate.addEventListener('click', () => {
  elements.reviseDueDateDialog.close();
});

elements.cancelChangeOwnPassword.addEventListener('click', () => {
  elements.changeOwnPasswordDialog.close();
});

elements.changeOwnPasswordDialog.addEventListener('close', () => {
  elements.changeOwnPasswordForm.reset();
  clearDialogError(elements.changeOwnPasswordError);
});

elements.changeOwnPasswordForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearNotice();
  clearDialogError(elements.changeOwnPasswordError);

  if (!currentState?.user || currentState.passwordRecovery) {
    showDialogError(
      elements.changeOwnPasswordError,
      'Silakan login dengan akun aktif untuk mengganti password.',
    );
    return;
  }
  if (elements.ownNewPassword.value !== elements.ownConfirmPassword.value) {
    showDialogError(elements.changeOwnPasswordError, 'Konfirmasi password tidak cocok.');
    elements.ownConfirmPassword.focus();
    return;
  }

  try {
    await withLoading(
      () => window.todoApp.updatePassword(elements.ownNewPassword.value),
      'Mengganti password...',
    );
    elements.changeOwnPasswordDialog.close();
    toast('Password akun Anda berhasil diganti.');
  } catch (error) {
    showDialogError(elements.changeOwnPasswordError, error.message);
  }
});

function showChangePasswordDialog() {
  if (!currentState?.user || currentState.passwordRecovery) {
    showNotice('Silakan login untuk mengganti password.', true);
    return;
  }
  clearNotice();
  clearDialogError(elements.changeOwnPasswordError);
  elements.changeOwnPasswordForm.reset();
  elements.changeOwnPasswordDialog.showModal();
  elements.ownNewPassword.focus();
}

elements.changeOwnPassword.addEventListener('click', showChangePasswordDialog);

elements.reviseDueDateDialog.addEventListener('close', () => {
  todoBeingRevised = null;
  elements.reviseDueDateForm.reset();
});

elements.reviseDueDateForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const todo = todoBeingRevised;
  const reason = elements.reviseDueDateReason.value.trim();
  if (!todo || !reason) {
    elements.reviseDueDateReason.value = '';
    elements.reviseDueDateReason.focus();
    elements.reviseDueDateReason.reportValidity();
    return;
  }

  const newRecoveryDate = elements.reviseDueDateInput.value || null;
  elements.reviseDueDateDialog.close();
  await runTodoMutation(
    () => window.todoApp.reviseDueDate({
      todoId: todo.id,
      newRecoveryDate,
      reason,
    }),
    'Menyimpan revisi due date...',
    'Recovery date dan log revisi berhasil disimpan.',
  );
});

function setView(view) {
  if (view === 'add-user' && !isManagerOrSupervisor()) {
    showNotice('Hanya manager atau supervisor yang dapat mengakses menu tambah user.', true);
    return;
  }
  if (view === 'shops' && !isManagerOrSupervisor()) {
    showNotice('Hanya manager atau supervisor yang dapat mengelola shop.', true);
    return;
  }

  clearNotice();
  currentView = view;
  renderState();
}

function openShopDialog(shop = null) {
  if (!isManagerOrSupervisor()) {
    showNotice('Hanya manager atau supervisor yang dapat mengelola shop.', true);
    return;
  }

  shopBeingEdited = shop;
  elements.shopDialogTitle.textContent = shop ? 'Edit shop' : 'Tambah shop';
  elements.shopSaveLabel.textContent = shop ? 'Simpan perubahan' : 'Simpan shop';
  elements.shopName.value = shop?.name || '';
  clearDialogError(elements.shopError);
  clearNotice();
  elements.shopDialog.showModal();
  elements.shopName.focus();
}

function openEditShop(shopId) {
  const shop = (currentState?.shops || []).find((item) => item.id === shopId);
  if (!shop) {
    showNotice('Shop tidak ditemukan.', true);
    return;
  }
  openShopDialog(shop);
}

function openEditUser(userId) {
  const user = managedUsers.find((item) => item.id === userId);
  if (!user || !canManageUser(user)) {
    showNotice('Anda tidak memiliki izin untuk mengedit user ini.', true);
    return;
  }

  userBeingEdited = user;
  clearNotice();
  elements.editUserName.value = user.fullName;
  elements.editUserNik.value = user.nik || '';
  elements.editUserEmail.value = user.email || '';
  renderEditUserRoleOptions(user.role);
  clearDialogError(elements.editUserError);
  elements.editUserForm.classList.remove('hidden');
  elements.editUserDialog.showModal();
  elements.editUserName.focus();
}

function openDeleteUser(userId) {
  const user = managedUsers.find((item) => item.id === userId);
  if (
    !user ||
    !canManageUser(user) ||
    user.id === currentState.user.id
  ) {
    showNotice('Anda tidak memiliki izin untuk menghapus user ini.', true);
    return;
  }

  userBeingDeleted = user;
  clearNotice();
  clearDialogError(elements.deleteUserError);
  elements.deleteUserMessage.textContent =
    `Akun ${user.fullName} (${user.email}) akan dihapus permanen. Penghapusan dapat ditolak jika masih ada data yang terkait.`;
  elements.deleteUserDialog.showModal();
  elements.confirmDeleteUser.focus();
}

elements.dashboardTab.addEventListener('click', () => setView('dashboard'));
elements.allTodosTab.addEventListener('click', () => setView('all-todos'));
elements.refreshData.addEventListener('click', async () => {
  elements.refreshData.disabled = true;
  elements.refreshData.setAttribute('aria-busy', 'true');
  elements.refreshLabel.textContent = 'Memuat...';
  elements.refreshSpinner.classList.remove('hidden');

  try {
    await refreshState('Memuat data terbaru...', 'Data terbaru berhasil dimuat.');
  } catch (error) {
    showNotice(error.message, true);
  } finally {
    elements.refreshData.disabled = false;
    elements.refreshData.removeAttribute('aria-busy');
    elements.refreshLabel.textContent = 'Refresh';
    elements.refreshSpinner.classList.add('hidden');
  }
});
elements.shopsTab.addEventListener('click', () => setView('shops'));
elements.logsTab.addEventListener('click', () => {
  setView('logs');
  loadLogPage().catch((error) => showNotice(error.message, true));
});
elements.addUserTab.addEventListener('click', () => {
  setView('add-user');
  loadUsers().catch((error) => showNotice(error.message, true));
});
elements.showAddUserDialog.addEventListener('click', () => {
  clearNotice();
  clearDialogError(elements.addUserError);
  elements.addUserDialog.showModal();
  elements.newUserName.focus();
});
elements.cancelAddUser.addEventListener('click', () => elements.addUserDialog.close());
elements.addUserDialog.addEventListener('close', () => {
  clearDialogError(elements.addUserError);
});
elements.usersTable.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-user-action]');
  if (!button) {
    return;
  }
  if (button.dataset.userAction === 'edit') {
    openEditUser(button.dataset.userId);
  } else if (button.dataset.userAction === 'delete') {
    openDeleteUser(button.dataset.userId);
  }
});
elements.cancelEditUser.addEventListener('click', () => elements.editUserDialog.close());
elements.editUserDialog.addEventListener('close', () => {
  userBeingEdited = null;
  elements.editUserForm.reset();
  clearDialogError(elements.editUserError);
  elements.editUserForm.classList.remove('hidden');
});
elements.cancelDeleteUser.addEventListener('click', () => elements.deleteUserDialog.close());
elements.deleteUserDialog.addEventListener('close', () => {
  userBeingDeleted = null;
  elements.deleteUserMessage.textContent = '';
  clearDialogError(elements.deleteUserError);
});
elements.showAddShop.addEventListener('click', () => openShopDialog());
elements.cancelShop.addEventListener('click', () => elements.shopDialog.close());
elements.shopDialog.addEventListener('close', () => {
  shopBeingEdited = null;
  elements.shopForm.reset();
  clearDialogError(elements.shopError);
});
elements.shopDialog.addEventListener('cancel', (event) => {
  if (elements.shopForm.getAttribute('aria-busy') === 'true') {
    event.preventDefault();
  }
});
elements.shopForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (elements.shopForm.getAttribute('aria-busy') === 'true') {
    return;
  }
  clearDialogError(elements.shopError);
  const isEdit = Boolean(shopBeingEdited);
  elements.shopForm.setAttribute('aria-busy', 'true');
  elements.shopName.disabled = true;
  elements.cancelShop.disabled = true;
  elements.saveShop.disabled = true;
  elements.shopSaveSpinner.classList.remove('hidden');
  elements.shopSaveLabel.textContent = 'Menyimpan...';

  try {
    await withLoading(async () => {
      if (shopBeingEdited) {
        await window.todoApp.updateShop({
          shopId: shopBeingEdited.id,
          name: elements.shopName.value,
        });
      } else {
        await window.todoApp.createShop({ name: elements.shopName.value });
      }
    }, 'Menyimpan shop...');
    elements.shopDialog.close();
    await loadState();
    toast(isEdit ? 'Shop berhasil diperbarui.' : 'Shop berhasil ditambahkan.');
  } catch (error) {
    if (elements.shopDialog.open) {
      showDialogError(elements.shopError, error.message);
    } else {
      showNotice(error.message, true);
    }
  } finally {
    elements.shopForm.removeAttribute('aria-busy');
    elements.shopName.disabled = false;
    elements.cancelShop.disabled = false;
    elements.saveShop.disabled = false;
    elements.shopSaveSpinner.classList.add('hidden');
    elements.shopSaveLabel.textContent = shopBeingEdited
      ? 'Simpan perubahan'
      : 'Simpan shop';
  }
});
elements.shopsTable.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-shop-action]');
  if (button?.dataset.shopAction === 'edit') {
    openEditShop(button.dataset.shopId);
  }
});
elements.viewAllFromDashboard.addEventListener('click', () => setView('all-todos'));

elements.toggleCreateTodo.addEventListener('click', () => {
  const isOpening = elements.createTodoPanel.classList.contains('hidden');
  elements.createTodoPanel.classList.toggle('hidden', !isOpening);
  elements.toggleCreateTodo.textContent = isOpening ? 'Tutup form' : 'Buat todo';
  if (isOpening) {
    elements.todoTitle.focus();
  }
});

elements.assigneeFilter.addEventListener('change', () => {
  assigneeFilter = elements.assigneeFilter.value;
  resetTodoPagination();
  loadTodoPage().catch((error) => showNotice(error.message, true));
});

elements.shopFilter.addEventListener('change', () => {
  shopFilter = elements.shopFilter.value;
  resetTodoPagination();
  loadTodoPage().catch((error) => showNotice(error.message, true));
});

elements.todoStatusFilter.addEventListener('change', () => {
  todoStatusFilter = elements.todoStatusFilter.value;
  resetTodoPagination();
  loadTodoPage().catch((error) => showNotice(error.message, true));
});

elements.todoDateFrom.addEventListener('change', () => {
  todoDateFrom = elements.todoDateFrom.value;
  resetTodoPagination();
  loadTodoPage().catch((error) => showNotice(error.message, true));
});

elements.todoDateTo.addEventListener('change', () => {
  todoDateTo = elements.todoDateTo.value;
  resetTodoPagination();
  loadTodoPage().catch((error) => showNotice(error.message, true));
});

elements.clearTodoDates.addEventListener('click', () => {
  todoDateFrom = '';
  todoDateTo = '';
  elements.todoDateFrom.value = '';
  elements.todoDateTo.value = '';
  resetTodoPagination();
  loadTodoPage().catch((error) => showNotice(error.message, true));
});

elements.todoPreviousPage.addEventListener('click', () => {
  if (todoPageIndex === 0) {
    return;
  }
  todoPageIndex -= 1;
  loadTodoPage().catch((error) => showNotice(error.message, true));
});

elements.todoNextPage.addEventListener('click', () => {
  if (!todoPageHasNext || !todoPageNextCursor) {
    return;
  }
  todoPageIndex += 1;
  todoPageCursors[todoPageIndex] = todoPageNextCursor;
  todoPageCursors.length = todoPageIndex + 1;
  loadTodoPage().catch((error) => showNotice(error.message, true));
});

elements.logsPreviousPage.addEventListener('click', () => {
  if (logPageIndex === 0) {
    return;
  }
  logPageIndex -= 1;
  loadLogPage().catch((error) => showNotice(error.message, true));
});

elements.logsNextPage.addEventListener('click', () => {
  if (!logPageHasNext || !logPageNextCursor) {
    return;
  }
  logPageIndex += 1;
  logPageCursors[logPageIndex] = logPageNextCursor;
  logPageCursors.length = logPageIndex + 1;
  loadLogPage().catch((error) => showNotice(error.message, true));
});

elements.loginNik.addEventListener('input', () => {
  elements.loginNik.value = elements.loginNik.value.toUpperCase();
});

elements.toggleLoginPassword.addEventListener('click', () => {
  setLoginPasswordVisibility(elements.loginPassword.type === 'password');
});

elements.loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearNotice();

  try {
    await withLoading(async () => {
      await window.todoApp.signInWithNik({
        nik: elements.loginNik.value,
        password: elements.loginPassword.value,
      });
      elements.loginPassword.value = '';
      setLoginPasswordVisibility(false);
      resetTodoPagination();
      resetLogPagination();
      currentView = 'dashboard';
      await loadState();
      if (!currentState?.user) {
        throw new Error('Login berhasil, tetapi sesi belum terbaca. Silakan coba login kembali.');
      }
    }, 'Memeriksa login dan memuat dashboard...');
    toast('Login berhasil.');
  } catch (error) {
    showNotice(error.message, true);
  }
});

elements.showResetRequest.addEventListener('click', () => {
  elements.loginForm.classList.add('hidden');
  elements.showResetRequest.classList.add('hidden');
  elements.resetRequestForm.classList.remove('hidden');
  clearNotice();
});

elements.cancelResetRequest.addEventListener('click', () => {
  elements.resetRequestForm.classList.add('hidden');
  elements.loginForm.classList.remove('hidden');
  elements.showResetRequest.classList.remove('hidden');
  clearNotice();
});

elements.resetRequestForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearNotice();

  try {
    await withLoading(
      () => window.todoApp.requestPasswordReset(elements.resetEmail.value),
      'Mengirim permintaan reset password...',
    );
    elements.resetRequestForm.classList.add('hidden');
    elements.loginForm.classList.remove('hidden');
    elements.showResetRequest.classList.remove('hidden');
    toast('Jika email terdaftar, tautan reset akan dikirim ke inbox.');
  } catch (error) {
    showNotice(error.message, true);
  }
});

elements.resetPasswordForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearNotice();

  if (elements.newPassword.value !== elements.confirmPassword.value) {
    showNotice('Konfirmasi password tidak cocok.', true);
    return;
  }

  try {
    await withLoading(async () => {
      await window.todoApp.updateRecoveredPassword(elements.newPassword.value);
      elements.newPassword.value = '';
      elements.confirmPassword.value = '';
      await loadState();
    }, 'Menyimpan password baru...');
    toast('Password berhasil diubah.');
  } catch (error) {
    showNotice(error.message, true);
  }
});

elements.signOut.addEventListener('click', async () => {
  clearNotice();
  try {
    await withLoading(async () => {
      await window.todoApp.signOut();
      currentState = null;
      renderState();
    }, 'Keluar dari akun...');
    toast('Anda berhasil keluar.');
  } catch (error) {
    showNotice(error.message, true);
  }
});

elements.todoForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearNotice();

  try {
    await withLoading(async () => {
      await window.todoApp.createTodo({
        title: elements.todoTitle.value,
        description: elements.todoDescription.value,
        originalDueDate: elements.todoDueDate.value,
        assignedTo: elements.todoAssignee.value,
        shopId: elements.todoShop.value,
      });

      currentView = 'all-todos';
      elements.createTodoPanel.classList.add('hidden');
      elements.toggleCreateTodo.textContent = 'Buat todo';
      elements.todoForm.reset();
      resetTodoPagination();
      await loadState();
    }, 'Menyimpan todo...');
    toast('Todo berhasil dibuat.');
  } catch (error) {
    showNotice(error.message, true);
  }
});

elements.newUserNik.addEventListener('input', () => {
  const nik = elements.newUserNik.value.toUpperCase();
  elements.newUserNik.value = nik;
  elements.newUserPassword.value = nik;
});

elements.editUserNik.addEventListener('input', () => {
  elements.editUserNik.value = elements.editUserNik.value.toUpperCase();
});

elements.editUserForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearNotice();
  clearDialogError(elements.editUserError);

  const user = userBeingEdited;
  if (!user) {
    showDialogError(elements.editUserError, 'Pilih user yang akan diedit.');
    return;
  }

  let updated = false;
  try {
    await withLoading(
      () => window.todoApp.updateUser({
        userId: user.id,
        fullName: elements.editUserName.value.trim(),
        nik: elements.editUserNik.value.trim().toUpperCase(),
        email: elements.editUserEmail.value.trim(),
        role: elements.editUserRole.value,
      }),
      'Menyimpan perubahan user...',
    );
    updated = true;
    elements.editUserDialog.close();
    if (user.id === currentState.user.id) {
      await loadState();
    }
    await loadUsers();
    toast('Informasi user berhasil diperbarui.');
  } catch (error) {
    if (updated) {
      showNotice(
        `Perubahan tersimpan, tetapi data halaman gagal dimuat ulang: ${error.message}`,
        true,
      );
    } else {
      showDialogError(elements.editUserError, error.message);
    }
  }
});

elements.addUserForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearNotice();
  clearDialogError(elements.addUserError);

  let created = false;
  try {
    await withLoading(async () => {
      await window.todoApp.createUser({
        fullName: elements.newUserName.value.trim(),
        nik: elements.newUserNik.value.trim().toUpperCase(),
        email: elements.newUserEmail.value.trim(),
        role: elements.newUserRole.value,
      });
      created = true;
      elements.addUserDialog.close();
      elements.addUserForm.reset();
      await loadState();
    }, 'Membuat akun user...');
    await loadUsers();
    toast('User berhasil dibuat. Bagikan password awal melalui jalur yang aman.');
  } catch (error) {
    if (created) {
      showNotice(
        `User berhasil dibuat, tetapi data halaman gagal dimuat ulang: ${error.message}`,
        true,
      );
    } else {
      showDialogError(elements.addUserError, error.message);
    }
  }
});

elements.confirmDeleteUser.addEventListener('click', async () => {
  clearNotice();
  clearDialogError(elements.deleteUserError);
  const user = userBeingDeleted;
  if (!user) {
    showDialogError(elements.deleteUserError, 'Pilih user yang akan dihapus.');
    return;
  }

  let deleted = false;
  try {
    await withLoading(
      () => window.todoApp.deleteUser(user.id),
      'Menghapus user...',
    );
    deleted = true;
    elements.deleteUserDialog.close();
    await loadUsers();
    toast('User berhasil dihapus.');
  } catch (error) {
    if (deleted) {
      showNotice(
        `User berhasil dihapus, tetapi daftar user gagal dimuat ulang: ${error.message}`,
        true,
      );
    } else {
      showDialogError(elements.deleteUserError, error.message);
    }
  }
});

elements.exitFullScreen.addEventListener('click', async () => {
  try {
    await window.todoApp.exitFullScreen();
  } catch (error) {
    showNotice(error.message, true);
  }
});

window.todoApp.onFullScreenChanged((isFullScreen) => {
  elements.exitFullScreen.classList.toggle('hidden', !isFullScreen);
});

window.todoApp.onRecoveryStateChanged(async () => {
  try {
    await refreshState('Memverifikasi tautan reset...');
    if (currentState.passwordRecovery) {
      toast('Tautan reset valid. Silakan buat password baru.');
    }
  } catch (error) {
    showNotice(error.message, true);
  }
});

window.todoApp.onChangePasswordRequested(showChangePasswordDialog);

refreshState().catch((error) => {
  showNotice(error.message, true);
});

