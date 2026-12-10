// Adapted from Dela's TextEditor: retain the reply editor, IME handling, theme and shortcuts.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { markdown, markdownKeymap, markdownLanguage } from '@codemirror/lang-markdown';
import { syntaxHighlighting } from '@codemirror/language';
import {
  Annotation,
  Compartment,
  EditorState,
  Transaction,
  type Extension,
} from '@codemirror/state';
import { EditorView, keymap, placeholder } from '@codemirror/view';
import { codeHighlightStyle, markdownHighlightStyle } from './syntax-highlight';

const externalSync = Annotation.define<boolean>();
const placeholderConf = new Compartment();
const editorTheme = EditorView.theme({
  '&': { height: '100%', fontSize: '0.875rem', backgroundColor: 'transparent' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.625', padding: '1.5rem' },
  '.cm-content': { caretColor: 'var(--syntax-caret)', maxWidth: '60rem', margin: '0 auto' },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--syntax-caret)' },
  '.cm-placeholder': { color: 'var(--ink-3)' },
});

function replaceDocument(current: string, next: string) {
  let from = 0;
  while (from < current.length && from < next.length && current[from] === next[from]) from++;
  let currentEnd = current.length;
  let nextEnd = next.length;
  while (currentEnd > from && nextEnd > from && current[currentEnd - 1] === next[nextEnd - 1]) {
    currentEnd--;
    nextEnd--;
  }
  return { from, to: currentEnd, insert: next.slice(from, nextEnd) };
}

export function TextEditor({
  value,
  onChange,
  onSave,
  placeholderText,
  extensions = [],
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  onSave: () => void;
  placeholderText: string;
  extensions?: Extension[];
  ariaLabel: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const latestValue = useRef(value);
  const [initial] = useState({ value, extensions, placeholderText, ariaLabel });
  const publish = useEffectEvent((text: string) => {
    latestValue.current = text;
    onChange(text);
  });
  const save = useEffectEvent(() => onSave());
  const sync = useEffectEvent(() => {
    const current = view.current;
    if (!current || current.compositionStarted || current.state.sliceDoc() === latestValue.current)
      return;
    current.dispatch({
      changes: replaceDocument(current.state.sliceDoc(), latestValue.current),
      annotations: [externalSync.of(true), Transaction.addToHistory.of(false)],
    });
  });
  useEffect(() => {
    let compositionTimer: number | undefined;
    const current = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: initial.value,
        extensions: [
          history(),
          markdown({ base: markdownLanguage }),
          syntaxHighlighting(markdownHighlightStyle),
          syntaxHighlighting(codeHighlightStyle),
          EditorView.lineWrapping,
          placeholderConf.of(placeholder(initial.placeholderText)),
          ...initial.extensions,
          keymap.of([
            ...markdownKeymap,
            {
              key: 'Mod-Enter',
              run: () => {
                save();
                return true;
              },
            },
            ...defaultKeymap,
            ...historyKeymap,
            indentWithTab,
          ]),
          editorTheme,
          EditorView.contentAttributes.of({ spellcheck: 'false', 'aria-label': initial.ariaLabel }),
          EditorView.updateListener.of((update) => {
            if (
              update.docChanged &&
              !update.transactions.some((item) => item.annotation(externalSync))
            )
              publish(update.state.sliceDoc());
          }),
          EditorView.domEventHandlers({
            compositionend: () => {
              compositionTimer = window.setTimeout(() => sync(), 0);
              return false;
            },
          }),
        ],
      }),
    });
    view.current = current;
    return () => {
      window.clearTimeout(compositionTimer);
      current.destroy();
      view.current = null;
    };
  }, [initial]);
  useEffect(() => {
    latestValue.current = value;
    sync();
  }, [value]);
  useEffect(() => {
    view.current?.dispatch({ effects: placeholderConf.reconfigure(placeholder(placeholderText)) });
  }, [placeholderText]);
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <div ref={host} className="min-h-0 w-full flex-1 overflow-hidden" />
    </div>
  );
}
