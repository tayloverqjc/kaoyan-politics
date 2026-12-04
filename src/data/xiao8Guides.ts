import type { Xiao8PlainGuide } from '../types';
import { XIAO8_GUIDES_1_2 } from './xiao8Guides_1_2';
import { XIAO8_GUIDES_3_4 } from './xiao8Guides_3_4';
import { XIAO8_GUIDES_5_6 } from './xiao8Guides_5_6';
import { XIAO8_GUIDES_7_8 } from './xiao8Guides_7_8';

export const XIAO8_PLAIN_GUIDES: Record<string, Xiao8PlainGuide> = {
  ...XIAO8_GUIDES_1_2,
  ...XIAO8_GUIDES_3_4,
  ...XIAO8_GUIDES_5_6,
  ...XIAO8_GUIDES_7_8,
};
