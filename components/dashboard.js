window.Steel2Todo = window.Steel2Todo || {};

window.Steel2Todo.dashboard = {
  renderStats(container, todos) {
    const today = new Date();
    const todayString = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0'),
    ].join('-');
    const oneYearAgo = new Date(today);
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

    const completed = todos.filter((todo) => todo.status === 'done').length;
    const activeCount = todos.filter((todo) => todo.status !== 'cancelled').length;
    const inProgress = todos.filter((todo) => todo.status === 'in_progress').length;
    const createdWithinOneYear = todos.filter((todo) =>
      todo.created_at && new Date(todo.created_at) >= oneYearAgo
    ).length;
    const open = todos.filter((todo) => {
      if (!['open', 'in_progress'].includes(todo.status)) {
        return false;
      }

      const dueDate = todo.recovery_date || todo.original_due_date;
      return dueDate && dueDate >= todayString;
    }).length;
    const openDelay = todos.filter((todo) => {
      const dueDate = todo.recovery_date || todo.original_due_date;
      return ['open', 'in_progress'].includes(todo.status) &&
        dueDate &&
        dueDate < todayString;
    }).length;
    const completionRate = activeCount
      ? Math.round((completed / activeCount) * 100)
      : 0;

    const cards = [
      {
        label: 'Todo 1 tahun terakhir',
        value: createdWithinOneYear,
        detail: 'Semua status berdasarkan tanggal dibuat',
      },
      { label: 'Semua Open', value: open, detail: 'Belum melewati due date efektif' },
      { label: 'Dikerjakan', value: inProgress, detail: 'Sedang berlangsung' },
      { label: 'Semua Open Delay', value: openDelay, detail: 'Due date efektif sebelum hari ini' },
      { label: 'Selesai', value: completed, detail: `${completionRate}% dari todo aktif` },
    ];

    container.replaceChildren();
    for (const cardData of cards) {
      const card = document.createElement('article');
      card.className = 'stat-card';

      const label = document.createElement('p');
      label.className = 'stat-label';
      label.textContent = cardData.label;

      const value = document.createElement('strong');
      value.className = 'stat-value';
      value.textContent = String(cardData.value);

      const detail = document.createElement('p');
      detail.className = 'stat-detail';
      detail.textContent = cardData.detail;

      card.append(label, value, detail);
      container.append(card);
    }
  },

  renderCharts(todos, elements) {
    const statusItems = [
      { key: 'open', label: 'Terbuka', color: '#e3a23b' },
      { key: 'in_progress', label: 'Dikerjakan', color: '#4d79d8' },
      { key: 'done', label: 'Selesai', color: '#169b77' },
      { key: 'cancelled', label: 'Dibatalkan', color: '#a5b0ba' },
    ].map((item) => ({
      ...item,
      count: todos.filter((todo) => todo.status === item.key).length,
    }));

    elements.statusTotal.textContent = String(todos.length);
    let startAngle = 0;
    const gradient = statusItems.map((item) => {
      const endAngle = todos.length
        ? startAngle + (item.count / todos.length) * 360
        : 360;
      const segment = `${item.color} ${startAngle}deg ${endAngle}deg`;
      startAngle = endAngle;
      return segment;
    });
    elements.statusDonut.style.background = `conic-gradient(${gradient.join(', ')})`;

    elements.statusLegend.replaceChildren();
    for (const item of statusItems) {
      const row = document.createElement('div');
      row.className = 'legend-row';

      const label = document.createElement('span');
      label.className = 'legend-label';
      const swatch = document.createElement('span');
      swatch.className = 'legend-swatch';
      swatch.style.backgroundColor = item.color;
      const name = document.createElement('span');
      name.textContent = item.label;
      label.append(swatch, name);

      const count = document.createElement('strong');
      count.textContent = String(item.count);
      row.append(label, count);
      elements.statusLegend.append(row);
    }

    const today = new Date();
    const todayString = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0'),
    ].join('-');
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);
    const nextWeekString = [
      nextWeek.getFullYear(),
      String(nextWeek.getMonth() + 1).padStart(2, '0'),
      String(nextWeek.getDate()).padStart(2, '0'),
    ].join('-');

    const employees = elements.profile?.role === 'staff'
      ? [elements.profile]
      : elements.staff || [];
    renderStaffWorkChart(todos, employees, elements.staffWorkChart, todayString);

    const activeTodos = todos.filter((todo) => todo.status !== 'cancelled');
    const deadlineItems = [
      {
        label: 'Terlambat',
        color: '#d9584f',
        count: activeTodos.filter((todo) => {
          const dueDate = todo.recovery_date || todo.original_due_date;
          return todo.status !== 'done' && dueDate < todayString;
        }).length,
      },
      {
        label: 'Jatuh tempo ≤ 7 hari',
        color: '#e3a23b',
        count: activeTodos.filter((todo) => {
          const dueDate = todo.recovery_date || todo.original_due_date;
          return todo.status !== 'done' &&
            dueDate >= todayString &&
            dueDate <= nextWeekString;
        }).length,
      },
      {
        label: 'Lebih dari 7 hari',
        color: '#4d79d8',
        count: activeTodos.filter((todo) => {
          const dueDate = todo.recovery_date || todo.original_due_date;
          return todo.status !== 'done' && dueDate > nextWeekString;
        }).length,
      },
      {
        label: 'Selesai',
        color: '#169b77',
        count: activeTodos.filter((todo) => todo.status === 'done').length,
      },
    ];

    elements.deadlineChart.replaceChildren();
    for (const item of deadlineItems) {
      const row = document.createElement('div');
      row.className = 'deadline-row';

      const heading = document.createElement('div');
      heading.className = 'deadline-heading';
      const label = document.createElement('span');
      label.textContent = item.label;
      const count = document.createElement('strong');
      count.textContent = String(item.count);
      heading.append(label, count);

      const track = document.createElement('div');
      track.className = 'deadline-track';
      track.setAttribute('role', 'img');
      track.setAttribute('aria-label', `${item.label}: ${item.count}`);
      const bar = document.createElement('span');
      bar.className = 'deadline-bar';
      bar.style.backgroundColor = item.color;
      bar.style.width = activeTodos.length
        ? `${(item.count / activeTodos.length) * 100}%`
        : '0%';
      track.append(bar);
      row.append(heading, track);
      elements.deadlineChart.append(row);
    }
  },
};

