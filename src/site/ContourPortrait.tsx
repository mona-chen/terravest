/** A contour portrait for people without a photograph: each name gives its own hill. */
export default function ContourPortrait({ name, tone }: { name: string; tone: string }) {
  const seed = [...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7);
  const wobble = (angle: number) =>
    Math.sin(angle * 2 + seed) * 0.16 + Math.sin(angle * 3 + seed * 1.7) * 0.1 + Math.sin(angle * 5 + seed * 0.6) * 0.045;
  const rings = Array.from({ length: 11 }, (_, ring) => {
    const radius = 22 + ring * 22;
    const points = Array.from({ length: 72 }, (_, i) => {
      const angle = (i / 72) * Math.PI * 2;
      const r = radius * (1 + wobble(angle) * (0.5 + ring * 0.09));
      return `${(150 + Math.cos(angle) * r).toFixed(1)} ${(205 + Math.sin(angle) * r * 1.12).toFixed(1)}`;
    });
    return `M${points.join('L')}Z`;
  });
  const initials = name.split(' ').slice(0, 2).map((word) => word[0]).join('');
  return (
    <svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={`h-full w-full ${tone}`}>
      {rings.map((d, index) => <path key={index} d={d} className={`fill-none stroke-current ${index % 5 === 0 ? 'stroke-[2.5]' : 'stroke-1'}`} />)}
      <text x="24" y="374" className="fill-current font-archivo text-[64px] font-bold">{initials}</text>
    </svg>
  );
}
