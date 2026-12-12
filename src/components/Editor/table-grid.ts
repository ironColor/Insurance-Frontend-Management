interface CellPosition {
  cell: HTMLTableCellElement;
  row: number;
  column: number;
  rowSpan: number;
  colSpan: number;
}

export function readTableGrid(table: HTMLTableElement) {
  const rows = Array.from(table.rows);
  const slots: CellPosition[][] = rows.map(() => []);
  const positions = new Map<HTMLTableCellElement, CellPosition>();
  let hasOverlap = false;

  rows.forEach((row, rowIndex) => {
    const group = row.parentElement as HTMLTableSectionElement;
    let column = 0;
    for (const cell of Array.from(row.cells)) {
      while (slots[rowIndex][column]) column += 1;
      const rowSpan = Math.min(cell.rowSpan, group.rows.length - row.sectionRowIndex);
      const position = { cell, row: rowIndex, column, rowSpan, colSpan: cell.colSpan };
      positions.set(cell, position);
      for (let y = rowIndex; y < rowIndex + rowSpan; y += 1) {
        for (let x = column; x < column + cell.colSpan; x += 1) {
          if (slots[y][x]) hasOverlap = true;
          slots[y][x] ??= position;
        }
      }
      column += cell.colSpan;
    }
  });

  const columnCount = slots.reduce((count, row) => Math.max(count, row.length), 0);
  const isRectangular = !hasOverlap && columnCount > 0 && slots.every((row) => row.length === columnCount && Array.from(row).every(Boolean));
  return { rows, slots, positions, columnCount, isRectangular };
}

type TableGrid = ReturnType<typeof readTableGrid>;

function createCell(row: HTMLTableRowElement, neighbor?: CellPosition) {
  return document.createElement(row.parentElement?.tagName === 'THEAD' || neighbor?.cell.tagName === 'TH' ? 'th' : 'td');
}

function cellAtOrAfter(grid: TableGrid, row: HTMLTableRowElement, column: number) {
  return Array.from(row.cells).find((cell) => grid.positions.get(cell)!.column >= column) ?? null;
}

export function insertTableRow(grid: TableGrid, current: CellPosition) {
  const rowIndex = current.row + current.rowSpan - 1;
  const after = grid.rows[rowIndex];
  const row = document.createElement('tr');
  after.after(row);
  const extended = new Set<CellPosition>();
  for (let column = 0; column < grid.columnCount; column += 1) {
    const above = grid.slots[rowIndex][column];
    if (above === grid.slots[rowIndex + 1]?.[column]) {
      extended.add(above);
    } else {
      row.append(createCell(row, above));
    }
  }
  extended.forEach(({ cell, rowSpan }) => (cell.rowSpan = rowSpan + 1));
}

export function deleteTableRow(grid: TableGrid, current: CellPosition) {
  const row = grid.rows[current.row];
  const next = grid.rows[current.row + 1];
  for (const position of new Set(grid.slots[current.row])) {
    if (position.rowSpan === 1) continue;
    position.cell.rowSpan = position.rowSpan - 1;
    if (position.row === current.row) {
      next.insertBefore(position.cell, cellAtOrAfter(grid, next, position.column));
    }
  }
  row.remove();
}

export function insertTableColumn(grid: TableGrid, current: CellPosition) {
  const column = current.column + current.colSpan;
  const extended = new Set<CellPosition>();
  grid.rows.forEach((row, rowIndex) => {
    const left = grid.slots[rowIndex][column - 1];
    if (left === grid.slots[rowIndex][column]) {
      extended.add(left);
    } else {
      row.insertBefore(createCell(row, left), cellAtOrAfter(grid, row, column));
    }
  });
  extended.forEach(({ cell, colSpan }) => (cell.colSpan = colSpan + 1));
}

export function deleteTableColumn(grid: TableGrid, current: CellPosition) {
  const affected = new Set(grid.slots.map((row) => row[current.column]));
  for (const { cell, colSpan } of affected) {
    if (colSpan > 1) {
      cell.colSpan = colSpan - 1;
    } else {
      cell.remove();
    }
  }
}
