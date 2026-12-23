import React from 'react';
import { FRAMING_PLAN, SURVEY } from '../../store/useModelStore';

/**
 * Consumer unit access panel, kept in front of the finished corridor wall. Drawn only once its
 * position has been measured, because an estimated panel would sit behind the entry cabinet.
 */
export const McbPanel: React.FC = () => {
  const { verified } = FRAMING_PLAN.pendingSurveyParams.mcbAndGasCoordinates;
  if (!verified || !SURVEY.mcb.visible) return null;
  const maxX = FRAMING_PLAN.envelope.maxX - SURVEY.plasterM - 0.007;
  return (
    <mesh name="mcb-panel" position={[Math.min(SURVEY.mcb.x, maxX), SURVEY.mcb.y, SURVEY.mcb.z]}>
      <boxGeometry args={[0.01, 0.34, 0.24]} />
      <meshStandardMaterial color="#ECE6DC" roughness={0.5} />
    </mesh>
  );
};
