import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bold,
  ChevronDown,
  Italic,
  List,
  ListOrdered,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
} from 'lucide-react';
import ReactQuill, { Quill } from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { isRichTextEmpty } from '../../../utils/richText';
import './RichTextEditor.css';
import type { RichTextEditorProps } from './RichTextEditor.types';

type TextStyleOption = 'normal' | 'small' | 'h1' | 'h2' | 'h3';

interface ActiveFormats {
  textStyle: TextStyleOption;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  list: 'bullet' | 'ordered' | null;
}

interface QuillEditorLike {
  getSelection: (focus?: boolean) => { index: number; length: number } | null;
  getFormat: (range?: { index: number; length: number }) => Record<
    string,
    unknown
  >;
  format: (name: string, value: unknown, source?: string) => void;
  on: (eventName: string, handler: () => void) => void;
  off: (eventName: string, handler: () => void) => void;
  history: {
    undo: () => void;
    redo: () => void;
    stack: {
      undo: unknown[];
      redo: unknown[];
    };
  };
}

type InlineBlotConstructor = {
  new (...args: unknown[]): object;
  blotName: string;
  tagName: string;
  className?: string;
};

let smallFormatRegistered = false;

function registerSmallFormat(): void {
  if (smallFormatRegistered) return;
  try {
    const Inline = Quill.import('blots/inline') as InlineBlotConstructor;
    class SmallBlot extends Inline {
      static blotName = 'small';
      static tagName = 'small';
      static className = 'ql-small-text';
    }
    Quill.register('formats/small', SmallBlot, true);
    smallFormatRegistered = true;
  } catch {
    // Ignore if already registered or running in a mocked environment
  }
}

registerSmallFormat();

const TEXT_STYLE_LABELS: Record<TextStyleOption, string> = {
  normal: 'Normal text',
  small: 'Small text',
  h1: 'Heading 1',
  h2: 'Heading 2',
  h3: 'Heading 3',
};

const TEXT_STYLE_OPTIONS: readonly {
  value: TextStyleOption;
  label: string;
  previewClass: string;
}[] = [
  { value: 'normal', label: 'Normal text', previewClass: 'text-sm font-normal' },
  { value: 'small', label: 'Small text', previewClass: 'text-xs text-[#4b5563]' },
  { value: 'h1', label: 'Heading 1', previewClass: 'text-base font-bold' },
  { value: 'h2', label: 'Heading 2', previewClass: 'text-sm font-semibold' },
  { value: 'h3', label: 'Heading 3', previewClass: 'text-xs font-semibold' },
];

const SUPPORTED_FORMATS = [
  'header',
  'small',
  'bold',
  'italic',
  'underline',
  'strike',
  'list',
];

const INITIAL_FORMATS: ActiveFormats = {
  textStyle: 'normal',
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  list: null,
};

function resolveTextStyle(formatMap: Record<string, unknown>): TextStyleOption {
  if (formatMap.header === 1) return 'h1';
  if (formatMap.header === 2) return 'h2';
  if (formatMap.header === 3) return 'h3';
  if (formatMap.small) return 'small';
  return 'normal';
}

