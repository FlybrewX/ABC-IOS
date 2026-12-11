/** Fit every activity into the measured space below the map's phone header. */
export const getWorldMapGridLayout = (width: number, height: number, count: number, landscape: boolean) => {
  // Landscape uses 4 columns, or 5 once there are more than 12 games, so rows stay tall enough.
  const columns = Math.min(landscape ? (count > 12 ? 5 : 4) : 2, Math.max(1, count));
  const rows = Math.max(1, Math.ceil(count / columns));
  const gap = 8;
  const cardWidth = Math.floor(Math.max(0, width - gap * (columns - 1)) / columns);
  const cardHeight = Math.floor(Math.max(0, height - gap * (rows - 1)) / rows);
  const bubbleSize = Math.max(0, Math.min(132, cardWidth - 12, cardHeight - 50));
  return { columns, rows, gap, cardWidth, cardHeight, bubbleSize };
};
