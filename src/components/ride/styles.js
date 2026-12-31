import styled from 'styled-components';
import { button, solidButton } from '../profile/styles';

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

export const Intro = styled.section`
  position: absolute;
  left: clamp(20px, 6vw, 96px);
  top: 50%;
  width: min(500px, calc(100% - 40px));
  padding: clamp(24px, 3vw, 38px);
  background: var(--paper);
  border: 2px solid var(--ink);
  border-radius: 8px;
  transform: translateY(-50%);

  h1 {
    margin: 0;
    font: 400 clamp(2.5rem, 5.6vw, 4.4rem) / 0.95 var(--display);
    text-wrap: balance;
  }

  p {
    margin-top: 16px;
  }

  .go {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    margin-top: 24px;
  }

  .ride {
    ${solidButton};
    min-width: 11em;

    &:disabled {
      opacity: 0.75;
      cursor: progress;
    }
  }

  .plain {
    ${button};
  }

  @media (max-aspect-ratio: 1/1) {
    top: auto;
    bottom: max(20px, env(safe-area-inset-bottom));
    left: 20px;
    transform: none;
  }

  @media (max-height: 460px) {
    padding: 16px 20px;

    h1 {
      font-size: 2rem;
    }

    p {
      margin-top: 8px;
      font-size: 0.95rem;
      line-height: 1.4;
    }

    .go {
      margin-top: 12px;
    }
  }
`;

export const Hud = styled.div`
  position: absolute;
  inset: 0;
  padding: max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right))
    max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));
  pointer-events: none;

  > * {
    pointer-events: auto;
  }

  /* The bike's number plate, counting deliveries */
  .plate {
    position: absolute;
    left: max(16px, env(safe-area-inset-left));
    top: max(16px, env(safe-area-inset-top));
    padding: 8px 14px 9px;
    border: 2px solid var(--ink);
    border-radius: 6px;
    background: #fff;
    text-align: center;
    line-height: 1.15;
  }

  .plate b {
    display: block;
    font: 400 1.55rem/1.1 var(--display);
    font-variant-numeric: tabular-nums;
  }

  .plate span {
    font-size: 0.85rem;
    font-weight: 600;
  }

  .plate i {
    display: block;
    margin-top: 4px;
    padding-top: 4px;
    border-top: 1.5px solid var(--ink);
    font-size: 0.85rem;
    font-style: normal;
    font-weight: 600;
  }

  .race {
    position: absolute;
    left: 50%;
    top: max(16px, env(safe-area-inset-top));
    padding: 8px 18px;
    border-radius: 6px;
    background: var(--ink);
    color: var(--yellow);
    text-align: center;
    line-height: 1.2;
    transform: translateX(-50%);
    pointer-events: none;
  }

  .race b {
    display: block;
    font: 400 1.6rem/1.1 var(--display);
    font-variant-numeric: tabular-nums;
  }

  .race span {
    color: var(--paper);
    font-size: 0.9rem;
  }

  .tools {
    position: absolute;
    right: max(16px, env(safe-area-inset-right));
    top: max(16px, env(safe-area-inset-top));
    display: flex;
    gap: 8px;
  }

  .tool {
    ${button};
    min-width: 48px;
    padding: 0 14px;
    background: var(--paper);
  }

  .tool:hover {
    background: var(--ink);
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

  .again {
    position: absolute;
    left: max(16px, env(safe-area-inset-left));
    top: calc(max(16px, env(safe-area-inset-top)) + 106px);
  }

  .prompt {
    position: absolute;
    left: 50%;
    bottom: max(28px, env(safe-area-inset-bottom));
    display: inline-flex;
    align-items: center;
    gap: 12px;
    width: max-content;
    max-width: calc(100% - 32px);
    min-height: 56px;
    padding: 8px 22px 8px 10px;
    border: 2px solid var(--ink);
    border-radius: 8px;
    background: var(--yellow);
    color: var(--ink);
    font: 600 1.0625rem/1.25 'Be Vietnam Pro', system-ui, sans-serif;
    text-align: left;
    cursor: pointer;
    transform: translateX(-50%);
  }

  .prompt:hover {
    background: #fff;
  }

  .prompt kbd {
    padding: 8px 10px;
    border-radius: 5px;
    background: var(--ink);
    color: var(--paper);
    font: inherit;
    font-size: 0.9rem;
  }

  .note {
    position: absolute;
    left: 50%;
    top: max(84px, calc(env(safe-area-inset-top) + 76px));
    width: max-content;
    max-width: calc(100% - 40px);
    padding: 10px 18px;
    border-radius: 6px;
    background: var(--ink);
    color: var(--paper);
    font-weight: 600;
    text-align: center;
    transform: translateX(-50%);
    pointer-events: none;
  }

  .keys {
    position: absolute;
    left: max(16px, env(safe-area-inset-left));
    bottom: max(16px, env(safe-area-inset-bottom));
    display: grid;
    grid-template-columns: auto auto;
    gap: 4px 14px;
    margin: 0;
    padding: 12px 16px;
    border-radius: 8px;
    background: var(--paper);
    font-size: 0.92rem;
    line-height: 1.4;
    pointer-events: none;
  }

  .keys dt {
    font-weight: 600;
  }

  .stick {
    position: absolute;
    left: max(22px, env(safe-area-inset-left));
    bottom: max(26px, env(safe-area-inset-bottom));
    width: 132px;
    height: 132px;
    border: 2px solid var(--ink);
    border-radius: 50%;
    background: rgba(253, 249, 238, 0.72);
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
    background: var(--ink);
    pointer-events: none;
  }

  .boost {
    ${solidButton};
    position: absolute;
    right: max(22px, env(safe-area-inset-right));
    bottom: max(44px, env(safe-area-inset-bottom));
    width: 92px;
    height: 92px;
    padding: 0;
    border-radius: 50%;
    touch-action: none;
  }

  &.touch .prompt {
    bottom: max(176px, calc(env(safe-area-inset-bottom) + 172px));
    padding-left: 22px;
    white-space: normal;
  }

  @media (max-height: 460px) {
    &.touch .prompt {
      bottom: 20px;
      max-width: calc(100% - 330px);
    }
  }

  @media (max-width: 480px) {
    .tools {
      right: max(10px, env(safe-area-inset-right));
      gap: 5px;
    }

    .tool {
      min-width: 44px;
      padding: 0 10px;
      font-size: 0.95rem;
    }

    .again {
      left: max(10px, env(safe-area-inset-left));
    }

    .race {
      top: calc(max(16px, env(safe-area-inset-top)) + 58px);
    }

    .note {
      top: calc(max(16px, env(safe-area-inset-top)) + 166px);
    }

    .plate {
      left: max(10px, env(safe-area-inset-left));
      max-width: 90px;
      padding: 6px 8px;
    }

    .plate b {
      font-size: 1.25rem;
    }
  }

  /* The smallest phones: the count goes under the buttons */
  @media (max-width: 345px) {
    .plate {
      top: calc(max(16px, env(safe-area-inset-top)) + 58px);
    }

    .again {
      top: calc(max(16px, env(safe-area-inset-top)) + 164px);
    }

    .note {
      top: calc(max(16px, env(safe-area-inset-top)) + 224px);
    }
  }
`;

