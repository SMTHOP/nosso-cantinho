import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useCouple } from '../hooks/useCouple';
import { useHome } from '../hooks/useHome';
import { useAffections } from '../hooks/useAffections';
import { useHearts } from '../hooks/useHearts';
import { useGifts } from '../hooks/useGifts';
import { useShop } from '../hooks/useShop';
import { useNow } from '../hooks/useNow';
import { dayPeriod } from '../lib/dayPeriod';
import { SPECIES, type LogAction, type Mood, type Note, type Paper, type PetAction, type Species } from '../lib/game';
import { AFFECTIONS, type AffectionKind } from '../lib/affection';
import type { Gift, GiftKind } from '../lib/gifts';
import { ITEM_LABEL, type Decor } from '../lib/shop';
import { notifyPartner, refreshPush } from '../lib/push';
import { isToday } from '../lib/time';
import { parseAvatar, type Avatar } from '../lib/avatar';
import { LoadingScreen } from '../components/LoadingScreen';
import { LogoutButton } from '../components/LogoutButton';
import { Room } from '../components/house/Room';
import { CareCard } from '../components/house/CareCard';
import { PetSprite } from '../components/pet/PetSprite';
import { PetPanel } from '../components/pet/PetPanel';
import { AdoptPet } from '../components/pet/AdoptPet';
import { CactusSprite } from '../components/cactus/CactusSprite';
import { CactusPanel } from '../components/cactus/CactusPanel';
import { Avatars } from '../components/Avatars';
import { AvatarEditor } from '../components/avatar/AvatarEditor';
import { CareLog } from '../components/CareLog';
import { Toast, type ToastMessage } from '../components/Toast';
import { MoodPicker } from '../components/mood/MoodPicker';
import { NotesPanel } from '../components/notes/NotesPanel';
import { LetterModal } from '../components/notes/LetterModal';
import { PushCard } from '../components/notes/PushCard';
import { AffectionPanel } from '../components/affection/AffectionPanel';
import { AffectionModal } from '../components/affection/AffectionModal';
import { HeartCounter } from '../components/hearts/HeartCounter';
import { HeartsModal } from '../components/hearts/HeartsModal';
import { GiftModal } from '../components/gifts/GiftModal';
import { GiftsPanel } from '../components/gifts/GiftsPanel';
import { ShopPanel } from '../components/shop/ShopPanel';
import { TabBar } from '../components/TabBar';

interface AffectionScreen {
  kind: AffectionKind;
  mine: boolean;
  others: number;
}

interface Anim {
  action: LogAction;
  key: number;
}

