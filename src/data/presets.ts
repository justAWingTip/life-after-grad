import { StudentInput } from '../types/gradbuddy';

export interface PresetScenario {
  id: string;
  badge: string;
  badgeZh: string;
  title: string;
  titleZh: string;
  subtitle: string;
  subtitleZh: string;
  cityId: string;
  housingChoice: 'family' | 'roommates' | 'solo';
  foodChoice: 'cook' | 'balanced' | 'dining';
  transitChoice: 'transit' | 'car';
  onParentsInsurance: boolean;
  contribute401k: boolean;
  input: StudentInput;
}

export const PRESET_SCENARIOS: PresetScenario[] = [
  {
    id: 'mn-cs',
    badge: 'Balanced Tech',
    badgeZh: '均衡州内理工',
    title: 'U of Minnesota · CS',
    titleZh: '明尼苏达大学 · 计算机',
    subtitle: 'In-state · Minneapolis',
    subtitleZh: '州内公立 · 明尼阿波利斯',
    cityId: 'minneapolis',
    housingChoice: 'roommates',
    foodChoice: 'balanced',
    transitChoice: 'transit',
    onParentsInsurance: true,
    contribute401k: true,
    input: {
      collegeState: 'MN',
      collegeId: '174066',
      collegeName: 'University of Minnesota-Twin Cities',
      degreeType: 'bachelors',
      major: 'Computer Science',
      homeState: 'MN',
      housing: 'on_campus',
      familyIncome: 65000,
      parentContribution: 0,
      workContribution: 0,
      externalScholarship: 0,
    },
  },
  {
    id: 'nyu-econ',
    badge: 'Big-City Squeeze',
    badgeZh: '纽约高压样本',
    title: 'NYU · Economics',
    titleZh: '纽约大学 · 经济学',
    subtitle: 'Private · New York City',
    subtitleZh: '高学费私立 · 纽约市',
    cityId: 'new-york',
    housingChoice: 'roommates',
    foodChoice: 'balanced',
    transitChoice: 'transit',
    onParentsInsurance: false,
    contribute401k: true,
    input: {
      collegeState: 'NY',
      collegeId: '193900',
      collegeName: 'New York University',
      degreeType: 'bachelors',
      major: 'Economics',
      homeState: 'NY',
      housing: 'on_campus',
      familyIncome: 60000,
      parentContribution: 0,
      workContribution: 0,
      externalScholarship: 0,
    },
  },
  {
    id: 'ut-me',
    badge: 'Work-Study ROI',
    badgeZh: '兼职高性价比',
    title: 'UT Austin · MechE',
    titleZh: '德州奥斯汀 · 机械工程',
    subtitle: '+$3.5k/yr job · Austin',
    subtitleZh: '+$3.5k/年兼职 · 奥斯汀',
    cityId: 'austin',
    housingChoice: 'roommates',
    foodChoice: 'cook',
    transitChoice: 'car',
    onParentsInsurance: true,
    contribute401k: true,
    input: {
      collegeState: 'TX',
      collegeId: '228778',
      collegeName: 'The University of Texas at Austin',
      degreeType: 'bachelors',
      major: 'Mechanical Engineering',
      homeState: 'TX',
      housing: 'on_campus',
      familyIncome: 55000,
      parentContribution: 2000,
      workContribution: 3500,
      externalScholarship: 0,
    },
  },
];
