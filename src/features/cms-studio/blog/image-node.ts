import { Node, mergeAttributes } from '@tiptap/core';

export const ImageNode = Node.create({
  name: 'image',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: null },
      alt: { default: '' },
      uploading: {
        default: false,
        parseHTML: () => false,
        renderHTML: (attributes) => (attributes.uploading ? { 'data-uploading': 'true' } : {}),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'img[src]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['img', mergeAttributes(HTMLAttributes)];
  },
});
