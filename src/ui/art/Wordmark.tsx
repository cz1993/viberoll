import { useId } from 'react';

// One grid for the two faces, their inset highlights and the stepped extrusion.
const VIBE =
  'M0 0H5V8H6V11H7V14H9V11H10V8H11V0H16V9H15V12H14V15H13V17H12V19H4V17H3V15H2V12H1V9H0Z M18 5H23V19H18Z M18 -1H23V3H18Z M25 0H30V5H37V6H38V7H39V17H38V18H37V19H25Z M30 9V15H34V9Z M43 5H53V6H54V7H55V14H46V16H54V19H43V18H42V17H41V7H42V6H43Z M46 8V11H50V8Z';
const ROLL =
  'M58 0H71V1H73V3H74V10H73V11H71V13H72V15H73V17H74V19H68V17H67V15H66V13H65V12H63V19H58Z M63 4V8H69V4Z M78 5H88V6H89V7H90V17H89V18H88V19H78V18H77V17H76V7H77V6H78Z M81 9V15H85V9Z M92 0H97V15H98V19H94V18H93V17H92Z M100 0H105V15H106V19H102V18H101V17H100Z';

export function Wordmark() {
  const id = useId();
  return (
    <svg
      viewBox="-4 -5 114 31"
      role="img"
      aria-label="VibeRoll"
      className="wordmark"
      shapeRendering="crispEdges"
    >
      <defs>
        <path id={id} fillRule="evenodd" d={VIBE + ' ' + ROLL} />
        {['cream', 'honey'].map((tone, i) => (
          <linearGradient
            key={tone}
            id={id + tone}
            x1="0"
            y1="0"
            x2="0"
            y2="19"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor={i ? '#fff7ad' : '#fffef5'} />
            <stop offset=".5" stopColor={i ? '#ffda5a' : '#fff8d2'} />
            <stop offset=".5" stopColor={i ? '#ffc43c' : '#ffe8ac'} />
            <stop offset="1" stopColor={i ? '#ff9138' : '#ffc471'} />
          </linearGradient>
        ))}
      </defs>
      {[3, 1, 0].map((y) => (
        <use key={y} href={'#' + id} y={y} stroke="#130f2c" strokeWidth="3.8" />
      ))}
      <use href={'#' + id} y="2.5" fill="#6a3047" stroke="#150d26" strokeWidth="1" />
      <use href={'#' + id} y="1.5" fill="#b65030" />
      <use href={'#' + id} y=".8" fill="#e47739" />
      <path d={VIBE} fillRule="evenodd" fill={'url(#' + id + 'cream)'} />
      <path d={ROLL} fillRule="evenodd" fill={'url(#' + id + 'honey)'} />
      <path
        fill="#fffef3"
        d="M0 0H5V1H1V5H0Z M11 0H16V1H12V4H11Z M18 5H23V6H19V9H18Z M25 0H30V1H26V6H25Z M30 5H37V6H30Z M43 5H53V6H43Z M58 0H71V1H59V5H58Z M78 5H88V6H78Z M92 0H97V1H93V5H92Z M100 0H105V1H101V5H100Z"
      />
    </svg>
  );
}
