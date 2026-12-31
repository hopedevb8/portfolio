import styled, { css } from 'styled-components';
import { button, factList, plate, solidButton } from '../profile/styles';

const round = css`
  display: grid;
  place-items: center;
  flex: none;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: none;
  color: inherit;
  cursor: pointer;

  svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.25;
    stroke-linecap: round;
  }
`;

export const Stage = styled.main`
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: #bfe3dc;
  color: var(--ink);
  user-select: none;
  -webkit-user-select: none;

  canvas.world {
    display: block;
    width: 100%;
    height: 100%;
    touch-action: none;
    opacity: 0;
    transition: opacity 0.7s;
  }

  &.ready canvas.world {
    opacity: 1;
  }

  button {
    font-family: inherit;
  }
`;

const keycaps = css`
  kbd {
    display: inline-grid;
    place-items: center;
    min-width: 26px;
    height: 26px;
    padding: 0 7px;
    border: 1.5px solid currentColor;
    border-bottom-width: 3px;
    border-radius: 5px;
    font: 600 0.8125rem/1 var(--text);
  }
`;

/* Before the first move: a name beside the bike, and how to set off */
export const Intro = styled.section`
  ${keycaps};
  position: absolute;
  left: clamp(24px, 8vw, 128px);
  top: 50%;
  max-width: calc(100% - 48px);
  font-size: 1.125rem;
  transform: translateY(-50%);
  transition: color 0.7s;
  pointer-events: none;

  &.night {
    color: #fff;
  }

  h1 {
    margin: 0 0 10px;
    font: 400 clamp(2.8rem, 6vw, 5.4rem) / 0.95 var(--display);
  }

  .failed {
    max-width: 24em;
    margin-top: 18px;
  }

  a {
    font-weight: 600;
    pointer-events: auto;
  }

  .hint {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
    min-height: 30px;
    margin-top: 30px;
    font-weight: 600;
  }

  .hint span {
    display: flex;
    gap: 4px;
  }

  kbd {
    min-width: 32px;
    height: 32px;
    font-size: 0.9375rem;
  }

  @media (max-aspect-ratio: 1/1) {
    top: calc(max(16px, env(safe-area-inset-top)) + 76px);
    transform: none;

    .hint {
      margin-top: 14px;
    }
  }

  @media (max-height: 460px) {
    top: 24px;
    font-size: 1rem;
    transform: none;

    h1 {
      font-size: 2.2rem;
    }

    .hint {
      margin-top: 8px;
    }
  }
`;

/*
 * Over the town, each colour has one job: white for the count and the menu,
 * dark for passing messages, yellow for the thing you can do right now.
 */
