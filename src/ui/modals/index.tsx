import { DialogLayer } from '../DialogLayer';
import { useGame } from '../../game/store';
import { Codex } from './Codex';
import { DebtPanel } from './DebtPanel';
import { DetailModal } from './DetailModal';
import { HarnessTree } from './HarnessTree';
import { QuirkModal } from './QuirkModal';
import { RoadAhead } from './RoadAhead';
import { SquadEditor } from './SquadEditor';

/** Every panel and detail card, picked from the store's `panel` and `detail`. */
export function Modals() {
  const panel = useGame((s) => s.panel);
  const detail = useGame((s) => s.detail);
  return (
    <>
      {panel && (
        <DialogLayer key={panel} name={panel}>
          {panel === 'debt' && <DebtPanel />}
          {panel === 'road' && <RoadAhead />}
          {panel === 'harness' && <HarnessTree />}
          {panel === 'codex' && <Codex />}
          {panel === 'squad' && <SquadEditor />}
        </DialogLayer>
      )}
      {detail &&
        (detail.kind === 'quirk' ? (
          <QuirkModal />
        ) : (
          <DialogLayer name="details">
            <DetailModal />
          </DialogLayer>
        ))}
    </>
  );
}
export { Codex, DebtPanel, DetailModal, HarnessTree, QuirkModal, RoadAhead, SquadEditor };
