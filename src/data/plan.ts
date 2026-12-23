import type { FramingPlanSpec } from '../types/model';
import framingPlanRaw from './framingPlan304.json';
import { resolveSurvey } from './surveyParams';

const resolved = resolveSurvey(framingPlanRaw as unknown as FramingPlanSpec);

/** Immutable Framing Plan specification for Ko Hei Court 3/F Flat 304, with survey values applied */
export const FRAMING_PLAN: FramingPlanSpec = Object.freeze(resolved.plan);

/** Geometry derived from `pendingSurveyParams` (beams, plaster, MCB, loft bed headroom) */
export const SURVEY = Object.freeze(resolved.survey);