export function HomePage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { loading, error, me, partner, setMyAvatar } = useCouple();
  const home = useHome(me?.couple_id);
  const affections = useAffections(me?.couple_id);
  const { hearts, refresh: refreshHearts } = useHearts(me?.couple_id);
  const { shop, refresh: refreshShop } = useShop(me?.couple_id);
  const { gifts, refresh: refreshGifts, loadMore: loadMoreGifts } = useGifts(me?.couple_id);
  const [openGift, setOpenGift] = useState<Gift | null>(null);
  const [showHearts, setShowHearts] = useState(false);
  const closeHearts = useCallback(() => setShowHearts(false), []);
  const localNow = useNow(30_000);
  const now = localNow + home.clockOffset; // relógio alinhado ao servidor (cooldowns)
  const period = dayPeriod(new Date(localNow)); // dia/noite pelo horário de quem vê

  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [editingAvatar, setEditingAvatar] = useState(false);
  const [openNote, setOpenNote] = useState<Note | null>(null);
  const anim = useAnimationFromLog(!home.loading, home.log[0]?.id, home.log[0]?.action);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    window.scrollTo(0, 0); // com chaves: em navegadores novos o scrollTo devolve uma Promise
  }, [pathname]);

  // Renova o registro de avisos e escuta o toque na notificação (service worker).
  const myId = me?.id;
  useEffect(() => {
    if (!myId) return;
    refreshPush();
    const onMessage = (e: MessageEvent) => e.data?.type === 'open' && navigate(e.data.path);
    navigator.serviceWorker?.addEventListener('message', onMessage);
    return () => navigator.serviceWorker?.removeEventListener('message', onMessage);
  }, [myId, navigate]);

  const showToast = useCallback((text: string, ok: boolean) => setToast({ id: Date.now(), text, ok }), []);

  // Bilhete novo com o app aberto: avisa na tela também.
  const newestReceived = home.notes.find((n) => n.author_id !== myId && !n.read_at)?.id ?? 0;
  const lastReceived = useRef<number | null>(null);
  useEffect(() => {
    if (home.loading) return;
    if (lastReceived.current !== null && newestReceived > lastReceived.current) showToast('Chegou um bilhetinho! 💌', true);
    lastReceived.current = Math.max(lastReceived.current ?? 0, newestReceived);
  }, [home.loading, newestReceived, showToast]);

  // Qualquer ação pode render um coração: confere o cofrinho logo em seguida.
  const { callRpc: callHomeRpc } = home;
  const callRpc = useCallback(
    async (fn: string, args?: Record<string, unknown>) => {
      const res = await callHomeRpc(fn, args);
      refreshHearts();
      if (fn === 'buy_item' || fn === 'set_decor') await refreshShop();
      return res;
    },
    [callHomeRpc, refreshHearts, refreshShop],
  );

  // Compra nova (minha ou da outra pessoa): o saldo mudou; se não fui eu, conta aqui.
  const newestPurchase = shop?.purchases[0];
  const lastPurchase = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (!shop) return;
    const id = newestPurchase?.item_id ?? null;
    if (lastPurchase.current !== undefined && newestPurchase && id !== lastPurchase.current) {
      refreshHearts();
      if (newestPurchase.buyer_id !== myId) {
        showToast(`${partner?.display_name ?? 'Seu amor'} comprou: ${ITEM_LABEL[newestPurchase.item_id] ?? 'uma novidade'} 🛍️`, true);
      }
    }
    lastPurchase.current = id;
  }, [shop, newestPurchase, myId, partner?.display_name, refreshHearts, showToast]);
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

  const sendNote = useCallback(
    async (body: string, paper: Paper) => {
      const ok = await run('send_note', { p_body: body, p_paper: paper });
      if (ok) notifyPartner('note');
      return ok;
    },
    [run],
  );

  // Abrir uma cartinha recebida marca como lida (só o destinatário consegue).
  const openLetter = useCallback(
    (note: Note) => {
      setOpenNote(note);
      if (note.author_id !== me?.id && !note.read_at) callRpc('mark_note_read', { p_note_id: note.id });
    },
    [callRpc, me?.id],
  );

  // ---- Presentes ----
  const closeGift = useCallback(() => setOpenGift(null), []);
  const sendGift = useCallback(
    async (kind: GiftKind, message: string) => {
      const ok = await run('send_gift', { p_kind: kind, p_message: message || null });
      if (ok) {
        notifyPartner('gift');
        refreshGifts();
      }
      return ok;
    },
    [run, refreshGifts],
  );
  const unwrapGift = useCallback(
    async (id: number) => {
      const res = await callRpc('open_gift', { p_gift_id: id });
      if (res.ok) notifyPartner('gift-opened');
      refreshGifts();
    },
    [callRpc, refreshGifts],
  );

  // Com o app aberto: conta na tela que chegou presente ou que abriram o meu.
  const partnerFirst = partner?.display_name ?? 'Seu amor';
  // Presente novo de qualquer um dos dois gasta do cofrinho: confere o saldo.
  const latestGiftId = gifts?.items[0]?.id;
  useEffect(() => {
    if (latestGiftId) refreshHearts();
  }, [latestGiftId, refreshHearts]);
  const newestGift = gifts?.items.find((g) => g.sender_id !== myId && !g.opened_at)?.id ?? 0;
  const lastOpened = gifts?.items.reduce((last, g) => (g.sender_id === myId && g.opened_at && g.opened_at > last ? g.opened_at : last), '') ?? '';
  const knownGifts = useRef<{ newest: number; opened: string } | null>(null);
  useEffect(() => {
    if (!gifts) return;
    const before = knownGifts.current;
    if (before && newestGift > before.newest) showToast('Chegou um presente! 🎁', true);
    else if (before && lastOpened > before.opened) showToast(`${partnerFirst} abriu o seu presente 🎀`, true);
    knownGifts.current = { newest: Math.max(before?.newest ?? 0, newestGift), opened: lastOpened };
  }, [gifts, newestGift, lastOpened, partnerFirst, showToast]);

  // ---- Carinhos ----
  const [affection, setAffection] = useState<AffectionScreen | null>(null);
  const closeAffection = useCallback(() => setAffection(null), []);
  const { items: affectionItems, ready: affectionsReady, refresh: refreshAffections } = affections;

  const sendAffection = useCallback(
    async (kind: AffectionKind) => {
      const ok = await run('send_affection', { p_kind: kind });
      if (ok) {
        notifyPartner('affection');
        refreshAffections();
      }
      return ok;
    },
    [run, refreshAffections],
  );

  // Chegou carinho: mostra a animação (uma tela só para todos os que se
  // juntaram) assim que não houver outra janela aberta, e avisa quem mandou.
  const lastShown = useRef(0);
  useEffect(() => {
    if (!myId || affection || openNote || editingAvatar || showHearts || openGift || document.visibilityState !== 'visible') return;
    const waiting = affectionItems.filter((a) => a.sender_id !== myId && !a.seen_at && a.id > lastShown.current && a.kind in AFFECTIONS);
    if (!waiting.length) return;
    const [newest] = waiting;
    lastShown.current = newest.id;
    setAffection({ kind: newest.kind, mine: false, others: waiting.length - 1 });
    callRpc('mark_affections_seen', { p_up_to: newest.id }).then((res) => res.ok && notifyPartner('affection-seen'));
  }, [myId, affectionItems, affection, openNote, editingAvatar, showHearts, openGift, callRpc]);

  // A outra pessoa viu o meu carinho com o app aberto: conta aqui na tela.
  const partnerDisplayName = partner?.display_name;
  const newestSeen = affectionItems.find((a) => a.sender_id === myId && a.seen_at);
  const lastSeen = useRef<number | null>(null);
  useEffect(() => {
    if (!affectionsReady) return;
    if (lastSeen.current !== null && newestSeen && newestSeen.id > lastSeen.current && newestSeen.kind in AFFECTIONS) {
      showToast(`${partnerDisplayName ?? 'Seu amor'} ${AFFECTIONS[newestSeen.kind].seen} 💕`, true);
    }
    lastSeen.current = Math.max(lastSeen.current ?? 0, newestSeen?.id ?? 0);
  }, [affectionsReady, newestSeen, partnerDisplayName, showToast]);

  const closeAvatar = useCallback(() => setEditingAvatar(false), []);
  const saveAvatar = useCallback(
    async (avatar: Avatar) => {
      const ok = await run('set_avatar', { p_avatar: avatar });
      if (ok) setMyAvatar(avatar);
      return ok;
    },
    [run, setMyAvatar],
  );
  // Ao guardar um bilhete recebido, o pet comemora a entrega com coraçõezinhos.
  const [cheer, setCheer] = useState(0);
  const closeLetter = useCallback(() => {
    if (openNote && openNote.author_id !== me?.id) setCheer((n) => n + 1);
    setOpenNote(null);
  }, [openNote, me?.id]);
  useEffect(() => {
    if (!cheer) return;
    const t = window.setTimeout(() => setCheer(0), 1800);
    return () => window.clearTimeout(t);
  }, [cheer]);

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
  // Ao acordar, ele dá os mesmos pulinhos da brincadeira.
  const careAnim = anim?.action === 'wake' ? 'play' : anim && ['feed', 'play', 'pet', 'sleep'].includes(anim.action) ? (anim.action as PetAction) : null;
  const petAnim = careAnim ?? (cheer ? 'pet' : null);
  const myMood = home.moods.find((m) => m.user_id === me.id) ?? null;
  const unread = home.notes.filter((n) => n.author_id !== me.id && !n.read_at);
  const oldestUnread = unread[unread.length - 1];
  const wrapped = gifts?.items.filter((g) => g.sender_id !== me.id && !g.opened_at) ?? [];
  const cactusAnim = anim && ['water', 'water_soggy', 'sun'].includes(anim.action) ? (anim.action as 'water') : null;

  const partnerName = partner?.display_name ?? 'a outra pessoa';
  const partnerMood = home.moods.find((m) => m.user_id === partner?.id);
  const todayEmoji = (m: Mood | null | undefined) => (m && isToday(m.set_at, localNow) ? m.emoji : null);

  const decor = shop?.decor ?? {};
  const petSprite = (wear: Decor, animated: boolean) =>
    adopted && pet ? (
      <PetSprite
        species={pet.species}
        mood={pet.mood}
        anim={animated ? petAnim : null}
        animKey={!animated ? undefined : careAnim ? anim?.key : cheer ? -cheer : undefined}
        head={wear.cabeca}
        neck={wear.pescoco}
      />
    ) : null;
  const cactusSprite = (wear: Decor, animated: boolean) =>
    cactus ? (
      <CactusSprite
        stage={cactus.stage}
        thirst={cactus.thirst}
        hasFlower={cactus.has_flower}
        inSun={cactus.in_sun}
        anim={animated ? cactusAnim : null}
        animKey={animated ? anim?.key : undefined}
        pot={wear.vaso}
      />
    ) : null;

  // As abas ficam montadas (só escondidas): trocar de aba não perde o
  // bilhete que está sendo escrito nem recarrega nada.
  return (
    <Shell
      counter={hearts && <HeartCounter total={hearts.total} onClick={() => setShowHearts(true)} />}
      tabs={
        <TabBar
          unread={unread.length + wrapped.length}
          myMood={todayEmoji(myMood)}
          partnerMood={todayEmoji(partnerMood)}
          partnerName={partnerName}
          shop={!!shop}
        />
      }
    >
      {home.error && <p className="form-error">{home.error}</p>}

      <div className="tab-panel casinha" hidden={pathname !== '/'}>
        <div className="room-card">
          <Room
            period={period}
            decor={decor}
            petAwake={adopted && !pet?.is_sleeping}
            unreadLetters={unread.length}
            newestLetter={unread[0]?.id}
            onLetterClick={() => oldestUnread && openLetter(oldestUnread)}
            wrappedGifts={wrapped.length}
            onGiftClick={() => setOpenGift(wrapped[wrapped.length - 1] ?? null)}
            pet={petSprite(decor, true)}
            plant={cactusSprite(decor, true)}
          />
        </div>

        <CareCard
          tabs={[
            {
              id: 'pet',
              label: adopted && pet ? pet.name : 'Pet',
              emoji: (adopted && SPECIES.find((x) => x.id === pet?.species)?.emoji) || '🐾',
              alert: adopted && pet && ['com_fome', 'sonolento', 'tristinho'].includes(pet.mood) ? 'precisa de cuidado' : null,
              content:
                adopted && pet ? (
                  <PetPanel pet={pet} now={now} busy={busy} onAction={(_a, rpc) => run(rpc)} />
                ) : (
                  <AdoptPet
                    pet={pet}
                    myId={me.id}
                    partnerName={partnerName}
                    busy={busy}
                    onPropose={(species: Species, name: string) => run('propose_pet', { p_species: species, p_name: name })}
                    onAccept={() => run('accept_pet')}
                  />
                ),
            },
            {
              id: 'cacto',
              label: cactus?.name || 'Cacto',
              emoji: '🌵',
              alert: cactus && ['pronto', 'com_sede'].includes(cactus.thirst) ? 'quer água' : null,
              content: cactus && (
                <CactusPanel
                  cactus={cactus}
                  now={now}
                  busy={busy}
                  onWater={() => run('water_cactus')}
                  onSun={() => run('sun_cactus')}
                  onRename={(name) => run('name_cactus', { p_name: name })}
                />
              ),
            },
            {
              id: 'cuidados',
              label: 'Diário',
              emoji: '📜',
              content: <CareLog entries={home.log} names={names} myId={me.id} now={localNow} />,
            },
          ]}
        />
      </div>

      {gifts && (pathname === '/bilhetes' || pathname === '/presentes') && (
        <nav className="segments switcher" aria-label="Recados">
          <NavLink to="/bilhetes" className="segment" aria-label={unread.length ? `Bilhetes (${unread.length} novos)` : undefined}>
            💌 Bilhetes{unread.length > 0 && <span className="segment-dot" />}
          </NavLink>
          <NavLink to="/presentes" className="segment" aria-label={wrapped.length ? `Presentes (${wrapped.length} novos)` : undefined}>
            🎁 Presentes{wrapped.length > 0 && <span className="segment-dot" />}
          </NavLink>
        </nav>
      )}

      {gifts && (
        <div className="tab-panel" hidden={pathname !== '/presentes'}>
          <GiftsPanel
            gifts={gifts}
            total={hearts?.total ?? 0}
            myId={me.id}
            partnerName={partnerName}
            now={localNow}
            busy={busy}
            onSend={sendGift}
            onOpen={setOpenGift}
            onMore={loadMoreGifts}
          />
        </div>
      )}

      <div className="tab-panel" hidden={pathname !== '/bilhetes'}>
        {pathname === '/bilhetes' && <PushCard partnerName={partnerName} onMessage={showToast} />}
        <NotesPanel
          notes={home.notes}
          myId={me.id}
          partnerName={partnerName}
          now={localNow}
          busy={busy}
          onSend={sendNote}
          onOpen={openLetter}
          onDelete={(n) => window.confirm('Apagar este bilhete para os dois?') && run('delete_note', { p_note_id: n.id })}
        />
      </div>

      <div className="tab-panel" hidden={pathname !== '/carinhos'}>
        <AffectionPanel
          items={affections.items}
          total={affections.total}
          error={affections.error}
          myId={me.id}
          myAvatar={parseAvatar(me.avatar)}
          partnerAvatar={parseAvatar(partner?.avatar)}
          partnerName={partnerName}
          now={localNow}
          busy={busy}
          onSend={sendAffection}
        />
        {pathname === '/carinhos' && <PushCard partnerName={partnerName} onMessage={showToast} />}
      </div>

      {pathname === '/loja' && shop && (
        <div className="tab-panel">
          <ShopPanel
            shop={shop}
            total={hearts?.total ?? 0}
            species={adopted && pet ? pet.species : null}
            busy={busy}
            renderRoom={(d) => <Room period={period} decor={d} pet={petSprite(d, false)} plant={cactusSprite(d, false)} />}
            onBuy={(item) => run('buy_item', { p_item: item })}
            onUse={(slot, item) => run('set_decor', { p_slot: slot, p_item: item })}
          />
        </div>
      )}

      <div className="tab-panel" hidden={pathname !== '/humor'}>
        <Avatars me={me} partner={partner} moods={home.moods} now={localNow} onEdit={() => setEditingAvatar(true)} />
        <MoodPicker
          key={myMood?.set_at ?? 'none'}
          myMood={myMood}
          now={localNow}
          busy={busy}
          onSave={(emoji, phrase) => run('set_mood', { p_emoji: emoji, p_phrase: phrase || null })}
        />
      </div>

      {editingAvatar && (
        <AvatarEditor current={parseAvatar(me.avatar)} busy={busy} onSave={saveAvatar} onClose={closeAvatar} />
      )}
      {openNote && (
        <LetterModal
          note={openNote}
          authorName={openNote.author_id === me.id ? 'Você' : (names[openNote.author_id] ?? 'Alguém')}
          now={localNow}
          onClose={closeLetter}
        />
      )}
      {openGift && !openNote && (
        <GiftModal
          key={openGift.id}
          gift={openGift}
          mine={openGift.sender_id === me.id}
          partnerName={partnerName}
          now={localNow}
          onUnwrap={() => unwrapGift(openGift.id)}
          onGiveBack={() => {
            closeGift();
            navigate('/presentes');
          }}
          onClose={closeGift}
        />
      )}
      {affection && !openNote && (
        <AffectionModal
          {...affection}
          myAvatar={parseAvatar(me.avatar)}
          partnerAvatar={parseAvatar(partner?.avatar)}
          partnerName={partnerName}
          busy={busy}
          onGiveBack={async () => {
            if (await sendAffection(affection.kind)) setAffection({ kind: affection.kind, mine: true, others: 0 });
          }}
          onClose={closeAffection}
        />
      )}
      {showHearts && hearts && (
        <HeartsModal hearts={hearts} myId={me.id} partnerId={partner?.id} partnerName={partnerName} onShop={shop ? () => { closeHearts(); navigate('/loja'); } : undefined} onClose={closeHearts} />
      )}
      <Toast toast={toast} />
    </Shell>
  );
}

function Shell({ children, tabs, counter }: { children: ReactNode; tabs?: ReactNode; counter?: ReactNode }) {
  return (
    <div className="app-shell">
      <header className="topbar">
        <span className="brand">🏡 Nosso Cantinho</span>
        <div className="topbar-side">
          {counter}
          <LogoutButton />
        </div>
      </header>
      <main className="content">{children}</main>
      {tabs}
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
