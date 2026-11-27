import { MAPS } from '../data/maps.js';

export const TILE_TYPES = {
  GRASS: 'grass',
  PATH: 'path',
  DECOR: 'decor',
  HOME: 'home',
};

/**
 * 12x8 kare ızgara haritası: tekli, ikili ve üçlü giriş kollarını (paths) destekler.
 */
export class Grid {
  constructor(cols = 12, rows = 8, tileSize = 80, mapConfig = MAPS.stage1) {
    this.cols = cols;
    this.rows = rows;
    this.tileSize = tileSize;
    this.width = cols * tileSize;
    this.height = rows * tileSize;

    this.loadMap(mapConfig);
  }

  loadMap(mapConfig) {
    this.mapId = mapConfig.id;
    this.stageNumber = mapConfig.stageNumber || 1;
    this.biome = mapConfig.biome || 'garden';
    this.mapName = mapConfig.name;

    const rawPaths = mapConfig.paths || (mapConfig.pathCells ? [mapConfig.pathCells] : []);
    this.pathsCells = rawPaths.map((lane) => lane.map((c) => ({ ...c })));
    this.pathCells = this.pathsCells[0] || [];
    this.entryCells = this.pathsCells.map((lane) => lane[0]);
    this.decorCells = (mapConfig.decorCells || []).map((d) => ({ ...d }));

    this.cells = [];
    this.buildGrid();
    this.routes = this.pathsCells.map((lane) => this.buildSmoothWaypointsForLane(lane));
    this.waypoints = this.routes[0] || [];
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

    for (const lane of this.pathsCells) {
      lane.forEach((cell, idx) => {
        const isHome = idx === lane.length - 1;
        if (isHome) {
          this.cells[cell.row][cell.col].type = TILE_TYPES.HOME;
        } else if (this.cells[cell.row][cell.col].type !== TILE_TYPES.HOME) {
          this.cells[cell.row][cell.col].type = TILE_TYPES.PATH;
        }
      });
    }

    for (const d of this.decorCells) {
      if (this.cells[d.row][d.col].type === TILE_TYPES.GRASS) {
        this.cells[d.row][d.col].type = TILE_TYPES.DECOR;
        this.cells[d.row][d.col].decorKind = d.decorKind;
      }
    }
  }

  reset() {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        this.cells[r][c].cat = null;
      }
    }
  }

  buildSmoothWaypointsForLane(lane) {
    const ts = this.tileSize;
    const centers = lane.map((c) => ({
      x: c.col * ts + ts / 2,
      y: c.row * ts + ts / 2,
    }));

    const first = lane[0];
    let startPt = { x: centers[0].x - 58, y: centers[0].y };
    if (first.row === 0 && first.col > 0) {
      startPt = { x: centers[0].x, y: -18 };
    } else if (first.row === this.rows - 1 && first.col > 0) {
      startPt = { x: centers[0].x, y: this.height + 18 };
    } else if (first.col === 0) {
      startPt = { x: -18, y: centers[0].y };
    }

    const points = [startPt];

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

  getRouteWaypoints(laneIndex = 0) {
    if (this.routes.length === 0) return [];
    return this.routes[laneIndex % this.routes.length];
  }

  getPathTileCenters() {
    const ts = this.tileSize;
    const seen = new Set();
    const list = [];
    for (const lane of this.pathsCells) {
      for (let i = 0; i < lane.length - 1; i++) {
        const c = lane[i];
        const key = `${c.col},${c.row}`;
        if (!seen.has(key)) {
          seen.add(key);
          list.push({ x: c.col * ts + ts / 2, y: c.row * ts + ts / 2 });
        }
      }
    }
    return list;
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
