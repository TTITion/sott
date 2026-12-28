import { useMemo, useState, type SubmitEvent } from 'react';
import { FaRegTrashAlt } from 'react-icons/fa';

import { Checkbox } from '@/components/checkbox';
import { useT } from '@/contexts/locale';
import { cn } from '@/helpers/styles';
import { useTodoStore } from '@/stores/todo';

import styles from '../tools.module.css';

export function TodoTool() {
  const { t } = useT();
  const [value, setValue] = useState('');
  const todos = useTodoStore(state => state.todos);
  const addTodo = useTodoStore(state => state.addTodo);
  const deleteTodo = useTodoStore(state => state.deleteTodo);
  const toggleTodo = useTodoStore(state => state.toggleTodo);
  const editTodo = useTodoStore(state => state.editTodo);
  const doneCount = useMemo(
    () => todos.filter(todo => todo.done).length,
    [todos],
  );

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!value.trim().length) return;
    addTodo(value.trim());
    setValue('');
  };

  return (
    <div className={styles.stack}>
      <form className={styles.todoForm} onSubmit={handleSubmit}>
        <input
          aria-label={t('todo.placeholder')}
          className={styles.todoInput}
          id="todo-input"
          name="todo"
          placeholder={t('todo.placeholder')}
          type="text"
          value={value}
          onChange={event => setValue(event.target.value)}
        />
        <button className={cn(styles.btn, styles.btnPrimary)} type="submit">
          {t('todo.add')}
        </button>
      </form>

      <div className={styles.todoHead}>
        <span>{t('todo.listTitle')}</span>
        {todos.length > 0 && (
          <span className="mono">
            {doneCount} / {todos.length}
          </span>
        )}
      </div>

      {todos.length === 0 ? (
        <p className={styles.todoEmpty}>{t('todo.empty')}</p>
      ) : (
        <ul className={styles.todoList}>
          {todos.map(todo => (
            <li className={styles.todoItem} key={todo.id}>
              <span className={styles.todoCheck}>
                <Checkbox
                  checked={todo.done}
                  onChange={() => toggleTodo(todo.id)}
                />
              </span>
              <input
                aria-label={t('todo.editAria', { name: todo.todo })}
                className={cn(styles.todoText, todo.done && styles.todoDone)}
                id={`todo-edit-${todo.id}`}
                name={`todo-${todo.id}`}
                type="text"
                value={todo.todo}
                onChange={event => editTodo(todo.id, event.target.value)}
              />
              <button
                aria-label={t('todo.delete')}
                className={styles.todoDelete}
                title={t('todo.delete')}
                type="button"
                onClick={() => deleteTodo(todo.id)}
              >
                <FaRegTrashAlt aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
