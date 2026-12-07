import { useState, useEffect, useRef } from 'react';
import './App.css';

const API = 'http://localhost:3001/api';

export default function App() {
  const [lists, setLists] = useState([]);
  const [activeListId, setActiveListId] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [newListName, setNewListName] = useState('');
  const [newTaskText, setNewTaskText] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [filter, setFilter] = useState('all');
  const [newTaskDue, setNewTaskDue] = useState('');
  const cancelledRef = useRef(false);

  // Load all lists when the page first opens
  useEffect(() => {
    loadLists();
  }, []);

  // Load tasks whenever the selected list changes
  useEffect(() => {
    if (activeListId) loadTasks(activeListId);
    else setTasks([]);
  }, [activeListId]);

  async function loadLists() {
    const res = await fetch(`${API}/lists`);
    const data = await res.json();
    setLists(data);
    if (data.length > 0 && !activeListId) setActiveListId(data[0].id);
  }

  async function loadTasks(listId) {
    const res = await fetch(`${API}/lists/${listId}/tasks`);
    setTasks(await res.json());
  }

  async function addList(e) {
    e.preventDefault();
    const name = newListName.trim();
    if (!name) return;
    const res = await fetch(`${API}/lists`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    const created = await res.json();
    setNewListName('');
    await loadLists();
    setActiveListId(created.id);
  }

  async function addTask(e) {
    e.preventDefault();
    const text = newTaskText.trim();
    if (!text || !activeListId) return;
    await fetch(`${API}/lists/${activeListId}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, due_date: newTaskDue }),
    });
    setNewTaskText('');
    setNewTaskDue('');
    loadTasks(activeListId);
  }

  async function toggleTask(task) {
    await fetch(`${API}/tasks/${task.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_done: !task.is_done }),
    });
    loadTasks(activeListId);
  }

  async function resetList() {
    await fetch(`${API}/lists/${activeListId}/reset`, { method: 'POST' });
    loadTasks(activeListId);
  }

  async function deleteTask(taskId) {
    await fetch(`${API}/tasks/${taskId}`, { method: 'DELETE' });
    loadTasks(activeListId);
  }

  async function deleteList() {
    if (!window.confirm(`Delete "${activeList.name}" and all its tasks?`)) return;
    await fetch(`${API}/lists/${activeListId}`, { method: 'DELETE' });
    const res = await fetch(`${API}/lists`);
    const data = await res.json();
    setLists(data);
    setActiveListId(data.length > 0 ? data[0].id : null);
  }

  async function clearCompleted() {
    await fetch(`${API}/lists/${activeListId}/completed`, { method: 'DELETE' });
    loadTasks(activeListId);
  }

  function startEdit(task) {
    cancelledRef.current = false;
    setEditingId(task.id);
    setEditText(task.text);
  }

  function cancelEdit() {
    cancelledRef.current = true;
    setEditingId(null);
  }

  async function saveEdit() {
    if (cancelledRef.current) {
      cancelledRef.current = false;
      return;
    }
    const id = editingId;
    const text = editText.trim();
    setEditingId(null);
    if (!id || !text) return;
    await fetch(`${API}/tasks/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    loadTasks(activeListId);
  }

  async function updateDue(task, value) {
    await fetch(`${API}/tasks/${task.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ due_date: value }),
    });
    loadTasks(activeListId);
  }

  const activeList = lists.find((l) => l.id === activeListId);
  const doneCount = tasks.filter((t) => t.is_done).length;

  const visibleTasks = tasks.filter((t) => {
    if (filter === 'active') return !t.is_done;
    if (filter === 'done') return !!t.is_done;
    return true;
  });

  const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time
  const isOverdue = (task) =>
    task.due_date && task.due_date < today && !task.is_done;

  return (
    <div className="app">
      <aside className="sidebar">
        <h2>My Lists</h2>
        <ul>
          {lists.map((list) => (
            <li key={list.id}>
              <button
                className={list.id === activeListId ? 'list-btn active' : 'list-btn'}
                onClick={() => setActiveListId(list.id)}
              >
                {list.name}
              </button>
            </li>
          ))}
        </ul>
        <form onSubmit={addList} className="inline-form">
          <input
            value={newListName}
            onChange={(e) => setNewListName(e.target.value)}
            placeholder="New list name"
          />
          <button type="submit">Add</button>
        </form>
      </aside>

      <main className="main">
        {!activeList ? (
          <p className="empty">Create a list to get started.</p>
        ) : (
          <>
            <div className="main-header">
              <h1>{activeList.name}</h1>
              <div className="header-actions">
                <button onClick={clearCompleted} disabled={doneCount === 0}>
                  Clear completed
                </button>
                <button onClick={resetList} disabled={doneCount === 0}>
                  Reset list
                </button>
                <button onClick={deleteList}>Delete list</button>
              </div>
            </div>
            <p className="progress">
              {doneCount} of {tasks.length} done
            </p>

            <div className="filters">
              {[
                ['all', 'All'],
                ['active', 'Active'],
                ['done', 'Done'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  className={filter === value ? 'filter-btn active' : 'filter-btn'}
                  onClick={() => setFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={addTask} className="inline-form">
              <input
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                placeholder="Add a task"
              />
              <input
                type="date"
                value={newTaskDue}
                onChange={(e) => setNewTaskDue(e.target.value)}
              />
              <button type="submit">Add</button>
            </form>

            <ul className="tasks">
              {visibleTasks.map((task) => (
                <li
                  key={task.id}
                  className={`${task.is_done ? 'done' : ''} ${isOverdue(task) ? 'overdue' : ''}`}
                >
                  {editingId === task.id ? (
                    <input
                      className="edit-input"
                      autoFocus
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      onBlur={saveEdit}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveEdit();
                        if (e.key === 'Escape') cancelEdit();
                      }}
                    />
                  ) : (
                    <label>
                      <input
                        type="checkbox"
                        checked={!!task.is_done}
                        onChange={() => toggleTask(task)}
                      />
                      <span onDoubleClick={() => startEdit(task)}>{task.text}</span>
                    </label>
                  )}
                  <input
                    type="date"
                    className="due-input"
                    value={task.due_date || ''}
                    onChange={(e) => updateDue(task, e.target.value)}
                    aria-label="Due date"
                  />
                  <button onClick={() => deleteTask(task.id)} aria-label="Delete task">
                    ✕
                  </button>
                </li>
              ))}
              {tasks.length > 0 && visibleTasks.length === 0 && (
                <p className="empty">No {filter} tasks.</p>
              )}
            </ul>
          </>
        )}
      </main>
    </div>
  );
}