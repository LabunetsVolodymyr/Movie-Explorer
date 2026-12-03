import { Link } from 'react-router';
import type { CastMember } from '../model/types';

export function CastList({ cast }: { cast: CastMember[] }) {
  return (
    <ul className="flex snap-x gap-3 overflow-x-auto pb-2" aria-label="Акторський склад">
      {cast.map((c) => (
        <li key={`${c.personId}-${c.character}`} className="w-28 shrink-0 snap-start">
          <Link to={`/people/${c.personId}`} className="group block rounded-lg focus-visible:outline-2 focus-visible:outline-brand-500">
            <div className="aspect-[2/3] overflow-hidden rounded-lg bg-zinc-200 dark:bg-zinc-800">
              {c.photoUrl ? (
                <img src={c.photoUrl} alt="" loading="lazy" className="size-full object-cover transition group-hover:scale-105" />
              ) : (
                <div className="flex size-full items-center justify-center text-3xl" aria-hidden="true">👤</div>
              )}
            </div>
            <p className="mt-1.5 line-clamp-1 text-sm font-medium group-hover:text-brand-600">{c.name}</p>
            <p className="line-clamp-1 text-xs text-zinc-500">{c.character || '—'}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
