import { useId, type ComponentProps } from 'react';
import { HEX_PATH } from '../../map/hexagon.ts';
import { HexShape } from '../../map/HexShape.tsx';

/**
 * A button of the machine as a cell of honeycomb, the same cell as a stage on the home page. With `honey`, the cell
 * has honey in it, and the sheet says how high it stands
 */
export function HoneyKey({
  className,
  honey = false,
  children,
  ...button
}: ComponentProps<'button'> & { honey?: boolean }) {
  const clip = `${useId()}-clip`;
  return (
    <button type="button" className={`honey-key ${className ?? ''}`} {...button}>
      <HexShape>
        {honey && (
          <>
            <clipPath id={clip}>
              <path d={HEX_PATH} />
            </clipPath>
            <g clipPath={`url(#${clip})`}>
              <path className="hex-honey" d="M0 40C34 24 62 24 100 38S168 52 200 34V226H0Z" />
            </g>
          </>
        )}
        <path className="hex-edge" d={HEX_PATH} />
      </HexShape>
      <span className="honey-key-text">{children}</span>
    </button>
  );
}
