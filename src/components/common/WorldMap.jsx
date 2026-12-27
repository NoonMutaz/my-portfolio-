import { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { colors, fonts } from "../../data/Colors-data";
import { paintWorld } from "./worldEngine";

const Frame = styled.div`
  position: relative;
  width: 100%;
  max-width: ${({ $map }) => ($map.maxWidth ? `${$map.maxWidth}px` : "none")};
  margin: 0 auto;
  aspect-ratio: ${({ $map }) => `${$map.width} / ${$map.height}`};
  /* Lets text on the map scale with it, in cqw units */
  container-type: inline-size;
`;

const Terrain = styled.canvas`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: ${({ $ready }) => ($ready ? 1 : 0)};
  transition: opacity 0.9s ease;
`;

export const RegionName = styled.h3`
  position: absolute;
  transform: translate(-50%, -50%);
  margin: 0;
  font-family: ${fonts.display};
  font-size: clamp(0.72rem, 1.25vw, 0.9rem);
  font-weight: 600;
  letter-spacing: 0.34em;
  text-transform: uppercase;
  white-space: nowrap;
  color: ${colors.accentLight};
  text-shadow: 0 0 10px #010510, 0 0 4px #010510;
`;

export const CityLight = styled.span`
  display: block;
  width: 1.4em;
  height: 1.4em;
  border-radius: 50%;
  background: radial-gradient(circle, #fffbeb 0 22%, #fcd34d 40%, rgba(251, 191, 36, 0) 72%);
  box-shadow: 0 0 26px 7px rgba(251, 191, 36, 0.4);
`;

/** A freshly generated world. Children are positioned on top of it. */
export default function WorldMap({ map, regions, children }) {
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(false);
    return paintWorld(canvasRef.current, map, regions, () => setReady(true));
  }, [map, regions]);

  return (
    <Frame $map={map}>
      <Terrain ref={canvasRef} $ready={ready} aria-hidden="true" />
      {children}
    </Frame>
  );
}
