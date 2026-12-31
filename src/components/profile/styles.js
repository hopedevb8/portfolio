import { createGlobalStyle, css } from 'styled-components';

export const DISPLAY = `'Bungee', 'Arial Black', sans-serif`;
const TEXT = `'Be Vietnam Pro', system-ui, sans-serif`;

const ProfileStyle = createGlobalStyle`
  :root {
    --wall: #c9e6dc;
    --paper: #ffffff;
    --ink: #10192f;
    --ink-soft: #4a566e;
    --rule: #d4dbe0;
    --sign: #17509e; /* the blue of a Vietnamese street-name plate */
    --sign-deep: #0f3b78;
    --yellow: #fbbc2a;
    --red: #cf3a24;
    --road: #3a4560;
    --edge: clamp(20px, 5vw, 72px);
    /* Painted lettering: the name, number plates and kilometre stones. Everything else is --text. */
    --display: ${DISPLAY};
    --text: ${TEXT};
  }

  *, *::before, *::after { box-sizing: border-box; }

  html {
    scroll-behavior: smooth;
    scroll-padding-top: 88px;
    -webkit-text-size-adjust: 100%;
  }

  body {
    margin: 0;
    background: var(--ink); /* shows below the footer on short pages */
    color: var(--ink);
    font: 400 1.0625rem/1.6 var(--text);
    -webkit-font-smoothing: antialiased;
  }

  h1, h2, h3, p, ul, ol, dl, dd, figure { margin: 0; padding: 0; }
  ul, ol { list-style: none; }
  img, svg { display: block; max-width: 100%; }
  a { color: inherit; text-underline-offset: 0.2em; text-decoration-thickness: 2px; }

  h2 {
    font: 700 clamp(1.8rem, 3.4vw, 2.6rem)/1.15 var(--text);
    letter-spacing: -0.02em;
    text-wrap: balance;
  }

  h3 {
    font: 700 1.25rem/1.3 var(--text);
    letter-spacing: -0.01em;
  }

  p { text-wrap: pretty; }

  ::selection { background: var(--ink); color: var(--yellow); }

  :focus-visible { outline: 3px solid var(--red); outline-offset: 3px; }

  @media (prefers-reduced-motion: reduce) {
    html { scroll-behavior: auto; }
    *, *::before, *::after { animation: none !important; transition: none !important; }
  }
`;

export const wrap = css`
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
  padding-inline: var(--edge);
`;

export const button = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  padding: 0 20px;
  border: 1.5px solid currentColor;
  border-radius: 6px;
  background: transparent;
  color: var(--ink);
  font: 600 1rem/1 var(--text);
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.15s, color 0.15s;

  &:hover {
    background: var(--ink);
    border-color: var(--ink);
    color: #fff;
  }
`;

export const solidButton = css`
  ${button};
  border-color: var(--sign);
  background: var(--sign);
  color: #fff;

  &:hover {
    background: var(--sign-deep);
    border-color: var(--sign-deep);
  }
`;

/** An enamel street plate: blue, with a white line just inside the edge. */
export const plate = css`
  position: relative;
  background: var(--sign);
  color: #fff;

  &::before {
    content: '';
    position: absolute;
    inset: 5px;
    border: 1.5px solid #fff;
    border-radius: 5px;
    pointer-events: none;
  }
`;

/** Label and value pairs, one per row. */
export const factList = css`
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  font-size: 0.95rem;
  line-height: 1.45;

  dt,
  dd {
    padding: 9px 0;
    border-top: 1px solid var(--rule);
  }

  dt {
    padding-right: 20px;
    color: var(--ink-soft);
  }

  dd {
    font-weight: 600;
    overflow-wrap: anywhere;
  }
`;

export default ProfileStyle;
