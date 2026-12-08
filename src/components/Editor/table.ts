/** Preserve pasted table structure without accepting scripts, event handlers or remote content. */
export function cleanTable(source: Element): string {
  const tags = new Set([
    'TABLE',
    'CAPTION',
    'COLGROUP',
    'COL',
    'THEAD',
    'TBODY',
    'TFOOT',
    'TR',
    'TH',
    'TD',
    'P',
    'BR',
    'STRONG',
    'B',
    'EM',
    'I',
    'U',
    'S',
    'SPAN'
  ]);
  const copy = (node: Node, parent: Element) => {
    if (node.nodeType === Node.TEXT_NODE) {
      parent.appendChild(document.createTextNode(node.textContent || ''));
      return;
    }
    if (!(node instanceof Element) || ['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT'].includes(node.tagName)) return;
    const target = tags.has(node.tagName) ? document.createElement(node.tagName.toLowerCase()) : parent;
    if (target !== parent) {
      if (node.tagName === 'TABLE') target.setAttribute('style', 'width:100%;border-collapse:collapse');
      if (['TD', 'TH'].includes(node.tagName)) {
        target.setAttribute('style', 'border:1px solid #c0c4cc;padding:8px;white-space:normal');
        for (const key of ['colspan', 'rowspan']) {
          const value = node.getAttribute(key) || '';
          if (/^\d{1,2}$/.test(value) && Number(value) > 0) target.setAttribute(key, value);
        }
      }
      parent.appendChild(target);
    }
    Array.from(node.childNodes).forEach((child) => copy(child, target));
  };
  const wrapper = document.createElement('div');
  copy(source, wrapper);
  return wrapper.innerHTML;
}

export function registerTablePaste(Quill: any) {
  if (Quill.imports['formats/pastedTable']) return;
  const BlockEmbed = Quill.import('blots/block/embed');
  class PastedTable extends BlockEmbed {
    static blotName = 'pastedTable';
    static tagName = 'div';
    static className = 'ql-pasted-table';
    static create(html: string) {
      const node = super.create();
      const source = document.createElement('div');
      source.innerHTML = html;
      node.innerHTML = cleanTable(source);
      node.setAttribute('contenteditable', 'false');
      return node;
    }
    static value(node: Element) {
      return cleanTable(node);
    }
  }
  Quill.register(PastedTable);
}