export const RichTextEditor = ({
  id,
  label,
  value,
  onChange,
  placeholder = 'Write about your organization...',
  readOnly = false,
  error,
  className = '',
}: RichTextEditorProps) => {
  const quillRef = useRef<ReactQuill | null>(null);
  const styleMenuRef = useRef<HTMLDivElement | null>(null);
  const lastEmittedRef = useRef<string>(value);

  const [isStyleMenuOpen, setIsStyleMenuOpen] = useState(false);
  const [formats, setFormats] = useState<ActiveFormats>(INITIAL_FORMATS);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const modules = useMemo(
    () => ({
      toolbar: false,
      history: {
        delay: 400,
        maxStack: 100,
        userOnly: true,
      },
      clipboard: {
        matchVisual: false,
      },
    }),
    []
  );

  const getEditor = useCallback((): QuillEditorLike | null => {
    try {
      return (quillRef.current?.getEditor() as unknown as QuillEditorLike) ?? null;
    } catch {
      return null;
    }
  }, []);

  const syncToolbarState = useCallback(() => {
    const editor = getEditor();
    if (!editor) return;

    setCanUndo((editor.history?.stack?.undo?.length ?? 0) > 0);
    setCanRedo((editor.history?.stack?.redo?.length ?? 0) > 0);

    const range = editor.getSelection(false);
    if (!range) return;

    const formatMap = editor.getFormat(range);

    setFormats({
      textStyle: resolveTextStyle(formatMap),
      bold: Boolean(formatMap.bold),
      italic: Boolean(formatMap.italic),
      underline: Boolean(formatMap.underline),
      strike: Boolean(formatMap.strike),
      list:
        formatMap.list === 'bullet' || formatMap.list === 'ordered'
          ? formatMap.list
          : null,
    });
  }, [getEditor]);

  useEffect(() => {
    const editor = getEditor();
    if (!editor) return;

    editor.on('selection-change', syncToolbarState);
    editor.on('text-change', syncToolbarState);

    return () => {
      editor.off('selection-change', syncToolbarState);
      editor.off('text-change', syncToolbarState);
    };
  }, [getEditor, syncToolbarState]);

  useEffect(() => {
    if (!isStyleMenuOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        styleMenuRef.current &&
        !styleMenuRef.current.contains(event.target as Node)
      ) {
        setIsStyleMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isStyleMenuOpen]);

  const handleEditorChange = useCallback(
    (html: string) => {
      const normalized = isRichTextEmpty(html) ? '' : html;
      if (normalized === lastEmittedRef.current) return;
      lastEmittedRef.current = normalized;
      onChange(normalized);
      syncToolbarState();
    },
    [onChange, syncToolbarState]
  );

  useEffect(() => {
    lastEmittedRef.current = value;
  }, [value]);

  const applyTextStyle = (style: TextStyleOption) => {
    const editor = getEditor();
    if (!editor) return;

    if (style === 'normal') {
      editor.format('header', false, 'user');
      editor.format('small', false, 'user');
    } else if (style === 'small') {
      editor.format('header', false, 'user');
      editor.format('small', true, 'user');
    } else {
      const headerLevel = style === 'h1' ? 1 : style === 'h2' ? 2 : 3;
      editor.format('small', false, 'user');
      editor.format('header', headerLevel, 'user');
    }

    setIsStyleMenuOpen(false);
    syncToolbarState();
  };

  const toggleInlineFormat = (
    formatName: 'bold' | 'italic' | 'underline' | 'strike'
  ) => {
    const editor = getEditor();
    if (!editor) return;

    editor.format(formatName, !formats[formatName], 'user');
    syncToolbarState();
  };

  const toggleListFormat = (listType: 'bullet' | 'ordered') => {
    const editor = getEditor();
    if (!editor) return;

    const nextValue = formats.list === listType ? false : listType;
    editor.format('list', nextValue, 'user');
    syncToolbarState();
  };

  const handleUndo = () => {
    const editor = getEditor();
    if (!editor) return;
    editor.history.undo();
    syncToolbarState();
  };

  const handleRedo = () => {
    const editor = getEditor();
    if (!editor) return;
    editor.history.redo();
    syncToolbarState();
  };

  const toolbarButtonClass = (active: boolean) =>
    `inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
      active
        ? 'bg-[#eef2ff] text-[#5b46f6]'
        : 'text-[#4b5563] hover:bg-[#f1f5f9] hover:text-[#101b35]'
    } disabled:cursor-not-allowed disabled:opacity-40`;

  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={id}
          className="mb-1.5 block text-xs font-medium text-[#4b5563]"
        >
          {label}
        </label>
      )}

      <div
        className={`smarthire-rte overflow-hidden rounded-xl border bg-[#ffffff] transition-colors focus-within:border-[#5b46f6] ${
          error ? 'border-[#dc2626]' : 'border-[#cbd5e1]'
        }`}
      >
        {!readOnly && (
          <div
            role="toolbar"
            aria-label="Text formatting"
            className="flex flex-wrap items-center gap-1 border-b border-[#e6eaf3] bg-[#f8f9fc] px-2.5 py-1.5"
          >
            <div ref={styleMenuRef} className="relative">
              <button
                type="button"
                aria-label="Text style"
                aria-expanded={isStyleMenuOpen}
                aria-haspopup="listbox"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setIsStyleMenuOpen((prev) => !prev)}
                className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#e2e8f0] bg-[#ffffff] px-2.5 text-xs font-medium text-[#101b35] transition-colors hover:border-[#cbd5e1] hover:bg-[#f8fafc]"
              >
                <span>{TEXT_STYLE_LABELS[formats.textStyle]}</span>
                <ChevronDown
                  className="h-3.5 w-3.5 text-[#64748b]"
                  aria-hidden="true"
                />
              </button>

              {isStyleMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Text style options"
                  className="absolute left-0 top-full z-30 mt-1 w-40 rounded-lg border border-[#e6eaf3] bg-[#ffffff] py-1 shadow-lg"
                >
                  {TEXT_STYLE_OPTIONS.map((option) => {
                    const isSelected = formats.textStyle === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => applyTextStyle(option.value)}
                        className={`flex w-full items-center px-3 py-1.5 text-left transition-colors ${
                          isSelected
                            ? 'bg-[#eef2ff] text-[#5b46f6]'
                            : 'text-[#101b35] hover:bg-[#f8f9fc]'
                        } ${option.previewClass}`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <span
              className="mx-1 h-4 w-px bg-[#e2e8f0]"
              aria-hidden="true"
            />

            <button
              type="button"
              aria-label="Bold"
              aria-pressed={formats.bold}
              title="Bold (Ctrl+B)"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => toggleInlineFormat('bold')}
              className={toolbarButtonClass(formats.bold)}
            >
              <Bold className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label="Italic"
              aria-pressed={formats.italic}
              title="Italic (Ctrl+I)"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => toggleInlineFormat('italic')}
              className={toolbarButtonClass(formats.italic)}
            >
              <Italic className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label="Underline"
              aria-pressed={formats.underline}
              title="Underline (Ctrl+U)"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => toggleInlineFormat('underline')}
              className={toolbarButtonClass(formats.underline)}
            >
              <Underline className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label="Strikethrough"
              aria-pressed={formats.strike}
              title="Strikethrough"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => toggleInlineFormat('strike')}
              className={toolbarButtonClass(formats.strike)}
            >
              <Strikethrough className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <span
              className="mx-1 h-4 w-px bg-[#e2e8f0]"
              aria-hidden="true"
            />

            <button
              type="button"
              aria-label="Bullet list"
              aria-pressed={formats.list === 'bullet'}
              title="Bullet list"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => toggleListFormat('bullet')}
              className={toolbarButtonClass(formats.list === 'bullet')}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label="Numbered list"
              aria-pressed={formats.list === 'ordered'}
              title="Numbered list"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => toggleListFormat('ordered')}
              className={toolbarButtonClass(formats.list === 'ordered')}
            >
              <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <span
              className="mx-1 h-4 w-px bg-[#e2e8f0]"
              aria-hidden="true"
            />

            <button
              type="button"
              aria-label="Undo"
              title="Undo (Ctrl+Z)"
              disabled={!canUndo}
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleUndo}
              className={toolbarButtonClass(false)}
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label="Redo"
              title="Redo (Ctrl+Y)"
              disabled={!canRedo}
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleRedo}
              className={toolbarButtonClass(false)}
            >
              <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <ReactQuill
          ref={quillRef}
          id={id}
          theme="snow"
          value={value}
          onChange={handleEditorChange}
          placeholder={placeholder}
          readOnly={readOnly}
          modules={modules}
          formats={SUPPORTED_FORMATS}
        />
      </div>

      {error && (
        <p role="alert" className="mt-1 text-xs font-medium text-[#dc2626]">
          {error}
        </p>
      )}
    </div>
  );
};
