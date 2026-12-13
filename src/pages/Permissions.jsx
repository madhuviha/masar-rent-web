import { useEffect, useState } from 'react';
import { Save, RotateCcw, Lock } from 'lucide-react';
import { api, useStore } from '../lib/store.jsx';
import { ROLES } from '../lib/roles.js';
import { PageHead, Card, Button, Empty } from '../components/ui.jsx';
import s from './Permissions.module.css';

const LABEL = { none: 'No access', view: 'View', edit: 'Edit' };

export default function Permissions() {
  const { notify, refresh } = useStore();
  const [info, setInfo] = useState(null);
  const [perms, setPerms] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api('/permissions').then((r) => { setInfo(r); setPerms(r.permissions); }).catch((e) => notify(e.message, 'bad'));
  }, [notify]);
  if (!info || !perms) return <><PageHead title="Permissions" /><Card><Empty>Loading…</Empty></Card></>;

  const changed = JSON.stringify(perms) !== JSON.stringify(info.permissions);
  const set = (role, mod, level) => setPerms({ ...perms, [role]: { ...perms[role], [mod]: level } });
  const save = async () => {
    setSaving(true);
    try {
      const r = await api('/permissions', { method: 'PUT', body: { permissions: perms } });
      setInfo({ ...info, permissions: perms });
      notify(r.changed ? `Saved ${r.changed} change${r.changed === 1 ? '' : 's'}. Users see them after their next page load.` : 'No changes');
      refresh();
    } catch (e) { notify(e.message, 'bad'); } finally { setSaving(false); }
  };

  return (
    <>
      <PageHead title="Permissions" subtitle="What each role can see and change, module by module">
        {info.canEdit && <>
          <Button icon={RotateCcw} onClick={() => setPerms(info.defaults)}>Default settings</Button>
          <Button variant="primary" icon={Save} disabled={!changed || saving} onClick={save}>Save changes</Button>
        </>}
      </PageHead>
      {!info.canEdit && <p className={s.note}><Lock size={14} /> Only the owner can change permissions.</p>}
      <Card>
        <div className={s.wrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Module</th>
                <th>{ROLES.owner.label}</th>
                {info.roles.map((r) => <th key={r}>{ROLES[r].label}</th>)}
              </tr>
            </thead>
            <tbody>
              {info.modules.map(([key, label]) => (
                <tr key={key}>
                  <td><b>{label}</b></td>
                  <td><span className={`${s.level} ${s.edit}`}>Edit</span></td>
                  {info.roles.map((r) => (
                    <td key={r}>
                      <div className={s.seg} role="radiogroup" aria-label={`${ROLES[r].label} ${label}`}>
                        {info.levels.map((lv) => (
                          <button key={lv} type="button" role="radio" aria-checked={perms[r][key] === lv} disabled={!info.canEdit}
                            className={`${perms[r][key] === lv ? `${s.on} ${s[lv]}` : ''}`} onClick={() => set(r, key, lv)}>
                            {LABEL[lv]}
                          </button>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <p className={s.note}>View = can open the page. Edit = can also add, change and approve. The server checks every action, so hidden buttons cannot be used another way.</p>
    </>
  );
}
