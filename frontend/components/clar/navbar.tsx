'use client';

import { TopBar, type TopBarProps } from './top-bar';
import { BottomBar } from './bottom-bar';
import { ThemeDial } from './theme-dial';

export { TopBar, BottomBar, ThemeDial };

export function Navbar(props: TopBarProps) {
  return (
    <>
      <TopBar {...props} />
      <BottomBar />
    </>
  );
}
