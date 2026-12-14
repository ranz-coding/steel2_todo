window.Steel2Todo = window.Steel2Todo || {};

window.Steel2Todo.todoList = {
  render(container, todos, options = {}) {
    const {
      assigneeNames = new Map(),
      emptyMessage = 'Belum ada todo.',
      onRevise,
      onStatusChange,
      shopNames = new Map(),
      showActions = true,
      showRevisionAction = false,
      canChangeTodo = () => true,
      showAssignee = false,
      showShop = false,
    } = options;
    const statusLabels = {
      open: 'Terbuka',
      in_progress: 'Dikerjakan',
      done: 'Selesai',
      cancelled: 'Dibatalkan',
    };

    container.replaceChildren();
    if (todos.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = emptyMessage;
      container.append(empty);
      return;
    }

    for (const todo of todos) {
      const card = document.createElement('article');
      card.className = 'todo-card';

      const heading = document.createElement('div');
      heading.className = 'todo-heading';

      const titleBlock = document.createElement('div');
      const title = document.createElement('h3');
      title.textContent = todo.title;
      titleBlock.append(title);

      if (todo.description) {
        const description = document.createElement('p');
        description.className = 'todo-description';
        description.textContent = todo.description;
        titleBlock.append(description);
      }

      const status = document.createElement('span');
      status.className = `status${todo.status === 'done' ? ' status-done' : ''}`;
      status.textContent = statusLabels[todo.status] || todo.status;
      heading.append(titleBlock, status);

      const dates = document.createElement('div');
      dates.className = 'dates';
      if (showShop) {
        addDateItem(dates, 'Shop', shopNames.get(todo.shop_id) || '—', 'shop-tag');
      }
      addDateItem(dates, 'Original', todo.original_due_date);
      addDateItem(dates, 'Recovery', todo.recovery_date || todo.original_due_date);
      addDateItem(dates, 'Actual', todo.actual_date);

      if (showAssignee) {
        const assignee = document.createElement('span');
        const label = document.createElement('strong');
        label.textContent = 'Penanggung jawab: ';
        assignee.append(
          label,
          document.createTextNode(assigneeNames.get(todo.assigned_to) || 'Tidak diketahui'),
        );
        dates.append(assignee);
      }

      const footer = document.createElement('div');
      footer.className = 'todo-footer';
      const actions = document.createElement('div');
      actions.className = 'actions';
      const canChange = canChangeTodo(todo);

      if (todo.status !== 'done' && (showActions || showRevisionAction)) {
        actions.append(createRevisionButton(todo, onRevise, canChange));
      }

      if (showActions && canChange && (todo.status === 'open' || todo.status === 'in_progress')) {
        actions.append(createButton(
          'Tandai selesai',
          () => onStatusChange?.(todo, 'done'),
        ));
      } else if (showActions && canChange && todo.status === 'done') {
        actions.append(createButton(
          'Buka kembali',
          () => onStatusChange?.(todo, 'open'),
        ));
      }

      if (actions.childElementCount > 0) {
        footer.append(actions);
        card.append(heading, dates, footer);
      } else {
        card.append(heading, dates);
      }
      container.append(card);
    }
  },

  renderTable(container, todos, options = {}) {
    const {
      assigneeNames = new Map(),
      canChangeTodo = () => true,
      onRevise,
      onStatusChange,
      shopNames = new Map(),
      showAssignee = false,
      showShop = false,
    } = options;
    container.replaceChildren();

    if (todos.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = 'Tidak ada todo yang cocok dengan filter ini.';
      container.append(empty);
      return;
    }

    const table = document.createElement('table');
    table.className = 'data-table todo-data-table';
    const header = document.createElement('thead');
    const headerRow = document.createElement('tr');
    const columns = [
      'Todo',
      ...(showShop ? ['Shop'] : []),
      ...(showAssignee ? ['PIC'] : []),
      'Status',
      'Original due date',
      'Recovery date',
      'Actual date',
      'Action',
    ];
    for (const column of columns) {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = column;
      headerRow.append(cell);
    }
    header.append(headerRow);

    const body = document.createElement('tbody');
    for (const todo of todos) {
      const row = document.createElement('tr');
      const titleCell = document.createElement('td');
      const title = document.createElement('strong');
      title.textContent = todo.title;
      titleCell.append(title);
      if (todo.description) {
        const description = document.createElement('p');
        description.className = 'table-description';
        description.textContent = todo.description;
        titleCell.append(description);
      }
      row.append(titleCell);

      if (showShop) {
        row.append(createTextCell(shopNames.get(todo.shop_id) || '—'));
      }

      if (showAssignee) {
        const assigneeCell = document.createElement('td');
        assigneeCell.textContent = assigneeNames.get(todo.assigned_to) || 'Tidak diketahui';
        row.append(assigneeCell);
      }

      const statusCell = document.createElement('td');
      const status = document.createElement('span');
      const dueDate = todo.recovery_date || todo.original_due_date;
      const isDelayed = ['open', 'in_progress'].includes(todo.status) &&
        dueDate && dueDate < getToday();
      status.className = `status${todo.status === 'done' ? ' status-done' : ''}${
        isDelayed ? ' status-delayed' : ''
      }`;
      status.textContent = isDelayed ? 'Open Delay' : (
        todo.status === 'done'
          ? 'Close'
          : todo.status === 'cancelled'
          ? 'Cancelled'
          : 'Open'
      );
      statusCell.append(status);
      row.append(statusCell);

      const originalDueDateCell = createTextCell(formatDate(todo.original_due_date));
      const recoveryDateCell = createTextCell(formatDate(todo.recovery_date));
      if (isDelayed) {
        (todo.recovery_date ? recoveryDateCell : originalDueDateCell)
          .classList.add('date-delayed');
      }
      row.append(
        originalDueDateCell,
        recoveryDateCell,
        createTextCell(formatDate(todo.actual_date)),
      );

      const actionCell = document.createElement('td');
      const actions = document.createElement('div');
      actions.className = 'table-actions';
      const canChange = canChangeTodo(todo);
      if (todo.status !== 'done') {
        actions.append(createRevisionButton(todo, onRevise, canChange));
      }
      if (canChange) {
        if (todo.status === 'open' || todo.status === 'in_progress') {
          actions.append(createButton(
            'Tandai selesai',
            () => onStatusChange?.(todo, 'done'),
          ));
        } else if (todo.status === 'done') {
          actions.append(createButton(
            'Buka kembali',
            () => onStatusChange?.(todo, 'open'),
          ));
        }
      }
      if (actions.childElementCount === 0) {
        actions.textContent = '—';
      }
      actionCell.append(actions);
      row.append(actionCell);
      body.append(row);
    }

    table.append(header, body);
    container.append(table);
  },

  renderLogTable(container, logs) {
    container.replaceChildren();
    if (logs.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = 'Belum ada log revisi due date.';
      container.append(empty);
      return;
    }

    const table = document.createElement('table');
    table.className = 'data-table';
    const header = document.createElement('thead');
    const headerRow = document.createElement('tr');
    for (const column of ['Todo', 'Tanggal perubahan', 'Due date sebelumnya', 'Due date baru', 'Diubah oleh', 'Alasan']) {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = column;
      headerRow.append(cell);
    }
    header.append(headerRow);

    const body = document.createElement('tbody');
    for (const log of logs) {
      const row = document.createElement('tr');
      const newDueDate = log.revised_due_date
        ? formatDate(log.revised_due_date)
        : `Original (${formatDate(log.original_due_date)})`;
      row.append(
        createTextCell(log.todo_title || 'Todo'),
        createTextCell(formatDateTime(log.changed_at)),
        createTextCell(formatDate(log.previous_due_date)),
        createTextCell(newDueDate),
        createTextCell(log.changed_by_name || '—'),
        createTextCell(log.reason || '—'),
      );
      body.append(row);
    }

    table.append(header, body);
    container.append(table);
  },
};

function addDateItem(container, label, value, className = '') {
  const item = document.createElement('span');
  item.className = className;
  const strong = document.createElement('strong');
  strong.textContent = `${label}: `;
  item.append(strong, document.createTextNode(formatDate(value)));
  container.append(item);
}

function formatDate(value) {
  if (!value) {
    return '—';
  }

  const [year, month, day] = value.slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}

function createButton(label, onClick) {
  const button = document.createElement('button');
  button.className = 'button button-small';
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', onClick);
  return button;
}

function createRevisionButton(todo, onRevise, canChange) {
  const button = createButton('Revisi due date', () => onRevise?.(todo));
  button.disabled = !canChange;
  if (!canChange) {
    button.title = 'Revisi hanya untuk PIC terkait, supervisor, atau manager.';
  }
  return button;
}

function createTextCell(value) {
  const cell = document.createElement('td');
  cell.textContent = value;
  return cell;
}

function formatDateTime(value) {
  return value ? new Date(value).toLocaleString() : '—';
}

function getToday() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}
