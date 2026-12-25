import type React from 'react';
import {
  FinancePillarIcon,
  FocusPillarIcon,
  LearningPillarIcon,
  MindfulnessPillarIcon,
  NutritionPillarIcon,
  OrganizationPillarIcon,
  PhysicalPillarIcon,
  RestPillarIcon,
} from '../components/icons/PillarIcons';

export type PillarIconComponent = React.ComponentType<{ className?: string }>;

export interface PillarMeta {
  name: string;
  shortName: string;
  suggestions: string[];
  icon: PillarIconComponent;
}

export const CORE_PILLARS: PillarMeta[] = [
  {
    name: 'Learning',
    shortName: 'Learning',
    suggestions: ['Read 20 pages', 'Complete 1 study module', 'Practice flashcards 20m'],
    icon: LearningPillarIcon,
  },
  {
    name: 'Physical Health',
    shortName: 'Physical',
    suggestions: ['30m strength training', '5km morning run', '45m mobility & walk'],
    icon: PhysicalPillarIcon,
  },
  {
    name: 'Nutrition',
    shortName: 'Nutrition',
    suggestions: ['2L water & whole foods', 'Zero added sugar today', 'Cook 2 balanced meals'],
    icon: NutritionPillarIcon,
  },
  {
    name: 'Mindfulness',
    shortName: 'Mindfulness',
    suggestions: ['10m breathwork & meditation', 'Write evening journal entry', '15m quiet walk'],
    icon: MindfulnessPillarIcon,
  },
  {
    name: 'Work / Focus',
    shortName: 'Focus',
    suggestions: ['90m distraction-free deep work', 'Ship top 1 priority task', '2x 50m Pomodoro blocks'],
    icon: FocusPillarIcon,
  },
  {
    name: 'Finance',
    shortName: 'Finance',
    suggestions: ['Log every expense today', 'Review weekly budget targets', 'Read 15m finance notes'],
    icon: FinancePillarIcon,
  },
  {
    name: 'Organization',
    shortName: 'Order',
    suggestions: ['Clear desk & inbox zero', '15m evening room reset', 'Plan tomorrow priorities'],
    icon: OrganizationPillarIcon,
  },
  {
    name: 'Rest',
    shortName: 'Rest',
    suggestions: ['Screens off by 10:00 PM', '8h sleep window protected', '20m afternoon recovery'],
    icon: RestPillarIcon,
  },
];

const PILLAR_META_BY_NAME = new Map<string, PillarMeta>(
  CORE_PILLARS.map((p) => [p.name.toLowerCase(), p])
);

export const getPillarMeta = (name: string): PillarMeta => {
  return (
    PILLAR_META_BY_NAME.get(name.toLowerCase()) ?? {
      name,
      shortName: name,
      suggestions: ['Complete focused action'],
      icon: FocusPillarIcon,
    }
  );
};
