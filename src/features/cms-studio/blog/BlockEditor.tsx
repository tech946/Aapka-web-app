'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import { BubbleMenu, FloatingMenu } from '@tiptap/react/menus';
import StarterKit from '@tiptap/starter-kit';
import { Placeholder } from '@tiptap/extensions';
import {
  Bold,
  Heading2,
  Heading3,
  Heading4,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Plus,
  Quote,
  Search,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { ImageNode } from './image-node';
import { errorMessage } from '@/lib/api/client';
import { checkImageFile, pickImageFile, uploadImage, type UploadFolder } from '@/lib/upload-client';
import './block-editor.css';

interface BlockType {
  id: string;
  label: string;
  icon: LucideIcon;
  keywords: string;
  run: (editor: Editor) => void | Promise<void>;
}

interface MenuState {
  top: number;
  left: number;
  query: string;
  fromSlash: boolean;
}

interface BlockEditorProps {
  value: string;
  onChange: (html: string) => void;
  uploadFolder: UploadFolder;
  readOnly?: boolean;
  onUploaded?: (url: string) => void;
  onBusyChange?: (busy: boolean) => void;
}

function replaceImage(editor: Editor, from: string, to: string | null): void {
  if (editor.isDestroyed) return;
  const { tr, doc } = editor.state;
  let found = false;
  doc.descendants((node, pos) => {
    if (found || node.type.name !== 'image' || node.attrs.src !== from) return !found;
    found = true;
    if (to) tr.setNodeMarkup(pos, undefined, { ...node.attrs, src: to, uploading: false });
    else tr.delete(pos, pos + node.nodeSize);
    return false;
  });
  if (found) editor.view.dispatch(tr);
}

function slashQuery(editor: Editor): string | null {
  const { $from, empty } = editor.state.selection;
  if (!empty || $from.parent.type.name !== 'paragraph') return null;
  const text = $from.parent.textContent;
  if (!text.startsWith('/') || $from.parentOffset !== text.length) return null;
  const query = text.slice(1);
  return /^[a-z0-9 ]{0,20}$/i.test(query) ? query : null;
}

export function BlockEditor({ value, onChange, uploadFolder, readOnly = false, onUploaded, onBusyChange }: BlockEditorProps) {
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [active, setActive] = useState(0);
  const [linking, setLinking] = useState(false);
  const [linkHref, setLinkHref] = useState('');
  const menuRef = useRef<MenuState | null>(null);
  const keyRef = useRef<(event: KeyboardEvent) => boolean>(() => false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const uploadedRef = useRef(onUploaded);
  const busyRef = useRef(onBusyChange);
  const pendingRef = useRef(0);

  menuRef.current = menu;
  uploadedRef.current = onUploaded;
  busyRef.current = onBusyChange;

  const insertImage = useCallback(
    async (editor: Editor) => {
      const file = await pickImageFile();
      if (!file) return;
      const problem = checkImageFile(file);
      if (problem) {
        toast.error(problem);
        return;
      }
      const preview = URL.createObjectURL(file);
      editor.chain().focus().insertContent({ type: 'image', attrs: { src: preview, alt: '', uploading: true } }).run();
      pendingRef.current += 1;
      busyRef.current?.(true);
      try {
        const src = await uploadImage(file, uploadFolder);
        uploadedRef.current?.(src);
        replaceImage(editor, preview, src);
      } catch (err) {
        replaceImage(editor, preview, null);
        toast.error(errorMessage(err, 'Image upload failed.'));
      } finally {
        URL.revokeObjectURL(preview);
        pendingRef.current -= 1;
        if (pendingRef.current === 0) busyRef.current?.(false);
      }
    },
    [uploadFolder]
  );

  const blocks = useMemo<BlockType[]>(
    () => [
      { id: 'paragraph', label: 'Paragraph', icon: Pilcrow, keywords: 'text p', run: (e) => void e.chain().focus().setParagraph().run() },
      { id: 'h2', label: 'Heading', icon: Heading2, keywords: 'h2 title', run: (e) => void e.chain().focus().setHeading({ level: 2 }).run() },
      { id: 'h3', label: 'Subheading', icon: Heading3, keywords: 'h3', run: (e) => void e.chain().focus().setHeading({ level: 3 }).run() },
      { id: 'h4', label: 'Small heading', icon: Heading4, keywords: 'h4', run: (e) => void e.chain().focus().setHeading({ level: 4 }).run() },
      { id: 'image', label: 'Image', icon: ImageIcon, keywords: 'photo picture upload', run: (e) => insertImage(e) },
      { id: 'list', label: 'List', icon: List, keywords: 'bullet ul', run: (e) => void e.chain().focus().toggleBulletList().run() },
      { id: 'ordered', label: 'Numbered list', icon: ListOrdered, keywords: 'ol number steps', run: (e) => void e.chain().focus().toggleOrderedList().run() },
      { id: 'quote', label: 'Quote', icon: Quote, keywords: 'blockquote citation', run: (e) => void e.chain().focus().toggleBlockquote().run() },
      { id: 'divider', label: 'Divider', icon: Minus, keywords: 'separator hr line', run: (e) => void e.chain().focus().setHorizontalRule().run() },
    ],
    [insertImage]
  );

  const editor = useEditor({
    immediatelyRender: false,
    editable: !readOnly,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        code: false,
        codeBlock: false,
        link: { openOnClick: false, autolink: true },
      }),
      ImageNode,
      Placeholder.configure({
        placeholder: ({ node }) =>
          node.type.name === 'heading' ? (node.attrs.level === 2 ? 'Heading' : 'Subheading') : 'Type / to choose a block',
      }),
    ],
    content: value,
    editorProps: {
      attributes: { class: 'cms-write__content' },
      handleKeyDown: (_view, event) => keyRef.current(event),
    },
    onUpdate: ({ editor: e }) => {
      onChange(e.isEmpty ? '' : e.getHTML());
      const query = slashQuery(e);
      if (query !== null) {
        const coords = e.view.coordsAtPos(e.state.selection.from);
        setMenu({ top: coords.bottom + 6, left: coords.left, query, fromSlash: true });
        setActive(0);
      } else if (menuRef.current?.fromSlash) {
        setMenu(null);
      }
    },
    onSelectionUpdate: ({ editor: e }) => {
      if (e.state.selection.empty) setLinking(false);
      if (menuRef.current?.fromSlash && slashQuery(e) === null) setMenu(null);
    },
  });

  useEffect(() => {
    editor?.setEditable(!readOnly);
  }, [editor, readOnly]);

  const filtered = useMemo(() => {
    const q = (menu?.query ?? '').trim().toLowerCase();
    return q ? blocks.filter((b) => `${b.label} ${b.keywords}`.toLowerCase().includes(q)) : blocks;
  }, [blocks, menu?.query]);

  const openMenu = () => {
    if (!editor) return;
    const coords = editor.view.coordsAtPos(editor.state.selection.from);
    setMenu({ top: coords.bottom + 6, left: coords.left, query: '', fromSlash: false });
    setActive(0);
  };

  const choose = useCallback(
    (block: BlockType) => {
      if (!editor) return;
      if (menuRef.current?.fromSlash) {
        const { $from } = editor.state.selection;
        editor.chain().focus().deleteRange({ from: $from.start(), to: $from.pos }).run();
      }
      setMenu(null);
      block.run(editor);
    },
    [editor]
  );

  keyRef.current = (event) => {
    if (!menuRef.current || !menuRef.current.fromSlash) return false;
    if (event.key === 'ArrowDown') {
      setActive((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      return true;
    }
    if (event.key === 'ArrowUp') {
      setActive((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      return true;
    }
    if (event.key === 'Enter') {
      const block = filtered[active];
      if (block) choose(block);
      return Boolean(block);
    }
    if (event.key === 'Escape') {
      setMenu(null);
      return true;
    }
    return false;
  };

  useEffect(() => {
    if (!menu || menu.fromSlash) return;
    const onDown = (e: MouseEvent) => {
      if (!popoverRef.current?.contains(e.target as Node)) setMenu(null);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [menu]);

  const applyLink = () => {
    if (!editor) return;
    const href = linkHref.trim();
    const chain = editor.chain().focus().extendMarkRange('link');
    if (!href) chain.unsetLink().run();
    else chain.setLink({ href, target: /^https?:\/\//.test(href) ? '_blank' : null }).run();
    setLinking(false);
  };

  if (!editor) return <div className='cms-write__content cms-write__loading' />;

  return (
    <div className='cms-write'>
      {!readOnly && (
        <>
          <BubbleMenu
            editor={editor}
            className='cms-write__bubble'
            shouldShow={({ editor: e, state }) => !state.selection.empty && !e.isActive('image')}
          >
            {linking ? (
              <form
                className='cms-write__link'
                onSubmit={(e) => {
                  e.preventDefault();
                  applyLink();
                }}
              >
                <input
                  value={linkHref}
                  onChange={(e) => setLinkHref(e.target.value)}
                  placeholder='Paste a link, or leave empty to remove'
                  aria-label='Link address'
                  autoFocus
                />
                <button type='submit'>Apply</button>
              </form>
            ) : (
              <>
                <button
                  type='button'
                  className={editor.isActive('bold') ? 'is-on' : ''}
                  onClick={() => editor.chain().focus().toggleBold().run()}
                  title='Bold'
                  aria-label='Bold'
                >
                  <Bold size={15} strokeWidth={2.25} />
                </button>
                <button
                  type='button'
                  className={editor.isActive('italic') ? 'is-on' : ''}
                  onClick={() => editor.chain().focus().toggleItalic().run()}
                  title='Italic'
                  aria-label='Italic'
                >
                  <Italic size={15} strokeWidth={2.25} />
                </button>
                <button
                  type='button'
                  className={editor.isActive('link') ? 'is-on' : ''}
                  onClick={() => {
                    setLinkHref((editor.getAttributes('link').href as string | undefined) ?? '');
                    setLinking(true);
                  }}
                  title='Link'
                  aria-label='Link'
                >
                  <Link2 size={15} strokeWidth={2.25} />
                </button>
                <span className='cms-write__bubble-sep' />
                <button
                  type='button'
                  className={editor.isActive('heading', { level: 2 }) ? 'is-on' : ''}
                  onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                  title='Heading'
                  aria-label='Heading'
                >
                  <Heading2 size={15} strokeWidth={2.25} />
                </button>
                <button
                  type='button'
                  className={editor.isActive('heading', { level: 3 }) ? 'is-on' : ''}
                  onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                  title='Subheading'
                  aria-label='Subheading'
                >
                  <Heading3 size={15} strokeWidth={2.25} />
                </button>
                <button
                  type='button'
                  className={editor.isActive('blockquote') ? 'is-on' : ''}
                  onClick={() => editor.chain().focus().toggleBlockquote().run()}
                  title='Quote'
                  aria-label='Quote'
                >
                  <Quote size={15} strokeWidth={2.25} />
                </button>
              </>
            )}
          </BubbleMenu>

          <FloatingMenu editor={editor} className='cms-write__plus-wrap' options={{ placement: 'left', offset: 12 }}>
            <button type='button' className='cms-write__plus' onClick={openMenu} title='Add a block' aria-label='Add a block'>
              <Plus size={16} strokeWidth={2.5} />
            </button>
          </FloatingMenu>
        </>
      )}

      <EditorContent editor={editor} />

      {menu && (
        <div ref={popoverRef} className='cms-write__inserter' style={{ top: menu.top, left: menu.left }} role='dialog' aria-label='Choose a block'>
          {!menu.fromSlash && (
            <label className='cms-write__inserter-search'>
              <Search size={14} aria-hidden />
              <input
                value={menu.query}
                onChange={(e) => {
                  setMenu((m) => (m ? { ...m, query: e.target.value } : m));
                  setActive(0);
                }}
                placeholder='Search'
                aria-label='Search blocks'
                autoFocus
              />
            </label>
          )}
          {filtered.length === 0 ? (
            <p className='cms-write__inserter-empty'>No blocks match.</p>
          ) : (
            <div className='cms-write__inserter-grid'>
              {filtered.map((block, i) => {
                const Icon = block.icon;
                return (
                  <button
                    key={block.id}
                    type='button'
                    className={`cms-write__block${i === active ? ' is-active' : ''}`}
                    onMouseEnter={() => setActive(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(block)}
                  >
                    <Icon size={20} strokeWidth={1.75} aria-hidden />
                    <span>{block.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