export const Sheet = styled.div`
  position: absolute;
  right: max(16px, env(safe-area-inset-right));
  top: 80px;
  bottom: 16px;
  z-index: 3;
  width: min(430px, calc(100% - 32px));
  max-height: max-content;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 0 26px 26px;
  border: 2px solid var(--ink);
  border-radius: 8px;
  background: var(--paper);
  user-select: text;
  -webkit-user-select: text;

  &:focus {
    outline: none;
  }

  .top {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 0 -26px 18px;
    padding: 8px 10px 8px 26px;
    border-bottom: 2px dashed var(--ink);
    background: var(--kraft);
    font-weight: 600;
  }

  .close {
    ${button};
    min-height: 44px;
    padding: 0 16px;
    background: var(--paper);
  }

  .close:hover {
    background: var(--ink);
  }

  h2 {
    font-size: clamp(1.5rem, 3vw, 2rem);
    line-height: 1.08;
    overflow-wrap: anywhere;
  }

  h3 {
    margin: 22px 0 8px;
    font-size: 1rem;
    font-weight: 600;
  }

  p {
    margin-top: 12px;
  }

  img {
    width: 100%;
    aspect-ratio: 16 / 10;
    margin-top: 16px;
    border: 2px solid var(--ink);
    border-radius: 5px;
    object-fit: cover;
    object-position: top;
  }

  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .tags li {
    padding: 4px 10px;
    border: 1.5px solid var(--ink);
    border-radius: 4px;
    font-size: 0.92rem;
    font-weight: 600;
  }

  .points li {
    position: relative;
    padding: 0 0 8px 20px;
  }

  .points li::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0.6em;
    width: 8px;
    height: 8px;
    background: var(--leaf);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 22px;
  }

  .main {
    ${solidButton};
  }

  .other {
    ${button};
  }

  .address {
    font-weight: 600;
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
    border-width: 2px 0 0;
    border-radius: 12px 12px 0 0;
    padding-bottom: max(26px, env(safe-area-inset-bottom));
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
    grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
    align-content: start;
    gap: 8px 24px;
    width: min(1180px, 100%);
    max-height: 100%;
    overflow: auto;
    padding: 18px 20px 20px;
    border: 2px solid var(--ink);
    border-radius: 8px;
    background: var(--paper);
  }

  .card:focus {
    outline: none;
  }

  .chart {
    position: relative;
  }

  canvas {
    display: block;
    width: 100%;
    border: 2px solid var(--ink);
    border-radius: 5px;
  }

  .you {
    position: absolute;
    width: 0;
    height: 0;
    margin: -12px -8px;
    border: 8px solid transparent;
    border-top: 0;
    border-bottom: 22px solid var(--red);
    filter: drop-shadow(0 0 1px #fff) drop-shadow(0 0 1px #fff);
  }

  .head {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  h2 {
    font-size: 1.6rem;
  }

  .close {
    ${button};
    min-height: 44px;
    padding: 0 16px;
  }

  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 0 16px;
    margin-top: 2px;
  }

  h3 {
    margin: 14px 0 0;
    padding-left: 8px;
    font-size: 0.95rem;
    font-weight: 600;
    color: var(--leaf);
  }

  li button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    width: 100%;
    min-height: 40px;
    padding: 5px 8px;
    border: 0;
    border-bottom: 1px solid var(--wall-deep);
    background: none;
    color: inherit;
    font: 600 1rem/1.3 'Be Vietnam Pro', system-ui, sans-serif;
    text-align: left;
    cursor: pointer;
  }

  li button:hover {
    background: var(--yellow);
  }

  li span {
    font-weight: 400;
    font-size: 0.9rem;
    white-space: nowrap;
  }

  @media (max-width: 760px) {
    .card {
      grid-template-columns: minmax(0, 1fr);
    }

    /* The map, then the projects, then the games */
    .fold {
      display: contents;
    }

    .fold section {
      order: 1;
    }
  }
`;