export const Hud = styled.div`
  ${keycaps};
  --top: max(16px, env(safe-area-inset-top));
  --left: max(16px, env(safe-area-inset-left));
  --right: max(16px, env(safe-area-inset-right));
  --bottom: max(16px, env(safe-area-inset-bottom));
  position: absolute;
  inset: 0;
  pointer-events: none;

  button,
  a,
  .stick {
    pointer-events: auto;
  }

  .count {
    position: absolute;
    left: var(--left);
    top: var(--top);
    display: grid;
    justify-items: start;
    gap: 8px;
  }

  /* The bike's number plate */
  .plate {
    min-width: 104px;
    padding: 7px 12px 6px;
    border: 3px solid #fff;
    border-radius: 7px;
    background: #fff;
    box-shadow: inset 0 0 0 1.5px var(--ink);
    text-align: center;
    line-height: 1.2;
  }

  .plate span {
    display: block;
    font-size: 0.85rem;
    font-weight: 600;
  }

  .plate b {
    display: block;
    font: 400 1.6rem/1.1 var(--display);
  }

  .count p,
  .note {
    padding: 7px 12px;
    border-radius: 6px;
    background: rgba(16, 25, 47, 0.88);
    color: #fff;
    font-size: 0.9rem;
    font-weight: 600;
    line-height: 1.3;
  }

  .again {
    ${button};
    min-height: 44px;
    padding: 0 14px;
    border-color: var(--yellow);
    background: var(--yellow);
  }

  .tools {
    position: absolute;
    right: var(--right);
    top: var(--top);
    display: flex;
    border-radius: 8px;
    background: #fff;
  }

  .tool {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 48px;
    min-height: 48px;
    padding: 0 18px;
    border: 0;
    border-radius: 8px;
    background: none;
    color: var(--ink);
    font: 600 1rem/1 var(--text);
    text-decoration: none;
    cursor: pointer;
  }

  .tool:hover {
    background: var(--ink);
    color: #fff;
  }

  .tool svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .icon {
    padding: 0;
  }

  .race {
    position: absolute;
    left: 50%;
    top: var(--top);
    min-width: 132px;
    padding: 8px 18px;
    border-radius: 8px;
    background: rgba(16, 25, 47, 0.88);
    color: #fff;
    text-align: center;
    line-height: 1.25;
    transform: translateX(-50%);
  }

  .race b {
    display: block;
    font-size: 1.6rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .race span {
    font-size: 0.9rem;
  }

  .note {
    position: absolute;
    left: 50%;
    top: calc(var(--top) + 78px);
    width: max-content;
    max-width: calc(100% - 40px);
    padding: 10px 16px;
    font-size: 1rem;
    text-align: center;
    transform: translateX(-50%);
  }

  .warning {
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: left;
  }

  .sign {
    flex: none;
    width: 34px;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .prompt {
    position: absolute;
    left: 50%;
    bottom: max(28px, env(safe-area-inset-bottom));
    display: inline-flex;
    align-items: center;
    gap: 14px;
    width: max-content;
    max-width: calc(100% - 32px);
    min-height: 60px;
    padding: 9px 22px 9px 14px;
    border: 0;
    border-radius: 8px;
    background: var(--yellow);
    color: var(--ink);
    font: 400 0.95rem/1.3 var(--text);
    text-align: left;
    cursor: pointer;
    transform: translateX(-50%);
  }

  .prompt:hover {
    background: #fff;
  }

  .prompt b {
    display: block;
    font-size: 1.0625rem;
    font-weight: 700;
  }

  .prompt kbd {
    height: 34px;
    padding: 0 10px;
    font-size: 0.875rem;
  }

  .keys {
    position: absolute;
    left: var(--left);
    bottom: var(--bottom);
    display: grid;
    gap: 7px;
    padding: 14px 18px 14px 14px;
    border-radius: 8px;
    background: rgba(16, 25, 47, 0.88);
    color: #fff;
    font-size: 0.95rem;
    line-height: 1.3;
  }

  .keys div {
    display: grid;
    grid-template-columns: 122px auto;
    align-items: center;
    gap: 14px;
  }

  .keys dt {
    display: flex;
    gap: 4px;
  }

  .stick {
    position: absolute;
    left: max(22px, env(safe-area-inset-left));
    bottom: max(26px, env(safe-area-inset-bottom));
    width: 132px;
    height: 132px;
    border: 2px solid #fff;
    border-radius: 50%;
    background: rgba(16, 25, 47, 0.72);
    touch-action: none;
  }

  .stick i {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 58px;
    height: 58px;
    margin: -29px;
    border-radius: 50%;
    background: #fff;
    pointer-events: none;
  }

  .boost {
    position: absolute;
    right: max(22px, env(safe-area-inset-right));
    bottom: max(44px, env(safe-area-inset-bottom));
    width: 92px;
    height: 92px;
    padding: 0;
    border: 2px solid #fff;
    border-radius: 50%;
    background: rgba(16, 25, 47, 0.72);
    color: #fff;
    font: 600 1rem/1 var(--text);
    touch-action: none;
  }

  .boost:active {
    background: #fff;
    color: var(--ink);
  }

  /* Not enough width for the key list and the prompt side by side */
  @media (max-width: 1080px) {
    .keys ~ .prompt {
      bottom: calc(var(--bottom) + 238px);
    }
  }

  &.touch .prompt {
    bottom: max(176px, calc(env(safe-area-inset-bottom) + 172px));
    padding-left: 22px;
  }

  @media (max-height: 460px) {
    &.touch .prompt {
      bottom: 20px;
      max-width: calc(100% - 330px);
    }
  }

  @media (max-width: 480px) {
    --left: max(10px, env(safe-area-inset-left));
    --right: max(10px, env(safe-area-inset-right));

    .tool {
      min-width: 46px;
      padding: 0 12px;
      font-size: 0.95rem;
    }

    .icon {
      padding: 0;
    }

    .plate {
      min-width: 88px;
      padding: 6px 6px 5px;
    }

    .plate b {
      font-size: 1.35rem;
    }

    .race {
      top: calc(var(--top) + 60px);
    }

    .note {
      top: calc(var(--top) + 178px);
    }
  }

  @media (max-width: 385px) {
    .tool {
      min-width: 40px;
      padding: 0 8px;
    }

    .icon {
      padding: 0;
    }
  }

  @media (max-width: 350px) {
    .tool {
      min-width: 36px;
      padding: 0 7px;
      font-size: 0.875rem;
    }

    .icon {
      padding: 0;
    }

    .plate {
      min-width: 74px;
      padding: 6px 4px 5px;
    }

    .plate span {
      font-size: 0.75rem;
    }
  }
`;

