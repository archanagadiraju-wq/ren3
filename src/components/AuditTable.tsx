import React from 'react';
import { AUDIT_EVENTS } from '../data/mock';

export default function AuditTable() {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Timestamp</th>
            <th>User</th>
            <th>Event</th>
            <th>Workspace</th>
            <th>IP</th>
          </tr>
        </thead>
        <tbody>
          {AUDIT_EVENTS.map(ev => (
            <tr key={ev.id}>
              <td><span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--neutral-400)' }}>{ev.ts}</span></td>
              <td>{ev.user}</td>
              <td>
                <span className="tool-pill" style={{ fontSize: 12 }}>{ev.event}</span>
              </td>
              <td>{ev.workspace}</td>
              <td><span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--neutral-400)' }}>{ev.ip}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
