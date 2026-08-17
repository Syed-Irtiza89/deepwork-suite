import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Task } from '../storage';

type TasksProps = {
  tasks: Task[];
  activeTaskId: string | null;
  onSelect: (id: string) => void;
  onAdd: (title: string, tags: string[]) => void;
  onToggleDone: (id: string) => void;
  onRemove: (id: string) => void;
};

export default function Tasks({
  tasks,
  activeTaskId,
  onSelect,
  onAdd,
  onToggleDone,
  onRemove,
}: TasksProps) {
  const [title, setTitle] = useState('');
  const [tagDraft, setTagDraft] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextTitle = title.trim();
    if (!nextTitle) return;
    const tags = tagDraft
      .split(',')
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0);
    onAdd(nextTitle, tags);
    setTitle('');
    setTagDraft('');
  }

  return (
    <section className="rounded-[2rem] bg-cream/80 p-6 ring-1 ring-ink/8">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-2xl text-ink">Tasks</h2>
        <p className="text-xs tracking-[0.18em] text-moss uppercase">Choose a thread</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-2">
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="What deserves this hour?"
          className="w-full rounded-2xl bg-sand px-4 py-3 text-sm text-ink outline-none ring-1 ring-ink/10 placeholder:text-ink/35 focus:ring-ink/30"
        />
        <div className="flex gap-2">
          <input
            value={tagDraft}
            onChange={(event) => setTagDraft(event.target.value)}
            placeholder="tags, comma separated"
            className="min-w-0 flex-1 rounded-2xl bg-sand px-4 py-2.5 text-sm text-ink outline-none ring-1 ring-ink/10 placeholder:text-ink/35 focus:ring-ink/30"
          />
          <button
            type="submit"
            className="rounded-2xl bg-ink px-4 py-2.5 text-sm text-sand transition hover:bg-ink-soft"
          >
            Add
          </button>
        </div>
      </form>

      <ul className="mt-5 space-y-2">
        {tasks.map((task) => {
          const active = task.id === activeTaskId;
          return (
            <li
              key={task.id}
              className={`rounded-2xl px-3 py-3 transition ${
                active ? 'bg-ink text-sand' : 'bg-sand/80 text-ink hover:bg-sage/40'
              }`}
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  aria-label={task.done ? 'Mark as open' : 'Mark as done'}
                  onClick={() => onToggleDone(task.id)}
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    active ? 'border-sand/50' : 'border-ink/30'
                  } ${task.done ? (active ? 'bg-sand' : 'bg-ink') : ''}`}
                >
                  {task.done ? (
                    <span className={`block h-1.5 w-1.5 rounded-full ${active ? 'bg-ink' : 'bg-sand'}`} />
                  ) : null}
                </button>
                <button
                  type="button"
                  onClick={() => onSelect(task.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className={`text-sm leading-snug ${task.done ? 'line-through opacity-60' : ''}`}>
                    {task.title}
                  </p>
                  {task.tags.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {task.tags.map((tag) => (
                        <span
                          key={tag}
                          className={`rounded-full px-2 py-0.5 text-[11px] tracking-wide ${
                            active ? 'bg-sand/15 text-sand' : 'bg-sage/70 text-ink-soft'
                          }`}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${task.title}`}
                  onClick={() => onRemove(task.id)}
                  className={`shrink-0 text-lg leading-none ${active ? 'text-sand/70' : 'text-ink/40'} hover:opacity-100`}
                >
                  ×
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
