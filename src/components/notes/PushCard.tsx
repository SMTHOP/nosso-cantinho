import { useEffect, useState } from 'react';
import { disablePush, enablePush, getPushState, type PushState } from '../../lib/push';

interface Props {
  partnerName: string;
  onMessage: (text: string, ok: boolean) => void;
}

/** Liga/desliga os avisos de bilhetinho e carinho neste aparelho. */
export function PushCard({ partnerName, onMessage }: Props) {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getPushState().then(setState);
  }, []);

  async function handleEnable() {
    setBusy(true);
    const res = await enablePush();
    setState(await getPushState());
    onMessage(res.message, res.ok);
    setBusy(false);
  }

  async function handleDisable() {
    setBusy(true);
    await disablePush().catch(() => undefined);
    setState(await getPushState());
    onMessage('Notificações desligadas neste aparelho.', true);
    setBusy(false);
  }

  if (state === null || state === 'unsupported') return null;

  if (state === 'on') {
    return (
      <p className="push-on muted small">
        🔔 Notificações ligadas neste aparelho
        <button type="button" className="link-btn" onClick={handleDisable} disabled={busy}>
          Desligar
        </button>
      </p>
    );
  }

  return (
    <section className="card push-card">
      <span className="push-emoji" aria-hidden="true">🔔</span>
      <div>
        <h2 className="panel-title">Saber quando chega bilhetinho ou carinho</h2>
        {state === 'off' && (
          <>
            <p className="muted small">Receba um aviso quando {partnerName} mandar algo, mesmo com o site fechado.</p>
            <button type="button" className="btn btn-primary" onClick={handleEnable} disabled={busy}>
              {busy ? 'Ligando…' : 'Ativar notificações'}
            </button>
          </>
        )}
        {state === 'needs-install' && (
          <ol className="push-steps small">
            <li>No Safari, toque em <strong>Compartilhar</strong>.</li>
            <li>Escolha <strong>Adicionar à Tela de Início</strong>.</li>
            <li>Abra o Cantinho pelo ícone novo, entre na sua conta e volte aqui.</li>
          </ol>
        )}
        {state === 'denied' && (
          <p className="muted small">
            As notificações estão bloqueadas. Libere para este site nas configurações do navegador ou do celular e abra o
            Cantinho de novo.
          </p>
        )}
      </div>
    </section>
  );
}
