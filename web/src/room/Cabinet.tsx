// The Cabinet's door opens directly to the public register.

import cabinetArt from '../assets/pixel/cabinet.png';
import { PLACES } from '../pixel/layout';
import { at } from '../pixel/place';
import { Sprite } from '../pixel/Sprite';
import { Link } from './nav';

export function Cabinet() {
  return (
    <Link
      href="/reports"
      className="object object--cabinet px-at"
      style={at(PLACES.cabinet)}
      data-object="cabinet"
      aria-label="The Cabinet: public letters to High Command."
    >
      <Sprite src={cabinetArt} frames={3} className="object__art cabinet" />
      <span className="plaque">The Cabinet</span>
      <span className="describer" aria-hidden="true">Letters to High Command, filed by when they came.</span>
    </Link>
  );
}
