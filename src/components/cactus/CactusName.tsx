import { useState, type FormEvent } from 'react';

interface Props {
  name: string | null | undefined;
  detail: string;
  busy: boolean;
  onRename: (name: string) => Promise<boolean>;
}

/** Título do cacto, com o lápis para dar ou trocar o nome. */
export function CactusName({ name, detail, busy, onRename }: Props) {
  const [draft, setDraft] = useState<string | null>(null);

  if (draft === null) {
    return (
      <h2 className="panel-title">
        {name || 'Cacto'} <span className="muted panel-sub">{detail}</span>
        <button type="button" className="link-btn" onClick={() => setDraft(name ?? '')}>
          {name ? 'Trocar nome' : 'Dar um nome'}
        </button>
      </h2>
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const clean = draft!.trim();
    if (clean && (clean === name || (await onRename(clean)))) setDraft(null);
  }

  return (
    <form className="name-form" onSubmit={handleSubmit}>
      <input
        autoFocus
        aria-label="Nome do cacto"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && setDraft(null)}
        maxLength={24}
        placeholder="Ex.: Espetinho"
      />
      <button type="submit" className="btn btn-primary" disabled={busy || !draft.trim()}>
        Salvar
      </button>
      <button type="button" className="link-btn" onClick={() => setDraft(null)}>
        Cancelar
      </button>
    </form>
  );
}
