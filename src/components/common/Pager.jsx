import styled from "styled-components";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { colors, fonts } from "../../data/Colors-data";
import { t } from "../../i18n";

const Row = styled.div`
  display: flex;
  align-items: stretch;
  gap: 0.6rem;
`;

const Button = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  min-width: 48px;
  /* Room for a name on two lines, so nothing jumps from one to the next */
  min-height: 74px;
  padding: 0.5rem 0.8rem;
  border-radius: 10px;
  border: 1px solid ${colors.borderHover};
  background: rgba(14, 165, 233, 0.12);
  color: ${colors.white};
  text-align: start;
  transition: background 0.2s ease;

  svg {
    flex: none;
    color: ${colors.accentLight};
  }

  &:active {
    background: rgba(14, 165, 233, 0.4);
  }
`;

const Next = styled(Button)`
  flex: 1;
  min-width: 0;
  justify-content: space-between;
  background: linear-gradient(100deg, rgba(14, 165, 233, 0.4), rgba(14, 165, 233, 0.16));
`;

const Name = styled.span`
  display: flex;
  flex-direction: column;
  min-width: 0;

  /* Shown where there is room for it */
  &[data-previous] {
    display: none;
  }

  small {
    font-size: 0.76rem;
    color: ${colors.accentLight};
  }

  strong {
    font-family: ${fonts.display};
    font-size: 0.92rem;
    font-weight: 600;
    line-height: 1.25;
  }
`;

const Position = styled.span`
  align-self: center;
  flex: none;
  min-width: 3rem;
  text-align: center;
  font-family: ${fonts.display};
  font-weight: 700;
  color: ${colors.white};
  white-space: nowrap;
`;

const PreviousIcon = t(FaChevronLeft, FaChevronRight);
const NextIcon = t(FaChevronRight, FaChevronLeft);

/**
 * Where you are, and buttons that name what comes next. It goes round, so neither button runs out.
 * `onTurn` gets -1 or 1.
 */
export default function Pager({ names, selected, onTurn, label, previousLabel, nextLabel, controls, className }) {
  const previous = names[(selected + names.length - 1) % names.length];
  const next = names[(selected + 1) % names.length];

  return (
    <Row className={className} role="group" aria-label={label}>
      <Button
        type="button"
        aria-label={`${previousLabel}: ${previous}`}
        aria-controls={controls}
        onClick={() => onTurn(-1)}
      >
        <PreviousIcon />
        <Name data-previous>
          <small>{previousLabel}</small>
          <strong>{previous}</strong>
        </Name>
      </Button>
      <Position aria-live="polite">
        {selected + 1} {t("of", "من")} {names.length}
      </Position>
      <Next type="button" aria-controls={controls} onClick={() => onTurn(1)}>
        <Name>
          <small>{nextLabel}</small>
          <strong>{next}</strong>
        </Name>
        <NextIcon />
      </Next>
    </Row>
  );
}
