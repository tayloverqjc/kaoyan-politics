import type { PlainGuide } from '../types';
import { MAYUAN_GUIDES } from './plainGuides_mayuan';
import { SHIGANG_OTHER_GUIDES } from './plainGuides_shigang';
import { MEETING_CARD_GUIDES, MEETING_ITEM_GUIDES } from './plainGuides_meetings';

export const CARD_PLAIN_GUIDES: Record<number, PlainGuide> = {
  ...MAYUAN_GUIDES,
  ...SHIGANG_OTHER_GUIDES,
  ...MEETING_CARD_GUIDES,
};

export const MEETING_PLAIN_GUIDES: Record<string, PlainGuide> = MEETING_ITEM_GUIDES;
