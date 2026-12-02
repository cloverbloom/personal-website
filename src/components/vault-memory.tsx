"use client";

import { useEffect, useState } from "react";

import { MEMORY_NOTES, type VaultMemoryModel } from "@/lib/vault-memory";

import styles from "./vault-memory.module.css";

function isFormField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

export function VaultMemory({ memory, fontVariable }: { memory: VaultMemoryModel; fontVariable: string }) {
  const [selectedId, setSelectedId] = useState(() => memory.blocks[0]?.id ?? "");
  const selected = memory.blocks.find((block) => block.id === selectedId) ?? memory.blocks[0] ?? null;

  useEffect(() => {
    if (!selected || memory.blocks.length === 0) return;

    function selectBlock(id: string) {
      setSelectedId(id);
      document.getElementById(`vault-block-${id}`)?.scrollIntoView({ block: "nearest" });
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
      if (isFormField(event.target)) return;
      if (!selected) return;

      const index = memory.blocks.findIndex((block) => block.id === selected.id);
      if (index < 0) return;

      if (event.key === "j" || event.key === "ArrowDown") {
        event.preventDefault();
        const next = memory.blocks[(index + 1) % memory.blocks.length];
        if (next) selectBlock(next.id);
        return;
      }

      if (event.key === "k" || event.key === "ArrowUp") {
        event.preventDefault();
        const next = memory.blocks[(index - 1 + memory.blocks.length) % memory.blocks.length];
        if (next) selectBlock(next.id);
        return;
      }

      if (event.key === "Enter") {
        const target = event.target;
        if (target instanceof HTMLElement) {
          const memoryRow = target.closest("[data-vault-row]");
          if (target.closest("a") || (target.closest("button") && !memoryRow)) return;
        }
        event.preventDefault();
        window.open(selected.href, "_blank", "noopener,noreferrer");
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [memory.blocks, selected]);

  return (
    <div className={`${fontVariable} ${styles.asm}`} data-vault-memory="">
      <div className={styles.workspace}>
        <div className={`${styles.pane} ${styles.dump}`}>
          <div className={styles.caption}>memory</div>
          <div className={styles.scroll} role="group" aria-label="memory">
            {memory.blocks.map((block) => {
              const isSelected = block.id === selected?.id;
              return (
                <div key={block.id} className={`${styles.row} ${isSelected ? styles.sel : ""}`}>
                  <button
                    id={`vault-block-${block.id}`}
                    type="button"
                    data-vault-row=""
                    className={styles.hit}
                    aria-pressed={isSelected}
                    aria-label={`${block.register} ${block.title}`}
                    onClick={() => setSelectedId(block.id)}
                  />
                  <span className={styles.reg}>{block.register}</span>
                  <span className={styles.title}>{block.title}</span>
                  <a
                    href={block.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(event) => {
                      event.stopPropagation();
                      setSelectedId(block.id);
                    }}
                  >
                    {block.linkLabel}
                  </a>
                  <span className={styles.fill} aria-hidden="true">
                    {block.filler}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {selected ? (
          <aside className={`${styles.pane} ${styles.insp}`} aria-label={`${selected.register} inspector`}>
            <div className={styles.caption}>{selected.register}</div>
            {selected.fields.map((field) => (
              <div key={field.key} className={styles.inspLine}>
                <span className={styles.k}>{field.key}</span>
                {field.value}
              </div>
            ))}
            <div className={styles.inspGap} />
            <div className={styles.inspK}>title</div>
            <div className={`${styles.inspV} ${styles.inspTitle}`}>{selected.title}</div>
            <div className={styles.inspGap} />
            <div className={styles.inspK}>link</div>
            <div className={styles.inspV}>
              <a href={selected.href} target="_blank" rel="noopener noreferrer">
                {selected.linkLabel}
              </a>
            </div>
            <div className={styles.inspGap} />
            {MEMORY_NOTES.map((note) => (
              <div key={note} className={styles.inspLine}>
                {note}
              </div>
            ))}
          </aside>
        ) : null}
      </div>
    </div>
  );
}
