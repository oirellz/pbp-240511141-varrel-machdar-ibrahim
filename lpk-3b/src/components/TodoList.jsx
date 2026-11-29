import TodoItem from './TodoItem.jsx';
export default function TodoList({ todos, onHapus, onToggle }) {
  if (!todos.length) return <p className="kosong">Belum ada tugas.</p>;
  return <ul className="list">{todos.map(todo => <TodoItem key={todo.id} todo={todo} onHapus={onHapus} onToggle={onToggle}/>)}</ul>;
}
