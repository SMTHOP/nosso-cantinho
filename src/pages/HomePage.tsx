import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useCouple } from '../hooks/useCouple';
import { useHome } from '../hooks/useHome';
import { useNow } from '../hooks/useNow';
import { dayPeriod } from '../lib/dayPeriod';
import type { LogAction, Note, Paper, PetAction, Species } from '../lib/game';
import { LoadingScreen } from '../components/LoadingScreen';
import { LogoutButton } from '../components/LogoutButton';
import { Room } from '../components/house/Room';
import { PetSprite } from '../components/pet/PetSprite';
import { PetPanel } from '../components/pet/PetPanel';
import { AdoptPet } from '../components/pet/AdoptPet';
import { CactusSprite } from '../components/cactus/CactusSprite';
import { CactusPanel } from '../components/cactus/CactusPanel';
import { Avatars } from '../components/Avatars';
import { CareLog } from '../components/CareLog';
import { Toast, type ToastMessage } from '../components/Toast';
import { MoodPicker } from '../components/mood/MoodPicker';
import { NotesPanel } from '../components/notes/NotesPanel';
import { LetterModal } from '../components/notes/LetterModal';

interface Anim {
  action: LogAction;
  key: number;
}

export function HomePage() {
  const { loading, error, me, partner } = useCouple();
  const home = useHome(me?.couple_id);
  const localNow = useNow(30_000);
  const now = localNow + home.clockOffset; // relógio alinhado ao servidor (cooldowns)
  const period = dayPeriod(new Date(localNow)); // dia/noite pelo horário de quem vê

  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [openNote, setOpenNote] = useState<Note | null>(null);
  const anim = useAnimationFromLog(!home.loading, home.log[0]?.id, home.log[0]?.action);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const { callRpc } = home;
  const run = useCallback(
    async (fn: string, args?: Record<string, unknown>): Promise<boolean> => {
      setBusy(true);
      const res = await callRpc(fn, args);
      setToast({ id: Date.now(), text: res.message, ok: res.ok });
      setBusy(false);
      return res.ok;
    },
    [callRpc],
  );

  // Abrir uma cartinha recebida marca como lida (só o destinatário consegue).
  const openLetter = useCallback(
    (note: Note) => {
      setOpenNote(note);
      if (note.author_id !== me?.id && !note.read_at) callRpc('mark_note_read', { p_note_id: note.id });
    },
    [callRpc, me?.id],
  );
  const closeLetter = useCallback(() => setOpenNote(null), []);

  if (loading || (me && home.loading)) return <LoadingScreen text="Arrumando a casinha…" />;

  if (!me) {
    return (
      <Shell>
        {error ? (
          <p className="form-error">{error}</p>
        ) : (
          <section className="card">
            <h2>Essa conta ainda não mora aqui</h2>
            <p className="muted">Ela não está ligada a nenhum casal. Rode o script de seed no Supabase.</p>
          </section>
        )}
      </Shell>
    );
  }

  const { pet, cactus } = home;
  const adopted = pet?.status === 'adopted';
  const names = Object.fromEntries([me, partner].filter(Boolean).map((p) => [p!.id, p!.display_name]));
  const petAnim = anim && ['feed', 'play', 'pet', 'sleep'].includes(anim.action) ? (anim.action as PetAction) : null;
  const myMood = home.moods.find((m) => m.user_id === me.id) ?? null;
  const unread = home.notes.filter((n) => n.author_id !== me.id && !n.read_at);
  const oldestUnread = unread[unread.length - 1];
  const cactusAnim = anim && ['water', 'water_soggy', 'sun'].includes(anim.action) ? (anim.action as 'water') : null;

  return (
    <Shell>
      <div className="room-card">
        <Room
          period={period}
          unreadLetters={unread.length}
          onLetterClick={() => oldestUnread && openLetter(oldestUnread)}
          pet={adopted && pet ? <PetSprite species={pet.species} mood={pet.mood} anim={petAnim} animKey={anim?.key} /> : null}
          plant={
            cactus ? (
              <CactusSprite
                stage={cactus.stage}
                thirst={cactus.thirst}
                hasFlower={cactus.has_flower}
                inSun={cactus.in_sun}
                anim={cactusAnim}
                animKey={anim?.key}
              />
            ) : null
          }
        />
      </div>

      <Avatars me={me} partner={partner} moods={home.moods} now={localNow} />
      <MoodPicker
        key={myMood?.set_at ?? 'none'}
        myMood={myMood}
        now={localNow}
        busy={busy}
        onSave={(emoji, phrase) => run('set_mood', { p_emoji: emoji, p_phrase: phrase || null })}
      />
      {home.error && <p className="form-error">{home.error}</p>}

      {adopted && pet ? (
        <PetPanel pet={pet} now={now} busy={busy} onAction={(_a, rpc) => run(rpc)} />
      ) : (
        <AdoptPet
          pet={pet}
          myId={me.id}
          partnerName={partner?.display_name ?? 'a outra pessoa'}
          busy={busy}
          onPropose={(species: Species, name: string) => run('propose_pet', { p_species: species, p_name: name })}
          onAccept={() => run('accept_pet')}
        />
      )}

      {cactus && (
        <CactusPanel cactus={cactus} now={now} busy={busy} onWater={() => run('water_cactus')} onSun={() => run('sun_cactus')} />
      )}

      <NotesPanel
        notes={home.notes}
        myId={me.id}
        partnerName={partner?.display_name ?? 'a outra pessoa'}
        now={localNow}
        busy={busy}
        onSend={(body: string, paper: Paper) => run('send_note', { p_body: body, p_paper: paper })}
        onOpen={openLetter}
        onDelete={(n) => window.confirm('Apagar este bilhete para os dois?') && run('delete_note', { p_note_id: n.id })}
      />

      <CareLog entries={home.log} names={names} myId={me.id} now={localNow} />
      {openNote && (
        <LetterModal
          note={openNote}
          authorName={openNote.author_id === me.id ? 'Você' : (names[openNote.author_id] ?? 'Alguém')}
          now={localNow}
          onClose={closeLetter}
        />
      )}
      <Toast toast={toast} />
    </Shell>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <header className="topbar">
        <span className="brand">🏡 Nosso Cantinho</span>
        <LogoutButton />
      </header>
      <main className="content">{children}</main>
    </div>
  );
}

/**
 * Dispara a animação quando chega um registro NOVO no histórico — seja uma
 * ação minha ou da outra pessoa (via Realtime). Ignora o carregamento inicial.
 */
function useAnimationFromLog(
  ready: boolean,
  topId: number | undefined,
  action: LogAction | undefined,
): Anim | null {
  const lastId = useRef<number | undefined>(undefined);
  const initialized = useRef(false);
  const [anim, setAnim] = useState<Anim | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (!initialized.current) {
      initialized.current = true;
      lastId.current = topId;
      return;
    }
    if (topId !== undefined && topId !== lastId.current && action) {
      lastId.current = topId;
      setAnim({ action, key: topId });
      const t = window.setTimeout(() => setAnim(null), 1800);
      return () => window.clearTimeout(t);
    }
  }, [ready, topId, action]);

  return anim;
}
