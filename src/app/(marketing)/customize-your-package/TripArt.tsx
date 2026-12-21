export const ART_IMAGE = '/images/stock/dest-dubai.jpg';

const PINS: [number, number][] = [
  [64, 470],
  [190, 392],
  [290, 458],
  [396, 352],
  [540, 432],
];

const ROUTE = 'M64,470 C104,522 146,372 190,392 S262,506 290,458 S352,322 396,352 S498,476 540,432';

export default function TripArt() {
  return (
    <figure className="cb-photo">
      <img src={ART_IMAGE} alt="Downtown Dubai with the Burj Khalifa" />
      <svg className="cb-photo__route" viewBox="0 0 600 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path className="cb-photo__path" d={ROUTE} />
        {PINS.map(([x, y], index) => (
          <g key={index} className="cb-photo__pin" transform={`translate(${x} ${y})`} style={{ animationDelay: `${0.25 + index * 0.18}s` }}>
            <circle r="6" />
            <path d="M0,-12 C-8,-20 -14,-25 -14,-32 A14,14 0 1 1 14,-32 C14,-25 8,-20 0,-12 Z" />
            <circle className="cb-photo__pin-dot" cy="-32" r="5" />
          </g>
        ))}
      </svg>
    </figure>
  );
}
