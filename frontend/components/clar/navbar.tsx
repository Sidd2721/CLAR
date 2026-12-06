'use client';

import { TopBar, type TopBarProps } from './top-bar';
import { BottomBar } from './bottom-bar';

export function Navbar(props: TopBarProps) {
  return (
    <>
      <TopBar {...props} />
      <BottomBar />
    </>
  );
}
