'use client';
import { useState } from 'react';
import { kb, type Item } from '@/lib/config';

interface Props { items: Item[]; curId: number | null; msg: { t: string; err?: boolean }; onAdd: (f: File[]) => void; onSelect: (id: number) => void; onRemove: (id: number) => void }

export default function Uploader({ items, curId, msg, onAdd, onSelect, onRemove }: Props) {
  const [on, setOn] = useState(false);
  return (
    <div className="card">
      <label className={'drop' + (on ? ' on' : '')}
        onDragOver={(e) => { e.preventDefault(); setOn(true); }} onDragLeave={() => setOn(false)}
        onDrop={(e) => { e.preventDefault(); setOn(false); onAdd(Array.from(e.dataTransfer.files)); }}>
        <b>Drop images here</b><span>or tap to choose. PNG, JPG, WEBP. Multiple files allowed.</span>
        <input type="file" multiple accept="image/png,image/jpeg,image/webp"
          onChange={(e) => { onAdd(Array.from(e.target.files || [])); e.target.value = ''; }} />
      </label>
      <ul className="q">
        {items.map((it) => (
          <li key={it.id} className={it.id === curId ? 'cur' : ''} onClick={() => onSelect(it.id)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={it.url} alt="" />
            <div className="m"><b>{it.file.name}</b>{it.w}×{it.h} · {kb(it.file.size)} · {it.st}</div>
            <button aria-label="Remove" onClick={(e) => { e.stopPropagation(); onRemove(it.id); }}>×</button>
          </li>
        ))}
      </ul>
      <div className={'msg' + (msg.err ? ' err' : '')} role="status" aria-live="polite">{msg.t}</div>
    </div>
  );
}
