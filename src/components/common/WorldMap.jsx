import styled from "styled-components";
import { colors, fonts } from "../../data/Colors-data";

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