function renderStaffWorkChart(todos, employees, container, todayString) {
  container.replaceChildren();
  if (employees.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'Belum ada data staff untuk ditampilkan.';
    container.append(empty);
    return;
  }

  const categories = [
    { key: 'open', label: 'Open', color: '#4d79d8' },
    { key: 'delayed', label: 'Open Delay', color: '#d9584f' },
    { key: 'closed', label: 'Close', color: '#169b77' },
    { key: 'cancelled', label: 'Cancelled', color: '#a5b0ba' },
  ];
  const employeeRows = employees.map((employee) => {
    const counts = { open: 0, delayed: 0, closed: 0, cancelled: 0 };
    for (const todo of todos) {
      if (todo.assigned_to !== employee.id) {
        continue;
      }

      if (todo.status === 'done') {
        counts.closed += 1;
      } else if (todo.status === 'cancelled') {
        counts.cancelled += 1;
      } else {
        const dueDate = todo.recovery_date || todo.original_due_date;
        counts[dueDate && dueDate < todayString ? 'delayed' : 'open'] += 1;
      }
    }

    return {
      employee,
      counts,
      total: Object.values(counts).reduce((sum, count) => sum + count, 0),
    };
  });
  const maxTotal = Math.max(1, ...employeeRows.map((row) => row.total));

  const legend = document.createElement('div');
  legend.className = 'staff-work-legend';
  for (const category of categories) {
    const item = document.createElement('span');
    item.className = 'staff-work-legend-item';
    const swatch = document.createElement('span');
    swatch.className = 'legend-swatch';
    swatch.style.backgroundColor = category.color;
    const label = document.createElement('span');
    label.textContent = category.label;
    item.append(swatch, label);
    legend.append(item);
  }

  const rows = document.createElement('div');
  rows.className = 'staff-work-rows';
  for (const rowData of employeeRows) {
    const row = document.createElement('div');
    row.className = 'staff-work-row';

    const name = document.createElement('span');
    name.className = 'staff-work-name';
    name.textContent = rowData.employee.full_name || 'Staff';

    const track = document.createElement('div');
    track.className = 'staff-work-track';
    track.setAttribute('role', 'img');
    track.setAttribute(
      'aria-label',
      `${name.textContent}: ${categories.map(
        (category) => `${category.label} ${rowData.counts[category.key]}`,
      ).join(', ')}`,
    );
    for (const category of categories) {
      const count = rowData.counts[category.key];
      if (count === 0) {
        continue;
      }
      const segment = document.createElement('span');
      segment.className = `staff-work-segment staff-work-${category.key}`;
      segment.style.width = `${(count / maxTotal) * 100}%`;
      segment.style.backgroundColor = category.color;
      segment.title = `${category.label}: ${count}`;
      track.append(segment);
    }

    const total = document.createElement('strong');
    total.className = 'staff-work-total';
    total.textContent = String(rowData.total);
    row.append(name, track, total);
    rows.append(row);
  }

  container.append(legend, rows);
}
