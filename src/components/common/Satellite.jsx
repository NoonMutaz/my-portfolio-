import styled from "styled-components";
import satellite from "../../assets/satellite.webp";

const Photo = styled.img`
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  object-fit: contain;
  user-select: none;
`;

/** Space telescope with gold foil, two solar panels and four cameras in its hood. */
export default function Satellite() {
  return <Photo src={satellite} alt="" draggable="false" decoding="async" />;
}
