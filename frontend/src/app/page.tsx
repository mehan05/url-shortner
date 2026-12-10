import { Workspace } from '@/components/Workspace';

export default function HomePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-950">
          Shorten a link
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Create clean short links with optional custom aliases and expiration.
        </p>
      </div>
      <Workspace />
    </div>
  );
}
