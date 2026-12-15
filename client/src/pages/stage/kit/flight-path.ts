/** A found clue's name, flying from where it was tapped to where the page counts it (`.fly`) */
export interface FlightPath {
  id: number;
  text: string;
  from: { left: number; top: number };
  to: { left: number; top: number };
}

/** The path from one element to another, for a flight */
export const flightBetween = (id: number, text: string, from: Element, to: Element): FlightPath => {
  const start = from.getBoundingClientRect();
  const end = to.getBoundingClientRect();
  return { id, text, from: { left: start.left, top: start.top }, to: { left: end.left, top: end.top } };
};