export const Sheet = styled.div`
  position: absolute;
  right: max(16px, env(safe-area-inset-right));
  top: 80px;
  bottom: 16px;
  z-index: 3;
  width: min(420px, calc(100% - 32px));
  max-height: max-content;
  overflow: auto;
  overscroll-behavior: contain;
  border-radius: 10px;
  background: #fff;
  user-select: text;
  -webkit-user-select: text;

  &:focus {
    outline: none;
  }

  .top {
    ${plate};
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 76px;
    padding: 14px 14px 14px 22px;
  }

  .top > * {
    position: relative;
  }

  h2 {
    flex: 1;
    font-size: 1.3rem;
    line-height: 1.25;
    letter-spacing: -0.01em;
    overflow-wrap: anywhere;
  }

  .top b {
    margin-left: -4px;
    padding: 0 10px;
    border-radius: 4px;
    background: #fff;
    color: var(--sign);
    font: 400 1.25rem/38px var(--display);
  }

  .stone {
    background: var(--red);
  }

  .stone b {
    color: var(--ink);
  }

  .close {
    ${round};
  }

  .close:hover {
    background: #fff;
    color: var(--ink);
  }

  .top :focus-visible {
    outline-color: #fff;
    outline-offset: -4px;
  }

  .body {
    padding: 0 22px 24px;
  }

  p {
    margin-top: 16px;
  }

  img {
    width: calc(100% + 44px);
    max-width: none;
    height: auto;
    margin: 0 -22px;
    aspect-ratio: 16 / 10;
    object-fit: cover;
    object-position: top;
  }

  .facts {
    ${factList};
    margin-top: 20px;
    border-bottom: 1px solid var(--rule);
  }

  .first {
    margin-top: 0;
  }

  .first dt:first-of-type,
  .first dd:first-of-type {
    border-top: 0;
    padding-top: 16px;
  }

  .points {
    margin-top: 16px;
    padding-left: 18px;
    list-style: disc;
  }

  .points li {
    padding: 0 0 8px 2px;
  }

  .points li::marker {
    color: var(--red);
  }

  .rows {
    margin-top: 18px;
    border-bottom: 1px solid var(--rule);
  }

  .rows li {
    padding: 10px 0;
    border-top: 1px solid var(--rule);
    font-weight: 600;
  }

  .two {
    display: grid;
    grid-template-columns: 1fr 1fr;
    column-gap: 22px;
  }

  .links {
    margin-bottom: -10px;
    border-bottom: 0;
  }

  .links li {
    padding: 0;
  }

  .links a {
    display: block;
    padding: 11px 0;
    text-decoration: none;
  }

  .links a:hover {
    color: var(--sign);
    text-decoration: underline;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 20px;
  }

  .main {
    ${solidButton};
  }

  .other {
    ${button};
    min-width: 8.6em;
  }

  .address {
    font-weight: 700;
    font-size: 1.1rem;
    overflow-wrap: anywhere;
  }

  @media (max-aspect-ratio: 1/1) {
    left: 0;
    right: 0;
    top: auto;
    bottom: 0;
    width: 100%;
    max-height: 62%;
    border-radius: 10px 10px 0 0;

    .body {
      padding-bottom: max(24px, env(safe-area-inset-bottom));
    }
  }
`;

