<template>
  <el-dialog
    :model-value="true"
    title="编辑表格"
    width="min(900px, calc(100vw - 32px))"
    append-to-body
    :close-on-click-modal="false"
    @close="emit('cancel')"
  >
    <p class="table-editor-help">点击单元格修改内容。增删行列会以选中的单元格为准。</p>
    <div class="table-editor-actions">
      <el-button :disabled="!canEditStructure" @click="changeStructure(insertTableRow)">下方插入行</el-button>
      <el-button :disabled="!canEditStructure" @click="changeStructure(insertTableColumn, true)">右侧插入列</el-button>
      <el-button :disabled="!canEditStructure || grid.rows.length <= 1" @click="changeStructure(deleteTableRow)">删除所在行</el-button>
      <el-button :disabled="!canEditStructure || grid.columnCount <= 1" @click="changeStructure(deleteTableColumn, true)">删除所在列</el-button>
    </div>
    <p v-if="grid && !grid.isRectangular" class="table-editor-help">此表格的行列结构不规则，可修改单元格内容。</p>
    <div ref="tableContainer" class="table-editor-grid" @focusin="selectCell" @click="selectCell" @paste.prevent="pasteText" @drop.prevent></div>
    <template #footer>
      <el-button @click="emit('cancel')">取消</el-button>
      <el-button type="primary" @click="emit('apply', cleanTable(table))">应用修改</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { cleanTable } from './table';
import { deleteTableColumn, deleteTableRow, insertTableColumn, insertTableRow, readTableGrid } from './table-grid';

const props = defineProps<{ html: string }>();
const emit = defineEmits<{ cancel: []; apply: [html: string] }>();

const template = document.createElement('template');
template.innerHTML = props.html;
const table = template.content.querySelector('table')!;
const tableContainer = ref<HTMLDivElement>();
const activeCell = shallowRef<HTMLTableCellElement>();
const grid = shallowRef(readTableGrid(table));
const canEditStructure = computed(() => grid.value.isRectangular && Boolean(activeCell.value));

function setEditableCells() {
  for (const cell of grid.value.positions.keys()) {
    cell.contentEditable = 'true';
  }
}

function highlightCell(cell?: HTMLTableCellElement) {
  activeCell.value?.classList.remove('table-editor-selected');
  activeCell.value = cell;
  cell?.classList.add('table-editor-selected');
}

watch(tableContainer, (container) => {
  if (!container) return;
  container.append(table);
  setEditableCells();
});

function selectCell(event: Event) {
  const target = event.target as Element;
  const cell = target.closest<HTMLTableCellElement>('td, th');
  if (cell && grid.value.positions.has(cell)) highlightCell(cell);
}

function pasteText(event: ClipboardEvent) {
  const text = event.clipboardData?.getData('text/plain');
  if (text) document.execCommand('insertText', false, text);
}

function changeStructure(operation: typeof insertTableRow, changesColumns = false) {
  const current = grid.value.positions.get(activeCell.value);
  if (!current || !canEditStructure.value) return;
  operation(grid.value, current);
  if (changesColumns) table.querySelectorAll(':scope > colgroup').forEach((group) => group.remove());
  grid.value = readTableGrid(table);
  setEditableCells();
  if (grid.value.positions.has(current.cell)) return;
  const row = grid.value.slots[Math.min(current.row, grid.value.rows.length - 1)];
  highlightCell(row?.[Math.min(current.column, grid.value.columnCount - 1)]?.cell);
}
</script>

<style scoped>
.table-editor-help {
  margin: 0 0 12px;
  color: var(--el-text-color-regular);
}
.table-editor-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}
.table-editor-actions .el-button {
  margin-left: 0;
}
.table-editor-grid {
  max-height: 55vh;
  overflow: auto;
  padding: 1px;
}
.table-editor-grid :deep(td),
.table-editor-grid :deep(th) {
  min-width: 80px;
  overflow-wrap: anywhere;
}
.table-editor-grid :deep(.table-editor-selected) {
  outline: 2px solid var(--el-color-primary);
  outline-offset: -2px;
}
</style>
