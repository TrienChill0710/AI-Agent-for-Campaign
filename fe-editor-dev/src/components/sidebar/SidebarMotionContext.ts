'use client';

import { type MotionValue, motionValue } from 'motion/react';
import { createContext, useContext } from 'react';

export const SidebarMotionContext = createContext<MotionValue<number>>(motionValue(1));

export const useSidebarProgress = () => useContext(SidebarMotionContext);