export const MapSheet = styled.div`
  position: absolute;
  inset: 0;
  z-index: 4;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(16, 25, 47, 0.6);

  .card {
    display: grid;
    grid-template-columns: minmax(0, 1.06fr) minmax(0, 1fr);
    grid-template-rows: auto auto auto 1fr;
    gap: 0 28px;
    width: min(1180px, 100%);
    max-height: 100%;
    overflow: auto;
    padding: 0 28px 26px;
    border-radius: 10px;
    background: #fff;
  }

  .card:focus {
    outline: none;
  }

  .head {
    ${plate};
    position: sticky;
    top: 0;
    z-index: 5;
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    gap: 6px 18px;
    margin: 0 -28px 22px;
    padding: 14px 14px 14px 28px;
  }

  .head > * {
    position: relative;
  }

  h2 {
    font-size: 1.3rem;
  }

  .head p {
    flex: 1;
  }

  .close {
    ${round};
  }

  .close:hover {
    background: #fff;
    color: var(--ink);
  }

  .head :focus-visible {
    outline-color: #fff;
    outline-offset: -4px;
  }

  .chart {
    position: relative;
    align-self: start;
    grid-row: 2 / 4;
  }

  canvas {
    display: block;
    width: 100%;
    border-radius: 6px;
  }

  /* Pins and the numbers in the lists are the same thing, so they look the same */
  .pin,
  li b {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border-radius: 4px;
    background: var(--sign);
    color: #fff;
    font: 700 0.75rem/1 var(--text);
  }

  .pin {
    position: absolute;
    margin: -11px;
    padding: 0;
    border: 0;
    box-shadow: 0 0 0 1.5px #fff;
    cursor: pointer;
  }

  .pin.hot {
    z-index: 2;
    transform: scale(1.35);
  }

  .pin.me,
  .me li b {
    background: var(--red);
  }

  .pin.sight,
  .sight li b {
    background: #14775a;
  }

  .pin.play,
  .play li b {
    background: var(--yellow);
    color: var(--ink);
  }

  .you {
    position: absolute;
    z-index: 3;
    width: 0;
    height: 0;
    margin: -10px -7px;
    border: 7px solid transparent;
    border-top: 0;
    border-bottom: 20px solid var(--ink);
    filter: drop-shadow(0 0 1px #fff) drop-shadow(0 0 1px #fff);
    pointer-events: none;
  }

  .project {
    grid-column: 2;
    grid-row: 2;
  }

  .me {
    grid-column: 2;
    grid-row: 4;
    margin-top: 18px;
  }

  .sight {
    grid-column: 2;
    grid-row: 3;
    margin-top: 18px;
  }

  .play {
    grid-column: 1;
    grid-row: 4;
    margin-top: 18px;
  }

  h3 {
    margin: 0 0 4px;
    font-size: 1rem;
  }

  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
    gap: 0 20px;
  }

  li button {
    display: flex;
    align-items: center;
    gap: 10px;
    width: calc(100% + 12px);
    min-height: 40px;
    margin: 0 -6px;
    padding: 6px;
    border: 0;
    border-radius: 6px;
    background: none;
    color: inherit;
    font: 400 0.95rem/1.3 var(--text);
    text-align: left;
    cursor: pointer;
  }

  li button.hot,
  li button:hover {
    background: #e6edf7;
  }

  li b {
    flex: none;
  }

  li span {
    flex: 1;
  }

  li svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: #14775a;
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  @media (max-width: 1140px) {
    /* Too close together to number; the lists below carry the names */
    .pin {
      width: 9px;
      height: 9px;
      margin: -4.5px;
      border-radius: 50%;
      font-size: 0;
    }
  }

  @media (max-width: 760px) {
    padding: 10px;

    .card {
      display: block;
      padding: 0 18px 18px;
    }

    .head {
      margin: 0 -18px 18px;
      padding-left: 20px;
    }

    section {
      margin-top: 20px;
    }

    li button {
      min-height: 44px;
    }
  }
`;
