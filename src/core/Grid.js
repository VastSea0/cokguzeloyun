export const TILE_TYPES = {
  GRASS: 'grass',
  PATH: 'path',
  DECOR: 'decor',
  HOME: 'home',
};

/**
 * 12x8 kare ızgara haritası, kıvrımlı taş patika rotası ve dekoratif bahçe engelleri.
 */
export class Grid {
  constructor(cols = 12, rows = 8, tileSize = 80) {
    this.cols = cols;
    this.rows = rows;
    this.tileSize = tileSize;
    this.width = cols * tileSize;
    this.height = rows * tileSize;

    this.pathCells = [
      { col: 0, row: 2 },
      { col: 1, row: 2 },
      { col: 2, row: 2 },
      { col: 3, row: 2 },
      { col: 3, row: 3 },
      { col: 3, row: 4 },
      { col: 3, row: 5 },
      { col: 4, row: 5 },
      { col: 5, row: 5 },
      { col: 6, row: 5 },
      { col: 6, row: 4 },
      { col: 6, row: 3 },
      { col: 6, row: 2 },
      { col: 6, row: 1 },
      { col: 7, row: 1 },
      { col: 8, row: 1 },
      { col: 9, row: 1 },
      { col: 9, row: 2 },
      { col: 9, row: 3 },
      { col: 9, row: 4 },
      { col: 9, row: 5 },
      { col: 9, row: 6 },
      { col: 10, row: 6 },
      { col: 11, row: 6 },
    ];

    this.decorCells = [
      { col: 1, row: 5, decorKind: 'pond' },
      { col: 4, row: 0, decorKind: 'flowerbed' },
      { col: 10, row: 2, decorKind: 'flowerbed' },
      { col: 1, row: 0, decorKind: 'stump' },
      { col: 7, row: 7, decorKind: 'stump' },
    ];

    this.cells = [];
    this.waypoints = [];

    this.buildGrid();
    this.waypoints = this.buildSmoothWaypoints();
  }

  buildGrid() {
    this.cells = Array.from({ length: this.rows }, (_, row) =>
      Array.from({ length: this.cols }, (_, col) => ({
        col,
        row,
        type: TILE_TYPES.GRASS,
        decorKind: null,
        cat: null,
      }))
    );

    this.pathCells.forEach((cell, idx) => {
      const isHome = idx === this.pathCells.length - 1;
      this.cells[cell.row][cell.col].type = isHome ? TILE_TYPES.HOME : TILE_TYPES.PATH;
    });

    for (const d of this.decorCells) {
      this.cells[d.row][d.col].type = TILE_TYPES.DECOR;
      this.cells[d.row][d.col].decorKind = d.decorKind;
    }
  }

  reset() {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        this.cells[r][c].cat = null;
      }
    }
  }

  buildSmoothWaypoints() {
    const ts = this.tileSize;
    const centers = this.pathCells.map((c) => ({
      x: c.col * ts + ts / 2,
      y: c.row * ts + ts / 2,
    }));

    const points = [{ x: -18, y: centers[0].y }];

    for (let i = 0; i < centers.length; i++) {
      if (i === 0 || i === centers.length - 1) {
        points.push(centers[i]);
        continue;
      }

      const prev = centers[i - 1];
      const curr = centers[i];
      const next = centers[i + 1];

      const dx1 = Math.sign(curr.x - prev.x);
      const dy1 = Math.sign(curr.y - prev.y);
      const dx2 = Math.sign(next.x - curr.x);
      const dy2 = Math.sign(next.y - curr.y);

      // Köşe dönüşlerinde yumuşak kavisli geçiş noktaları oluştur
      if (dx1 !== dx2 || dy1 !== dy2) {
        const offset = 24;
        const pIn = { x: curr.x - dx1 * offset, y: curr.y - dy1 * offset };
        const pMid = {
          x: curr.x - dx1 * offset * 0.28 + dx2 * offset * 0.28,
          y: curr.y - dy1 * offset * 0.28 + dy2 * offset * 0.28,
        };
        const pOut = { x: curr.x + dx2 * offset, y: curr.y + dy2 * offset };
        points.push(pIn, pMid, pOut);
      } else {
        points.push(curr);
      }
    }

    const last = centers[centers.length - 1];
    points.push({ x: last.x + 22, y: last.y });
    return points;
  }

  getTile(col, row) {
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) return null;
    return this.cells[row][col];
  }

  getCellCenter(col, row) {
    return {
      x: col * this.tileSize + this.tileSize / 2,
      y: row * this.tileSize + this.tileSize / 2,
    };
  }

  canPlaceAt(col, row) {
    const tile = this.getTile(col, row);
    return Boolean(tile && tile.type === TILE_TYPES.GRASS && !tile.cat);
  }

  placeCat(col, row, cat) {
    const tile = this.getTile(col, row);
    if (!tile || tile.type !== TILE_TYPES.GRASS || tile.cat) return false;
    tile.cat = cat;
    return true;
  }

  removeCat(col, row) {
    const tile = this.getTile(col, row);
    if (!tile || !tile.cat) return null;
    const removed = tile.cat;
    tile.cat = null;
    return removed;
  }

  screenToCell(clientX, clientY, canvas) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const normX = (clientX - rect.left) / rect.width;
    const normY = (clientY - rect.top) / rect.height;
    if (normX < 0 || normX >= 1 || normY < 0 || normY >= 1) return null;

    const col = Math.floor(normX * this.cols);
    const row = Math.floor(normY * this.rows);
    return { col, row };
  }
}
