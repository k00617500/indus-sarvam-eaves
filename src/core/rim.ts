/** How wide each flower border is on the web. The same rules as --rim in public/garden.css, so the layout knows the room it really has. */
export function rimOf(width: number, height: number) {
  if (height <= 520) return Math.min(height * .07, width * .04)
  if (width <= 380) return 13
  if (width <= 800) return Math.min(35, Math.max(16, width * .05))
  if (width <= 1250) return width * .045
  return Math.max(48, Math.min(width * .07, height * .14))
}
