import { createGlobalStyle, css } from 'styled-components';

export const DISPLAY = `'Bungee', 'Arial Black', sans-serif`;

const ProfileStyle = createGlobalStyle`
  :root {
    --wall: #c9e6dc;
    --wall-deep: #a9d3c5;
    --paper: #fdf9ee;
    --ink: #10192f;
    --ink-soft: #3d4a63;
    --yellow: #fbbc2a;
    --red: #cf3a24;
    --mint: #5be2d4;
    --leaf: #146052;
    --kraft: #dba968;
    --road: #3a4560;
    --edge: clamp(20px, 5vw, 72px);
    --display: ${DISPLAY};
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
    font: 400 1.0625rem/1.65 'Be Vietnam Pro', system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
  }

  h1, h2, h3, p, ul, ol, dl, dd, figure { margin: 0; padding: 0; }
  ul, ol { list-style: none; }
  img, svg { display: block; max-width: 100%; }
  a { color: inherit; text-underline-offset: 0.2em; text-decoration-thickness: 2px; }

  h2 {
    font: 400 clamp(1.9rem, 4.6vw, 3.4rem)/1.05 var(--display);
    text-wrap: balance;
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
  padding: 0 22px;
  border: 2px solid var(--ink);
  border-radius: 6px;
  background: transparent;
  color: var(--ink);
  font: 600 1rem/1 'Be Vietnam Pro', system-ui, sans-serif;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.18s, color 0.18s;

  &:hover {
    background: var(--ink);
    color: var(--paper);
  }
`;

export const solidButton = css`
  ${button};
  background: var(--ink);
  color: var(--paper);

  &:hover {
    background: var(--red);
    border-color: var(--red);
  }
`;

export default ProfileStyle;
